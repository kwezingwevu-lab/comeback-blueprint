"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const vm = require("node:vm");
const { renderWorksheet } = require("./worksheet.cjs");

const checked = Date.parse("2032-12-31T22:40:00Z");
const iso = h => new Date(checked + h * 3600000).toISOString();
const id = i => 9730000 + i;
function fixture(hours = 36) {
  const positions = [1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,1,2,4];
  const players = positions.map((p,i) => ({
    id:id(i), n:"Player " + String.fromCharCode(65+i), t:["AAA","BBB","CCC","DDD","EEE","FFF"][i%6], p
  }));
  const classic = {
    gw: 4, checked:iso(0), deadline:iso(-2), nextDeadline:iso(hours), bank:3,
    ins:[id(15)], outs:[id(0)], transfers:1
  };
  const fifteen = players.slice(0,15).map(p => p.id);
  const mc = {
    asOf:iso(-20), players, classic:{ entry: 95510343, mgr:"Private label", sell:Object.fromEntries(fifteen.map(i => [i,{}])) },
    gw:{next:4, events:[{id:4,dl:iso(-2),fin:false}, {id:5,dl:iso(hours),fin:false}]}
  };
  fifteen[0] = id(15);
  fifteen[2] = id(16);
  fifteen[12] = id(17);
  const next = {gw:5, classic:{until:iso(hours), fifteen}};
  const budget = {gw:5, checked:iso(0), bank:3, count:2, sales:124, purchases:125, fifteen:[...fifteen]};
  const worksheet = {gw:5, checked:iso(0), bank:3, out:[{id:id(2),price:63},{id:id(12),price:61}],
    in:[{id:id(16),price:67},{id:id(17),price:58}]};
  return {note:{classic,budget},worksheet,mc,next};
}
const render = s => renderWorksheet(s, s.mc, s.next);
const scriptOf = page => page.match(/<script>([^]*?)<\/script>/)[1];

test("reconciled prices, SAST dates across New Year and no private data in the worksheet", () => {
  const s = fixture(), before = structuredClone(s), page = render(s);
  assert.deepEqual(s, before);
  assert.equal((page.match(/<input /g)||[]).length, 5);
  assert.match(page,/£0.2m left/);
  assert.match(page,/£0.3m \+ £12.4m − £12.5m/);
  assert.match(page,/Sat 1 Jan 2033 · 00:40 SAST/);
  assert.match(page,/Sun 2 Jan 2033 · 12:40 SAST/);
  assert.match(page,/Sun 2 Jan 2033 · 00:40 SAST/);
  assert.doesNotMatch(page,/97300\d\d|95510343|Private label|Player A\b|Player P\b/);
  assert.doesNotMatch(page,/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|WebSocket)\b|https?:\/\//);
  // An explicit local icon prevents Firefox from trying /favicon.ico under the locked policy.
  assert.ok(page.includes('<link rel="icon" href="data:,">'));
  assert.ok(page.includes("img-src data:;"));
  assert.ok(page.includes("script-src 'sha256-" + createHash("sha256").update(scriptOf(page)).digest("base64") + "'"));
});

test("player labels are escaped in markup and accessible names", () => {
  const s = fixture();
  s.mc.players[2].n = "O'Neil & \"<script>x</script>\"";
  const page = render(s);
  assert.equal((page.match(/<script>/g)||[]).length,1);
  assert.equal((page.match(/O&#39;Neil &amp; &quot;&lt;script&gt;x&lt;\/script&gt;&quot;/g)||[]).length,2);
});

for (const [name, change] of Object.entries({
  "wrong next gameweek": s => s.worksheet.gw++,
  "wrong previous gameweek": s => s.note.classic.gw--,
  "malformed timestamp": s => s.note.budget.checked = s.worksheet.checked = "2033-02-30T00:00:00Z",
  "mixing price checks": s => s.worksheet.checked = iso(1),
  "check before lock": s => s.note.classic.checked = iso(-3),
  "check after deadline": s => s.worksheet.checked = s.note.budget.checked = iso(36),
  "wrong deadline": s => s.next.classic.until = iso(3),
  "conflicting calendars": s => s.mc.gw.events.push({...s.mc.gw.events[0]}),
  "finished week": s => s.mc.gw.events[0].fin = true,
  "wrong bank": s => s.worksheet.bank++,
  "invalid bank": s => s.worksheet.bank = s.note.budget.bank = s.note.classic.bank = -1,
  "wrong sales": s => s.note.budget.sales++,
  "wrong purchases": s => s.note.budget.purchases++,
  "invalid price": s => {s.worksheet.out[0].price = 0; s.note.budget.sales = 61;},
  "mismatched swap count": s => s.note.budget.count--,
  "player kept by both squads listed for sale": s => s.worksheet.out[0].id = id(15),
  "duplicate purchase": s => s.worksheet.in[1].id = id(16),
  "stale plan": s => s.next.classic.fifteen[2] = id(2),
  "role mismatch": s => s.mc.players[17].p = 3,
  "fourth player at a club": s => s.mc.players[17].t = "BBB",
  "duplicate player key": s => s.mc.players.push({...s.mc.players[0]}),
  "missing saved player": s => delete s.mc.classic.sell[id(0)],
  "invalid registered transfer": s => s.note.classic.ins[0] = id(1),
  "missing club": s => delete s.mc.players[17].t
})) {
  test("rejects " + name, () => {
    const s = fixture();
    change(s);
    assert.throws(() => render(s), /do not reconcile/);
  });
}

function boot(page, protocol) {
  const items = {}, events = {};
  function item(key) {
    return items[key] ||= { dataset:{}, setAttribute(k,v){this[k] = v;}, addEventListener(){} };
  }
  for (const [,key,value] of page.matchAll(/<time id="(\w+)" datetime="([^"]+)"/g)) item(key).dateTime = value;
  item("back").href = page.match(/id="back" href="([^"]+)"/)[1];
  let clock = checked;
  const document = {getElementById:item, querySelectorAll:() => [], addEventListener:(k,fn) => {events[k] = fn;}};
  vm.runInNewContext(scriptOf(page), {document, window:document, location:{protocol}, Date:{parse:Date.parse,now:()=>clock},
    setTimeout:()=>1, clearTimeout:()=>{}}, {timeout:1000});
  return {items, pass(hours, event) {clock = Date.parse(iso(hours)); events[event]();}};
}

test("a dated copy remains usable and clearly marks expired checks, including after tab restoration", () => {
  const local = boot(render(fixture()),"file:");
  assert.equal(local.items.back.href,"FPL-Mission-Control.html");
  assert.ok(local.items.notice.hidden);
  local.pass(-1,"pageshow");
  assert.match(local.items.notice.textContent,/device clock/);
  local.pass(24,"visibilitychange");
  assert.match(local.items.notice.textContent,/Price check expired/);
  local.pass(36,"pageshow");
  assert.match(local.items.notice.textContent,/Deadline passed/);
  const hosted = boot(render(fixture(10)),"https:");
  assert.equal(hosted.items.back.href,"/fpl/");
  assert.equal(hosted.items.expiry.dateTime,iso(10));
  hosted.pass(10,"pageshow");
  assert.match(hosted.items.notice.textContent,/Deadline passed/);
});

test("a missing Draft score does not change the verified Classic price sheet", () => {
  const s = fixture(), expected = render(s);
  s.note.draft = null;
  assert.equal(render(s), expected);
  s.note.classic.bank++;
  assert.throws(() => render(s));
});
