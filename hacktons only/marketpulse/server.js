require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
const db = new sqlite3.Database(path.join(__dirname, 'marketpulse.db'));
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const run = (sql, params = []) => new Promise((resolve, reject) => db.run(sql, params, function (err) { err ? reject(err) : resolve({ id: this.lastID, changes: this.changes }); }));
const all = (sql, params = []) => new Promise((resolve, reject) => db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)));
const get = (sql, params = []) => new Promise((resolve, reject) => db.get(sql, params, (err, row) => err ? reject(err) : resolve(row)));

const seed = [
  ['RELIANCE','Reliance Industries','stocks','NSE','INR',2845.50], ['TCS','Tata Consultancy Services','stocks','NSE','INR',3920.00], ['INFY','Infosys','stocks','NSE','INR',1680.25],
  ['GOLD-10G','Gold · 10 grams','metals','India retail','INR',72850], ['SILVER-1KG','Silver · 1 kilogram','metals','India retail','INR',91200],
  ['TOMATO-1KG','Tomato · 1 kg','vegetables','Local market','INR',32], ['ONION-1KG','Onion · 1 kg','vegetables','Local market','INR',38], ['POTATO-1KG','Potato · 1 kg','vegetables','Local market','INR',27],
  ['RICE-1KG','Rice · 1 kg','groceries','Retail average','INR',62], ['MILK-1L','Milk · 1 litre','groceries','Retail average','INR',58], ['WHEAT-1KG','Wheat · 1 kg','groceries','Retail average','INR',34],
  ['BRENT','Brent crude · barrel','commodities','Global indicative','USD',82.40], ['COPPER','Copper · kg','commodities','Indicative','INR',845],
  ['PHONE-X','Smartphone · example model','products','Demo retailer','INR',24999], ['HEADPHONES','Wireless headphones · example','products','Demo retailer','INR',2999]
];

