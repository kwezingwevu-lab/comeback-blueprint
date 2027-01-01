"use strict";
// This renderer receives the reconciled public prices from locked-check.cjs.
// The page is a standalone document and deliberately has no access to the
// original data, account identifiers, browser storage or network services.
const { createHash } = require("node:crypto");

function requireMatch(ok) {
  if (!ok) throw new Error("The price check and wildcard plan do not reconcile");
}
function instant(value) {
  requireMatch(typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value));
  const ms = Date.parse(value);
  requireMatch(Number.isFinite(ms) && new Date(ms).toISOString() === value.replace(/(T\d\d:\d\d:\d\d)Z$/, "$1.000Z"));
  return ms;
}
function dateLabel(ms) {
  const d = new Date(ms + 7200000);
  const day = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getUTCDay()];
  const month = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()];
  return day + " " + d.getUTCDate() + " " + month + " " + d.getUTCFullYear() + " · " + d.toISOString().slice(11,16) + " SAST";
}
function unique(ids) {
  requireMatch(Array.isArray(ids) && new Set(ids).size === ids.length &&
    ids.every(id => Number.isSafeInteger(id) && id > 0));
  return new Set(ids);
}
function sameMembers(a, b) {
  requireMatch(a.size === b.size && [...a].every(id => b.has(id)));
}
function money(tenths) {
  return "£" + (Math.abs(tenths) / 10).toFixed(1) + "m";
}
function balance(tenths) {
  if (tenths === 0) return "Exact budget";
  return money(tenths) + (tenths > 0 ? " left" : " short");
}

function reconcile({note, worksheet}, mc, next) {
  const {classic, budget} = note;
  const {gw, bank, sales, purchases, count} = budget;
  requireMatch(Number.isInteger(gw) && gw > 1 && gw <= 38 && gw === next.gw &&
    gw === worksheet.gw && classic.gw === gw - 1 && classic.gw === mc.gw.next);
  const lock = instant(classic.deadline), deadline = instant(classic.nextDeadline);
  const checked = instant(budget.checked), picked = instant(classic.checked);
  const event = id => {
    const rows = mc.gw.events.filter(e => e.id === id);
    requireMatch(rows.length === 1 && rows[0].fin === false);
    return instant(rows[0].dl);
  };
  requireMatch(event(gw - 1) === lock && event(gw) === deadline && instant(next.classic.until) === deadline &&
    instant(worksheet.checked) === checked && instant(mc.asOf) < lock &&
    picked >= lock && picked < deadline && checked >= lock && checked < deadline);
  requireMatch(Number.isInteger(bank) && bank >= 0 && bank <= 1500 &&
    bank === classic.bank && bank === worksheet.bank && Number.isInteger(count) && count >= 0 && count <= 15);

  const players = new Map(mc.players.map(p => [p.id, p]));
  requireMatch(players.size === mc.players.length);
  function squad(ids, target) {
    const members = unique(ids);
    requireMatch(members.size === 15);
    const positions = [0,0,0,0,0], clubs = new Map();
    for (const id of members) {
      const p = players.get(id);
      requireMatch(p && Number.isInteger(p.p) && p.p >= 1 && p.p <= 4 &&
        typeof p.t === "string" && /^[A-Z]{3}$/.test(p.t));
      positions[p.p]++;
      const n = (clubs.get(p.t) || 0) + 1;
      if (target) requireMatch(n <= 3);
      clubs.set(p.t, n);
    }
    requireMatch(positions.join() === "0,2,5,5,3");
    return members;
  }
  const saved = squad(Object.keys(mc.classic.sell).map(Number));
  const removed = unique(classic.outs), added = unique(classic.ins);
  requireMatch(removed.size === added.size && [...removed].every(id => saved.has(id)) &&
    [...added].every(id => !saved.has(id)));
  const locked = squad([...saved].filter(id => !removed.has(id)).concat(...added));
  const target = squad(next.classic.fifteen, true);
  sameMembers(target, unique(budget.fifteen));

  // A correct total can mask a row accidentally inherited from a previous
  // plan. Match both directions of the set difference before rendering.
  function side(rows, from, to, expected) {
    requireMatch(Array.isArray(rows) && rows.length === count);
    sameMembers(unique(rows.map(r => r.id)), new Set([...from].filter(id => !to.has(id))));
    const items = rows.map(({id, price}) => {
      const {n: name, p: position, t: club} = players.get(id);
      requireMatch(Number.isInteger(price) && price >= 20 && price <= 200 && typeof name === "string" &&
        name.trim() && name.length <= 80 && !/[\u0000-\u001f\u007f]/.test(name));
      return {name, position, club, price};
    });
    requireMatch(items.reduce((sum, p) => sum + p.price, 0) === expected);
    return items;
  }
  return {gw, bank, sales, purchases, count, checked, deadline,
    selling: side(worksheet.out, locked, target, sales),
    buying: side(worksheet.in, target, locked, purchases)};
}

