from flask import Flask, jsonify, request, render_template
import sqlite3
from pathlib import Path
from datetime import date, timedelta
import random

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "pricepulse.db"

app = Flask(__name__, template_folder="templates", static_folder="static")

COMMODITIES = [
    ("Rice", "Grains", "₹/quintal", 3200),
    ("Wheat", "Grains", "₹/quintal", 2850),
    ("Tomato", "Vegetables", "₹/quintal", 2400),
    ("Onion", "Vegetables", "₹/quintal", 1900),
    ("Potato", "Vegetables", "₹/quintal", 1500),
    ("Tur Dal", "Pulses", "₹/quintal", 9200),
    ("Soybean", "Oilseeds", "₹/quintal", 4600),
    ("Cotton", "Cash Crops", "₹/quintal", 7200),
]

def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with connect() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS commodities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE, category TEXT, unit TEXT
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            commodity_id INTEGER, market TEXT, state TEXT,
            price REAL, recorded_on TEXT, source_type TEXT DEFAULT 'DEMO',
            FOREIGN KEY(commodity_id) REFERENCES commodities(id)
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            commodity_id INTEGER UNIQUE,
            FOREIGN KEY(commodity_id) REFERENCES commodities(id)
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            commodity_id INTEGER, condition TEXT, target REAL, active INTEGER DEFAULT 1,
            FOREIGN KEY(commodity_id) REFERENCES commodities(id)
        )""")
        if db.execute("SELECT COUNT(*) FROM commodities").fetchone()[0] == 0:
            for name, category, unit, current in COMMODITIES:
                cur = db.execute(
                    "INSERT INTO commodities(name, category, unit) VALUES(?,?,?)",
                    (name, category, unit)
                )
                cid = cur.lastrowid
                for days_ago in range(29, -1, -1):
                    # Deterministic-ish sample movement around a base price.
                    factor = 1 + (random.Random(cid * 100 + days_ago).uniform(-0.07, 0.07))
                    price = round(current * factor, 2)
                    recorded = (date.today() - timedelta(days=days_ago)).isoformat()
                    db.execute("""INSERT INTO prices
                        (commodity_id, market, state, price, recorded_on, source_type)
                        VALUES(?,?,?,?,?,'DEMO')""",
                        (cid, "Pune APMC", "Maharashtra", price, recorded))
        db.commit()

@app.route("/")
def home():
    return render_template("index.html")

@app.get("/api/commodities")
def get_commodities():
    with connect() as db:
        rows = db.execute("""
            SELECT c.id, c.name, c.category, c.unit,
                   (SELECT p.price FROM prices p WHERE p.commodity_id=c.id
                    ORDER BY p.recorded_on DESC, p.id DESC LIMIT 1) AS latest_price,
                   (SELECT p.recorded_on FROM prices p WHERE p.commodity_id=c.id
                    ORDER BY p.recorded_on DESC, p.id DESC LIMIT 1) AS updated_on
            FROM commodities c ORDER BY c.name
        """).fetchall()
    return jsonify([dict(r) for r in rows])

@app.get("/api/prices")
def get_prices():
    search = request.args.get("search", "").strip().lower()
    category = request.args.get("category", "").strip()
    with connect() as db:
        rows = db.execute("""
            SELECT c.id AS commodity_id, c.name, c.category, c.unit,
                   p.market, p.state, p.price, p.recorded_on, p.source_type
            FROM prices p JOIN commodities c ON c.id=p.commodity_id
            JOIN (SELECT commodity_id, MAX(recorded_on) AS latest
                  FROM prices GROUP BY commodity_id) x
              ON x.commodity_id=p.commodity_id AND x.latest=p.recorded_on
            ORDER BY c.name
        """).fetchall()
    result = [dict(r) for r in rows]
    if search:
        result = [r for r in result if search in r["name"].lower() or search in r["market"].lower()]
    if category:
        result = [r for r in result if r["category"] == category]
    return jsonify(result)

@app.get("/api/prices/<int:commodity_id>/history")
def price_history(commodity_id):
    with connect() as db:
        rows = db.execute("""
            SELECT recorded_on, price FROM prices
            WHERE commodity_id=? ORDER BY recorded_on
        """, (commodity_id,)).fetchall()
    return jsonify([dict(r) for r in rows])

@app.get("/api/compare")
def compare():
    ids = request.args.get("ids", "")
    try:
        selected = [int(x) for x in ids.split(",") if x.strip()]
    except ValueError:
        return jsonify({"error": "Use comma-separated numeric commodity IDs."}), 400
    output = []
    for cid in selected[:4]:
        with connect() as db:
            row = db.execute("""
                SELECT c.id, c.name, c.unit, p.price, p.recorded_on
                FROM commodities c JOIN prices p ON p.commodity_id=c.id
                WHERE c.id=? ORDER BY p.recorded_on DESC, p.id DESC LIMIT 1
            """, (cid,)).fetchone()
        if row:
            output.append(dict(row))
    return jsonify(output)

@app.get("/api/forecast/<int:commodity_id>")
def forecast(commodity_id):
    with connect() as db:
        rows = db.execute("""
            SELECT price FROM prices WHERE commodity_id=?
            ORDER BY recorded_on DESC LIMIT 7
        """, (commodity_id,)).fetchall()
    if not rows:
        return jsonify({"error": "Commodity not found"}), 404
    average = round(sum(r["price"] for r in rows) / len(rows), 2)
    return jsonify({
        "method": "7-day moving average baseline",
        "notice": "Indicative demo estimate, not an official forecast.",
        "forecast": [{"day": f"Day {i}", "price": average} for i in range(1, 8)]
    })

@app.get("/api/watchlist")
def get_watchlist():
    with connect() as db:
        rows = db.execute("""
            SELECT c.id, c.name, c.category, c.unit,
              (SELECT price FROM prices p WHERE p.commodity_id=c.id
               ORDER BY recorded_on DESC, id DESC LIMIT 1) AS latest_price
            FROM watchlist w JOIN commodities c ON c.id=w.commodity_id
            ORDER BY c.name
        """).fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/watchlist")
def add_watchlist():
    data = request.get_json(silent=True) or {}
    cid = data.get("commodity_id")
    if not isinstance(cid, int):
        return jsonify({"error": "commodity_id must be an integer"}), 400
    with connect() as db:
        exists = db.execute("SELECT id FROM commodities WHERE id=?", (cid,)).fetchone()
        if not exists:
            return jsonify({"error": "Commodity not found"}), 404
        db.execute("INSERT OR IGNORE INTO watchlist(commodity_id) VALUES(?)", (cid,))
        db.commit()
    return jsonify({"message": "Added to watchlist"})

@app.delete("/api/watchlist/<int:commodity_id>")
def remove_watchlist(commodity_id):
    with connect() as db:
        db.execute("DELETE FROM watchlist WHERE commodity_id=?", (commodity_id,))
        db.commit()
    return jsonify({"message": "Removed from watchlist"})

@app.get("/api/alerts")
def get_alerts():
    with connect() as db:
        rows = db.execute("""
            SELECT a.id, a.condition, a.target, a.active, c.name, c.id AS commodity_id
            FROM alerts a JOIN commodities c ON c.id=a.commodity_id ORDER BY a.id DESC
        """).fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/alerts")
def create_alert():
    data = request.get_json(silent=True) or {}
    cid, condition, target = data.get("commodity_id"), data.get("condition"), data.get("target")
    if not isinstance(cid, int) or condition not in ("above", "below"):
        return jsonify({"error": "Choose a commodity and above/below condition."}), 400
    try:
        target = float(target)
        if target <= 0: raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"error": "Target price must be a positive number."}), 400
    with connect() as db:
        exists = db.execute("SELECT id FROM commodities WHERE id=?", (cid,)).fetchone()
        if not exists:
            return jsonify({"error": "Commodity not found"}), 404
        cur = db.execute("INSERT INTO alerts(commodity_id, condition, target) VALUES(?,?,?)",
                         (cid, condition, target))
        db.commit()
        alert_id = cur.lastrowid
    return jsonify({"message": "Alert created", "id": alert_id}), 201

@app.delete("/api/alerts/<int:alert_id>")
def delete_alert(alert_id):
    with connect() as db:
        db.execute("DELETE FROM alerts WHERE id=?", (alert_id,))
        db.commit()
    return jsonify({"message": "Alert deleted"})

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "database": "connected"})

if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=5000, debug=True)