async function init() {
  await run(`CREATE TABLE IF NOT EXISTS assets (id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT UNIQUE, name TEXT, category TEXT, market TEXT, currency TEXT, price REAL, change_pct REAL DEFAULT 0, source TEXT DEFAULT 'DEMO', updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await run(`CREATE TABLE IF NOT EXISTS price_history (id INTEGER PRIMARY KEY AUTOINCREMENT, asset_id INTEGER, price REAL, recorded_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(asset_id) REFERENCES assets(id))`);
  await run(`CREATE TABLE IF NOT EXISTS watchlist (id INTEGER PRIMARY KEY AUTOINCREMENT, user_key TEXT NOT NULL DEFAULT 'guest', asset_id INTEGER NOT NULL, UNIQUE(user_key, asset_id), FOREIGN KEY(asset_id) REFERENCES assets(id))`);
  await run(`CREATE TABLE IF NOT EXISTS alerts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_key TEXT NOT NULL DEFAULT 'guest', asset_id INTEGER NOT NULL, target_price REAL NOT NULL, direction TEXT NOT NULL CHECK(direction IN ('below','above')), active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(asset_id) REFERENCES assets(id))`);
  for (const item of seed) {
    await run(`INSERT OR IGNORE INTO assets(symbol,name,category,market,currency,price,source) VALUES(?,?,?,?,?,?, 'DEMO')`, item);
  }
  const assets = await all('SELECT id, price FROM assets');
  for (const a of assets) {
    const count = await get('SELECT COUNT(*) AS n FROM price_history WHERE asset_id=?', [a.id]);
    if (!count.n) for (let i = 6; i >= 0; i--) await run(`INSERT INTO price_history(asset_id,price,recorded_at) VALUES(?,?,datetime('now', ?))`, [a.id, a.price * (1 + (Math.random() - .5) * .035), `-${i} day`]);
  }
}

app.get('/api/health', (req,res) => res.json({ status:'ok', app:'MarketPulse API' }));
app.get('/api/categories', async (req,res) => {
  try { res.json(await all('SELECT category, COUNT(*) AS count FROM assets GROUP BY category ORDER BY category')); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.get('/api/assets', async (req,res) => {
  try {
    const { category, search, sort='name' } = req.query;
    const allowed = ['name','price','change_pct'];
    const order = allowed.includes(sort) ? sort : 'name';
    let sql = 'SELECT * FROM assets WHERE 1=1', params=[];
    if (category && category !== 'all') { sql += ' AND category=?'; params.push(category); }
    if (search) { sql += ' AND (name LIKE ? OR symbol LIKE ?)'; params.push(`%${search}%`,`%${search}%`); }
    sql += ` ORDER BY ${order} ${sort === 'change_pct' ? 'DESC' : 'ASC'}`;
    res.json(await all(sql,params));
  } catch(e) { res.status(500).json({error:e.message}); }
});
app.get('/api/assets/:id/history', async (req,res) => {
  try { const rows = await all('SELECT price, recorded_at FROM price_history WHERE asset_id=? ORDER BY recorded_at ASC LIMIT 60',[req.params.id]); res.json(rows); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.get('/api/watchlist', async (req,res) => {
  try { res.json(await all(`SELECT a.* FROM watchlist w JOIN assets a ON a.id=w.asset_id WHERE w.user_key='guest' ORDER BY a.name`)); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.post('/api/watchlist', async (req,res) => {
  try { const { asset_id } = req.body; if (!Number.isInteger(Number(asset_id))) return res.status(400).json({error:'asset_id is required'}); await run('INSERT OR IGNORE INTO watchlist(user_key,asset_id) VALUES(\'guest\',?)',[asset_id]); res.status(201).json({ok:true}); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.delete('/api/watchlist/:assetId', async (req,res) => {
  try { await run("DELETE FROM watchlist WHERE user_key='guest' AND asset_id=?",[req.params.assetId]); res.json({ok:true}); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.get('/api/alerts', async (req,res) => {
  try { res.json(await all(`SELECT al.*, a.name, a.symbol, a.price, a.currency FROM alerts al JOIN assets a ON a.id=al.asset_id WHERE al.user_key='guest' ORDER BY al.created_at DESC`)); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.post('/api/alerts', async (req,res) => {
  try {
    const {asset_id,target_price,direction} = req.body;
    if (!asset_id || !Number.isFinite(Number(target_price)) || !['below','above'].includes(direction)) return res.status(400).json({error:'asset_id, numeric target_price and direction (below/above) are required'});
    const result = await run("INSERT INTO alerts(user_key,asset_id,target_price,direction) VALUES('guest',?,?,?)",[asset_id,target_price,direction]);
    res.status(201).json({id:result.id,ok:true});
  } catch(e) { res.status(500).json({error:e.message}); }
});
app.delete('/api/alerts/:id', async (req,res) => {
  try { await run("DELETE FROM alerts WHERE id=? AND user_key='guest'",[req.params.id]); res.json({ok:true}); }
  catch(e) { res.status(500).json({error:e.message}); }
});

// Demo feed only: these movements are simulated, not exchange or retailer quotes.
async function simulateMarketTick() {
  try {
    const assets = await all('SELECT * FROM assets');
    for (const a of assets) {
      const movement = (Math.random() - .49) * (a.category === 'vegetables' ? .025 : .012);
      const next = Math.max(.01, a.price * (1 + movement));
      const pct = ((next - a.price) / a.price) * 100;
      await run('UPDATE assets SET price=?, change_pct=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',[next,pct,a.id]);
      await run('INSERT INTO price_history(asset_id,price) VALUES(?,?)',[a.id,next]);
      const alerts = await all("SELECT * FROM alerts WHERE asset_id=? AND active=1",[a.id]);
      for (const alert of alerts) if ((alert.direction==='below' && next<=alert.target_price) || (alert.direction==='above' && next>=alert.target_price)) {
        io.emit('price-alert',{asset:a.name,price:next,target:alert.target_price,direction:alert.direction});
        await run('UPDATE alerts SET active=0 WHERE id=?',[alert.id]);
      }
    }
    io.emit('market:update', await all('SELECT * FROM assets'));
  } catch(e) { console.error('Market tick failed:',e.message); }
}

init().then(() => {
  server.listen(PORT, () => console.log(`MarketPulse running at http://localhost:${PORT}`));
  setInterval(simulateMarketTick, 15000);
}).catch(err => { console.error(err); process.exit(1); });
