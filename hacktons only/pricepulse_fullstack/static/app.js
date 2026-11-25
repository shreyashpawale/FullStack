const $ = (id) => document.getElementById(id);
let commodities = [];
let chart;

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2300);
}
async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {"Content-Type": "application/json"},
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
function money(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
}
function fillSelect(id, includeOptional = false) {
  const select = $(id);
  const first = includeOptional ? '<option value="">Optional</option>' : "";
  select.innerHTML = first + commodities.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
}
async function loadCommodities() {
  commodities = await api("/api/commodities");
  $("stat-count").textContent = commodities.length;
  ["chart-commodity","compare-one","compare-two","compare-three","compare-four","alert-commodity"].forEach(id => fillSelect(id, id === "compare-three" || id === "compare-four"));
  const categories = [...new Set(commodities.map(c => c.category))];
  $("category-filter").innerHTML = '<option value="">All categories</option>' + categories.map(c => `<option>${c}</option>`).join("");
}
async function loadSnapshot() {
  const prices = await api("/api/prices");
  $("snapshot-list").innerHTML = prices.slice(0,6).map(p => `
    <div class="snapshot-item"><div><b>${p.name}</b><small>${p.market} · ${p.category}</small></div><span class="price">${money(p.price)}</span></div>`).join("");
}
async function loadPrices() {
  const search = encodeURIComponent($("search-input").value);
  const category = encodeURIComponent($("category-filter").value);
  const prices = await api(`/api/prices?search=${search}&category=${category}`);
  $("prices-table").innerHTML = prices.map(p => `<tr>
    <td><strong>${p.name}</strong></td><td>${p.category}</td><td>${p.market}, ${p.state}</td>
    <td><strong>${money(p.price)}</strong> <small>${p.unit}</small></td><td>${p.recorded_on}</td>
    <td><span class="source-tag">${p.source_type}</span></td>
    <td><button class="small-btn" data-watch="${p.commodity_id}">＋ Watch</button></td></tr>`).join("") || '<tr><td colspan="7">No matching commodities.</td></tr>';
  document.querySelectorAll("[data-watch]").forEach(btn => btn.addEventListener("click", () => addWatch(Number(btn.dataset.watch))));
}
async function loadChart() {
  const id = $("chart-commodity").value;
  if (!id) return;
  const history = await api(`/api/prices/${id}/history`);
  const ctx = $("price-chart").getContext("2d");
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type:"line",
    data:{labels:history.map(x=>x.recorded_on.slice(5)),datasets:[{label:"Price (₹/quintal)",data:history.map(x=>x.price),borderColor:"#58d9e8",backgroundColor:"rgba(88,217,232,.10)",fill:true,tension:.35,pointRadius:2}]},
    options:{responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#8191aa"},grid:{color:"rgba(120,140,170,.08)"}},y:{ticks:{color:"#8191aa"},grid:{color:"rgba(120,140,170,.08)"}}}}
  });
}
async function addWatch(id) {
  try { await api("/api/watchlist",{method:"POST",body:JSON.stringify({commodity_id:id})}); toast("Added to watchlist"); loadWatchlist(); }
  catch(e){toast(e.message)}
}
async function loadWatchlist() {
  const list = await api("/api/watchlist");
  $("watchlist-list").innerHTML = list.length ? list.map(c=>`<div class="watch-item"><div><b>${c.name}</b><small>${c.category}</small></div><span class="price">${money(c.latest_price)}</span><button class="small-btn" data-remove="${c.id}">Remove</button></div>`).join("") : '<p class="muted">Your watchlist is empty. Add commodities from Price Explorer.</p>';
  document.querySelectorAll("[data-remove]").forEach(btn=>btn.addEventListener("click",async()=>{await api(`/api/watchlist/${btn.dataset.remove}`,{method:"DELETE"});loadWatchlist();}));
}
async function comparePrices() {
  const ids = ["compare-one","compare-two","compare-three","compare-four"].map(id=>$(id).value).filter(Boolean);
  if (new Set(ids).size !== ids.length) return toast("Choose different commodities.");
  const result = await api(`/api/compare?ids=${ids.join(",")}`);
  $("compare-results").innerHTML = result.map(c=>`<div class="compare-card"><b>${c.name}</b><strong>${money(c.price)}</strong><p class="muted">${c.recorded_on}</p></div>`).join("");
}
async function loadAlerts() {
  const alerts = await api("/api/alerts");
  $("alerts-list").innerHTML = alerts.length ? alerts.map(a=>`<div class="alert-row"><span><b>${a.name}</b> <small> · ${a.condition} ${money(a.target)}</small></span><button class="small-btn" data-alert-remove="${a.id}">Delete</button></div>`).join("") : '<p class="muted">No alert rules created yet.</p>';
  document.querySelectorAll("[data-alert-remove]").forEach(btn=>btn.addEventListener("click",async()=>{await api(`/api/alerts/${btn.dataset.alertRemove}`,{method:"DELETE"});loadAlerts();}));
}
async function createAlert() {
  try {
    await api("/api/alerts",{method:"POST",body:JSON.stringify({
      commodity_id:Number($("alert-commodity").value), condition:$("alert-condition").value,
      target:Number($("alert-target").value)
    })});
    $("alert-target").value=""; toast("Alert rule saved"); loadAlerts();
  } catch(e){toast(e.message)}
}
function setupNavigation() {
  document.querySelectorAll(".nav-link").forEach(btn=>btn.addEventListener("click",()=>showSection(btn.dataset.section)));
  document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showSection(btn.dataset.go)));
}
function showSection(id) {
  document.querySelectorAll(".page-section").forEach(s=>s.classList.toggle("active",s.id===id));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.section===id));
  const titles={overview:"Market overview",explorer:"Price explorer",compare:"Compare commodities",watchlist:"Your watchlist",alerts:"Price alerts"};
  $("page-title").textContent=titles[id] || "PricePulse";
  if(id==="watchlist") loadWatchlist();
  if(id==="alerts") loadAlerts();
  if(id==="explorer") loadPrices();
}
async function start() {
  $("today").textContent = new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  setupNavigation();
  try {
    await api("/api/health");
    await loadCommodities();
    await Promise.all([loadSnapshot(),loadPrices(),loadWatchlist(),loadAlerts()]);
    $("chart-commodity").addEventListener("change",loadChart);
    $("search-input").addEventListener("input",loadPrices);
    $("category-filter").addEventListener("change",loadPrices);
    $("compare-btn").addEventListener("click",comparePrices);
    $("create-alert").addEventListener("click",createAlert);
    await loadChart();
  } catch(error) {
    toast("Could not connect to backend: " + error.message);
    console.error(error);
  }
}
document.addEventListener("DOMContentLoaded",start);