function escape(value) {
  return value.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function field(price, label, group) {
  return '<span class="input"><span>£</span><input autocomplete="off" inputmode="decimal" spellcheck="false" ' +
    'aria-label="' + escape(label) + ' in millions of pounds" aria-describedby="limits" maxlength="6" data-group="' +
    group + '" value="' + (price / 10).toFixed(1) + '"><span>m</span></span>';
}
function playerRows(group, list) {
  return list.map(({name, club, position, price}) => {
    const role = ["","GK","DEF","MID","FWD"][position];
    const label = name + " " + club + (group === "out" ? " selling price" : " purchase price");
    return '<label class="player"><span class="pos">' + role + '</span>' +
      '<span class="name">' + escape(name) + '<small>' + club + '</small></span>' + field(price, label, group) + '</label>';
  }).join("\n");
}

// Only these pure helpers and the DOM handlers are sent to the browser.
// Pass dates as ISO strings on time elements. Never inline player data in JS.
function activate() {
  const el = id => document.getElementById(id);
  const fields = Array.from(document.querySelectorAll("input"));
  if (location.protocol === "http:" || location.protocol === "https:") el("back").setAttribute("href", "/fpl/");

  function parsePrice(raw) {
    const text = raw.trim().replace(",", ".");
    if (!/^\d{1,3}(?:\.\d)?$/.test(text)) return null;
    return Math.round(Number(text) * 10);
  }
  function update() {
    const sums = {bank: 0, out: 0, in: 0};
    const bad = new Set();
    let changes = 0;
    for (const input of fields) {
      const key = input.dataset.group, n = parsePrice(input.value);
      const invalid = n === null || (key === "bank" ? n > 1500 : n < 1 || n > 300);
      input.setAttribute("aria-invalid", String(invalid));
      if (invalid) { bad.add(key); continue; }
      if (n !== parsePrice(input.defaultValue)) changes++;
      sums[key] += n;
    }
    const left = sums.bank + sums.out - sums.in;
    const result = bad.size ? "Check prices" : balance(left);
    const state = bad.size ? "bad" : left < 0 ? "short" : left === 0 ? "zero" : "ok";
    el("balance").textContent = el("mobile").textContent = result;
    el("bottom").dataset.state = el("total").dataset.state = state;
    el("sales").textContent = bad.has("out") ? "—" : money(sums.out);
    el("buys").textContent = bad.has("in") ? "—" : money(sums.in);
    el("math").textContent = bad.size ? "Check the highlighted amounts." :
      money(sums.bank) + " + " + money(sums.out) + " − " + money(sums.in);
    el("edited").textContent = bad.size ? "Enter a valid price" :
      changes ? changes + (changes === 1 ? " amount changed" : " amounts changed") : "Original prices";
    el("limits").hidden = !bad.size;
  }
  const checked = Date.parse(el("checked").dateTime);
  const until = Date.parse(el("deadline").dateTime);
  const expiry = Date.parse(el("expiry").dateTime);
  let timer;
  function checkAge() {
    clearTimeout(timer);
    const now = Date.now();
    const notice = el("notice");
    notice.textContent = now >= until ? "Deadline passed. These figures are for review only." :
      now < checked - 60000 ? "Check your device clock before using these figures." :
      now >= expiry ? "Price check expired. Verify the bank and every price in FPL before deciding." : "";
    notice.hidden = !notice.textContent;
    if (now < until) {
      const boundary = now < expiry ? expiry : until;
      timer = setTimeout(checkAge, Math.min(60000, boundary - now + 1));
    }
  }
  for (const input of fields) input.addEventListener("input", update);
  el("restore").addEventListener("click", () => {
    for (const input of fields) input.value = input.defaultValue;
    update();
  });
  window.addEventListener("pageshow", checkAge);
  document.addEventListener("visibilitychange", checkAge);
  checkAge();
  update();
}

const STYLE = `
*{box-sizing:border-box}
body{margin:0;background:#0c1119;color:#edf2fd;font:16px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:960px;margin:auto;padding:16px clamp(12px,4vw,38px) 32px}
header,.row,.head,.player,.bank,.input,#back{display:flex;align-items:center;gap:10px}
header,.row,.head{flex-wrap:wrap;justify-content:space-between}
header{border-bottom:1px solid #293849;padding-bottom:10px}
#back{color:#69e3bc;font-weight:650;text-decoration:none;min-height:44px}
#back:hover{text-decoration:underline}
.stamp,.math,footer,#edited{font-size:13px;color:#bac9d9}
h1{font-size:clamp(26px,5vw,42px);line-height:1.14;letter-spacing:-.04em;margin:20px 0 8px}
h2{font-size:17px;margin:0}
p{margin:8px 0 16px;color:#c0cddd;font-size:15px;max-width:76ch}
#notice,#limits{font-size:14px;color:#ffda99;border-left:3px solid #ffbc60;padding:8px 12px;background:#2b2218}
#limits{color:#ffc1b6;border-left-color:#ffa391;background:#36201f}
button{font:inherit;font-size:14px;color:#7be2ec;border-radius:10px;border:1px solid #3a5167;background:#14202f;min-height:44px;padding:7px 13px;cursor:pointer}
button:hover{background:#20344b}
:focus-visible,.input:focus-within{outline:3px solid #7de7ff;outline-offset:2px}
.row{padding:10px 2px}
section,.total{background:#141e2d;border:1px solid #2a3d52;border-radius:15px}
.total{background:#102825;border-color:#286a5c;padding:14px 18px}
.label{font-size:12px;letter-spacing:.09em;font-weight:700;text-transform:uppercase}
output{display:block;font-size:clamp(25px,4vw,34px);letter-spacing:-.035em;font-weight:740;line-height:1.3}
output,#mobile{color:#70edbe}
[data-state="short"],[data-state="bad"]{background:#30201f;border-color:#c77973}
[data-state="zero"]{background:#302817;border-color:#ae8c4e}
[data-state="short"] output,[data-state="bad"] output,[data-state="short"] #mobile,[data-state="bad"] #mobile{color:#ffb9ac}
[data-state="zero"] output,[data-state="zero"] #mobile{color:#ffd181}
.bank{font-size:14px;font-weight:620}
.columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:0 0 16px}
.head{padding:14px 16px}.head b{font-size:19px;color:#7bdcea}
.player{border-top:1px solid #2a3749;padding:8px 14px;cursor:text;break-inside:avoid}
.pos{font-size:11px;font-weight:660;color:#b4c5dc;width:34px}
.name{margin-right:auto;font-weight:570;overflow-wrap:anywhere}
.name small{display:block;color:#b7c5da;font-weight:450;font-size:12px}
.input{background:#0b121b;border:1px solid #435267;border-radius:9px;padding:0 8px;color:#acbbcf;gap:1px;flex:none}
.input:has([aria-invalid=true]){border-color:#ff9f91;box-shadow:0 0 0 1px #ff9f91}
.input input{color:#fff;font:inherit;font-size:16px;width:55px;min-height:44px;background:transparent;border:0;outline:none;text-align:center;scroll-margin-block:16px 90px}
.method{font-size:14px}
footer{margin-top:20px;border-top:1px solid #273748;padding-top:14px}
footer time{font-weight:600}
#bottom{display:none}
@media(max-width:700px){
  main{padding-top:8px;padding-bottom:env(safe-area-inset-bottom,0)}
  header{gap:0}
  .columns{grid-template-columns:1fr}
  .total{padding:12px 14px}
  .player{padding:7px 12px;gap:6px}
  #bottom{display:flex;position:sticky;bottom:0;background:#101a28;border:1px solid #354d64;border-radius:12px;box-shadow:0 -4px 18px #080d1588;
    padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));align-items:center;justify-content:space-between;gap:10px;margin-top:12px;font-weight:650}
  #bottom span{font-size:13px;color:#c5d2df}
}
@media(max-width:470px){.bank{width:100%;justify-content:space-between}}
@media print{
  body,section,.total,.input,input,main *{background:white!important;color:#111!important;box-shadow:none!important}
  main{padding:0}body,p,.method{font-size:12px}
  #bottom,button{display:none!important}
  .columns{grid-template-columns:repeat(2,1fr)}
  .input input{min-height:22px}.player{padding:3px 8px}h1{font-size:25px}
}
`;

function renderWorksheet(data, mc, next) {
  return draw(reconcile(data,mc,next));
}

// The settled GW18 roster and GW19 plan are now in the same model.
// Replay the private planner before showing prices for a proposed move.
function renderCurrent(sample,now=Date.now()) {
  const core=require('../src/engine.js'),create=require('../src/mc_engine.js').create;
  const MC=require('../data/mc_data.json'),plan=require('../data/next_plan.json');
  requireMatch(sample?.fixturesVerified && sample.gw===19 && sample.gw===MC.gw.next &&
    sample.deadline===plan.classic.until && sample.classic?.wildcard && sample.classic.free===2 &&
    core.weeklySampleValid(sample,core.weeklyWindow({MC},now),now));
  const active=core.weeklyModel({MC},sample,create);
  const best=core.monthlyOptions(active,sample,now,false)[0];
  requireMatch(best?.key==='priority' && best.free===5);
  const week=best.weeks[0], {bank,sell,owned}=sample.classic;
  const target=week.xi.concat(week.bench);
  sameMembers(unique(target),unique(plan.classic.fifteen));
  sameMembers(unique(owned),unique(Object.keys(MC.classic.sell).map(Number)));
  const side=(ids,prices)=>ids.map(id=>{
    const p=active.E.P[id],price=prices[id];
    requireMatch(p && Number.isInteger(price) && price>=20 && price<=200);
    return {name:p.n,club:p.t,position:p.p,price};
  });
  const selling=side(owned.filter(i=>!target.includes(i)),sell);
  const buying=side(target.filter(i=>!owned.includes(i)),sample.prices);
  const sum=a=>a.reduce((n,p)=>n+p.price,0);
  const sales=sum(selling),purchases=sum(buying),count=selling.length;
  requireMatch(count===week.changes.length && count===buying.length &&
    Number.isSafeInteger(bank) && bank+sales-purchases===week.cash && week.cash>=0);
  return draw({gw:sample.gw,checked:instant(sample.asOf),deadline:instant(sample.deadline),
    count,bank,sales,purchases,selling,buying});
}

function draw({gw, checked, deadline, count, bank, sales, purchases, selling, buying}) {
  const script = '"use strict";\n' + money + "\n" + balance + "\n(" + activate + ")();";
  const hash = createHash("sha256").update(script).digest("base64");
  const time = (id, ms) => '<time id="' + id + '" datetime="' + new Date(ms).toISOString() + '">' + dateLabel(ms) + '</time>';
  const result = balance(bank + sales - purchases);
  const players = count + (count === 1 ? " player" : " players");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:,">
<title>GW${gw} wildcard budget · FPL Mission Control</title>
<style>${STYLE}</style>
</head>
<body><main>
<header>
<a id="back" href="FPL-Mission-Control.html"><span aria-hidden="true">←</span> FPL Mission Control</a>
<span class="stamp">Checked ${time("checked", checked)}</span>
</header>
<h1>GW${gw} wildcard budget</h1>
<div class="stamp">Deadline ${time("deadline", deadline)}</div>
<p id="notice" role="status" hidden></p>
<p>Enter your bank and selling prices from FPL. Check the purchase prices too. The balance updates as you type.</p>
<div class="row total" id="total">
<div aria-live="polite" aria-atomic="true">
<div class="label" id="balance-label">Estimated balance</div>
<output id="balance" aria-labelledby="balance-label">${result}</output>
<div id="math" class="math">${money(bank)} + ${money(sales)} − ${money(purchases)}</div>
</div>
<label class="bank">Bank ${field(bank, "Bank", "bank")}</label>
</div>
<div class="row"><div id="edited">Original prices</div><button type="button" id="restore">Reset prices</button></div>
<p id="limits" hidden>Use one decimal place at most. Bank £0–150m · Players £0.1–30m.</p>
<noscript>Enable JavaScript to recalculate. The figures shown are the original estimates.</noscript>
<div class="columns">
<section aria-labelledby="sell-h">
<div class="head"><h2 id="sell-h">Sell · ${players}</h2><b id="sales">${money(sales)}</b></div>
${playerRows("out", selling)}
</section>
<section aria-labelledby="buy-h">
<div class="head"><h2 id="buy-h">Buy · ${players}</h2><b id="buys">${money(purchases)}</b></div>
${playerRows("in", buying)}
</section>
</div>
<p class="method">This estimate assumes the GW${gw-1} squad at lock, saved purchase prices and no further moves. Selling prices can differ from market prices. Players you keep cancel out of the calculation.</p>
<p class="method">The plan is provisional. Verify all prices in FPL before making transfers. Edits stay on this page and reset on reload. The worksheet cannot submit a transfer or activate a chip.</p>
<footer>Price check expires ${time("expiry", Math.min(deadline, checked + 86400000))}. All amounts are in millions of pounds.</footer>
<div id="bottom" aria-hidden="true"><span>Balance</span><b id="mobile">${result}</b></div>
</main>
<script>${script}</script>
</body></html>
`;
}
module.exports = { renderWorksheet, renderCurrent };
