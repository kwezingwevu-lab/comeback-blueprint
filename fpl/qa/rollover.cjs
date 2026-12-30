/* Exercise the actual dist page through a deadline, the end of fixtures and
 * the next waiver run, in a local browser profile with no upstream access.
 * Run from fpl/: node qa/rollover.cjs [chromium|webkit] */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const live = require("../data/live.json");
const data = require("../data/mc_data.json");
const next = fs.existsSync(path.join(__dirname, "../data/next_plan.json")) ? require("../data/next_plan.json") : null;
const dist = path.join(__dirname, "../dist");
const files = new Set(fs.readdirSync(dist));
const mime = { ".html": "text/html", ".js": "application/javascript", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
let interrupted = false;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (interrupted && url === "/fpl/sw.js") {
    const worker = fs.readFileSync(path.join(dist, "sw.js"), "utf8").replace(/var CACHE = "([^"]+)";/, 'var CACHE = "$1-update";');
    return res.writeHead(200, { "Content-Type": mime[".js"], "Cache-Control": "no-store" }).end(worker);
  }
  if (interrupted && (url === "/fpl/" || url === "/fpl/index.html")) return res.writeHead(503).end("Unavailable");
  if (url === "/other/") return res.writeHead(200, { "Content-Type": "text/html" }).end("<p>Other app</p>");
  const file = url.startsWith("/fpl/") ? url.slice(5) || "index.html" : "";
  if (!files.has(file)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": mime[path.extname(file)], "Cache-Control": "no-cache" });
  fs.createReadStream(path.join(dist, file)).pipe(res);
});
async function verifyMatchPreview(browser, engineName, root, gw, due) {
  // Isolated context. Keep service workers out of the simulated API responses.
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  try {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const test = id => page.getByTestId(id);
    const panel = test("match-status");
    const now = due + 3 * 3600000;
    const iso = hours => new Date(now + hours * 3600000).toISOString();
    const good = { asOf: iso(0), gw, started: 4, finished: 1, total: 6, settled: false,
      classicDeadline: iso(48), draftDeadline: iso(47), waivers: iso(24) };
    let packet = good, calls = 0, hold;
    const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
    const enabled = html.replace("</head>", '<meta name="fpl-match-status" content="enabled"></head>');
    assert.notEqual(enabled, html);
    await page.clock.setFixedTime(new Date(now));
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url === root + "/fpl/") return route.fulfill({ contentType: "text/html", body: enabled });
      if (url === root + "/fpl/status.json") {
        calls++;
        if (route.request().method() !== "GET") errors.push("unexpected method");
        if (hold) return hold(route);
        return packet ? route.fulfill({ json: packet }) : route.abort();
      }
      if (url.startsWith(root + "/")) return route.continue();
      errors.push("external request");
      return route.abort();
    });
    await page.goto(root + "/fpl/");
    await panel.getByText("1 of 6 finished · 3 in play").waitFor();
    assert.equal(await panel.locator("time").count(), 3);
    assert.equal(await panel.locator("time").first().getAttribute("datetime"), good.waivers);
    assert.match(await panel.innerText(), /Draft deadline/);
    const after = new Date(Date.parse(good.waivers) + 2 * 3600000);
    assert.ok((await panel.innerText()).includes(after.toISOString().slice(11,16)), "SAST");
    assert.match(await test("status").innerText(), /Saved GW/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    // Simulate a connection loss during a slow refresh. A quick reconnect
    // must get a new reading even if the previous request is still pending.
    const stalled = new Promise(resolve => { hold = resolve; });
    await test("check-matches").click();
    const old = await stalled;
    hold = null;
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await panel.getByText(/Offline/i).first().waitFor({ timeout: 2000 });
    assert.doesNotMatch(await panel.innerText(), /in play/);
    assert.equal(await panel.locator("time").count(), 0);
    packet = { ...good, finished: 2 };
    const beforeReconnect = calls;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await panel.getByText("2 of 6 finished · 2 in play").waitFor({ timeout: 3000 });
    await old.abort();
    assert.equal(calls, beforeReconnect + 1);
    assert.match(await panel.innerText(), /2 of 6 finished/);
    assert.match(await test("status").innerText(), /Classic deadline closed/);
    console.log("PASS", engineName, "offline clears match counts and reconnect replaces a pending refresh");
    const refresh = async value => {
      const before = calls;
      packet = value;
      await test("check-matches").click();
      await page.locator('[data-testid="match-status"][aria-busy="false"]').waitFor();
      assert.equal(calls, before + 1);
      assert.match(await test("status").innerText(), /Classic deadline closed/);
    };
    for (const bad of [null, { ...good, asOf: iso(-2) }, { ...good, asOf: iso(1) },
      { ...good, waivers: "2031-02-30T12:00:00Z" }, { ...good, gw: gw + 1 }, { ...good, total: 0 },
      { ...good, draftDeadline: iso(0) }, { ...good, settled: true }]) {
      await refresh(bad);
      assert.match(await panel.innerText(), /unavailable/);
      assert.equal(await panel.locator("time").count(), 0);
    }
    console.log("PASS", engineName, "status rejects outages, stale or invalid feeds and mismatched weeks");
    const done = { ...good, started: 6, finished: 6, draftDeadline: good.classicDeadline, waivers: iso(0) };
    await refresh(done);
    assert.match(await panel.innerText(), /Waiting for Classic and Draft/);
    assert.match(await panel.innerText(), /Waivers closed/);
    assert.equal(await panel.locator("time").count(), 2);
    await refresh({ ...done, settled: true });
    assert.match(await panel.innerText(), /Results confirmed/);
    assert.doesNotMatch(await page.locator(".landing").innerText(), /Make \d+ transfer|Captain |Hold —/i);
    assert.deepEqual(errors, []);
    console.log("PASS", engineName, "320 px, retry, SAST, split deadlines, waiver and result states keep plan locked");
    assert.equal(await page.locator('[data-testid="cup-result"]').count(), 0);
    const finEv = [...(data.gw?.events || [])].reverse().find(e => e && e.fin === true && e.dl);
    if (finEv) {
      const cupMeta = Buffer.from(JSON.stringify({ gw: finEv.id, deadline: finEv.dl, won: false, mine: 65, theirs: 81, checked: iso(0) })).toString("base64");
      const withCup = enabled.replace("</head>", '<meta name="fpl-cup-result" content="' + cupMeta + '"></head>');
      await page.unroute("**/*");
      await page.route("**/*", route => {
        const url = route.request().url();
        if (url === root + "/fpl/") return route.fulfill({ contentType: "text/html", body: withCup });
        if (url === root + "/fpl/status.json") return route.fulfill({ json: { ...done, settled: true } });
        if (url.startsWith(root + "/")) return route.continue();
        errors.push("external request");
        return route.abort();
      });
      await page.goto(root + "/fpl/");
      const cupEl = page.locator('[data-testid="cup-result"]');
      await cupEl.waitFor();
      assert.match(await cupEl.innerText(), new RegExp("Overall Cup · GW" + finEv.id + " · Lost 65–81\\. You are out\\."));
      console.log("PASS", engineName, "cup-result note renders in private preview from verified finished Overall Cup meta");
    }
  } finally { await page.close(); }
}

async function run(engine) {
  const browser = await engine.launch(engine === chromium && process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH, args: ["--disable-gpu"] } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const root = "http://127.0.0.1:" + server.address().port;
    const test = id => page.getByTestId(id);
    const errors = [];
    const engineName = engine.name() + " " + browser.version();
    page.setDefaultTimeout(60000);
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => {
      if (route.request().url().startsWith(root + "/")) return route.continue();
      errors.push("external request");
      return route.abort();
    });
    const gw = Number(live.next_event);
    const due = Date.parse(live.events.find(e => e.id === gw).deadline_time);
    const end = Math.max(...live.fixtures.filter(f => f.event === gw).map(f => Date.parse(f.kickoff_time)).filter(Number.isFinite)) + 2 * 3600000 + 1;
    const landing = page.locator(".landing");
    const action = id => landing.locator('[data-upcoming="' + id + '"]');
    const check = async () => {
      assert.equal(await page.locator(".boundary").count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
      assert.deepEqual(errors, []);
    };
    const resume = async (ms, evt) => {
      await page.clock.setFixedTime(new Date(ms));
      await page.evaluate(name => (name === "visibilitychange" ? document : window).dispatchEvent(new Event(name)), evt);
    };
    await page.clock.setFixedTime(new Date(due - 1000));
    await page.goto(root + "/other/");
    await page.evaluate(async () => {
      localStorage.setItem("other-app", "saved");
      if (window.caches) {
        await caches.open("other-app");
        await caches.open("fpl-mc-obsolete");
      }
    });
    await page.goto(root + "/fpl/");
    await test("menu").waitFor();
    assert.match(await test("status").innerText(), /to deadline/);
    assert.equal(await test("match-status").count(), 0);
    await check();
    await resume(due, "visibilitychange");
    await test("status").getByText("Classic deadline closed").waitFor();
    assert.doesNotMatch(await landing.innerText(), /Make \d+ transfer|Captain |— points|Hold —/i);
    await check();
    assert.equal(await test("match-status").count(), 0);
    console.log("PASS", engineName, "exact deadline on resume");
    if (next && Date.parse(next.classic.until) > due) {
      await action("plan-next").click();
      await test("plan-next-fifteen").waitFor();
      assert.equal(await test("plan-next-fifteen").locator(".row").count(), 16);
      const planText = await page.locator("body").innerText();
      assert.doesNotMatch(planText, /if more, Elvedi for Van Hecke/i);
      if (next.classic.lines.some(line => line.includes("Combine Hughes with"))) {
        assert.match(planText, /Steele to save £0\.2m/);
        assert.match(planText, /Combine Hughes with Woodman for £0\.4m or Steele for £0\.5m/);
        console.log("PASS", engineName, "updated budget options in Classic plan");
      }
      await check();
      await test("tab-command").click();
      await landing.waitFor();
      console.log("PASS", engineName, "next Classic route and 15 players");
    }
    if (Number.isFinite(end) && end < Date.parse(live.events.find(e => e.id === gw + 1)?.deadline_time)) {
      await resume(end, "pageshow");
      await page.locator('.landing[data-plan="app"][data-window="closed"]').waitFor();
      if (require("../data/plan.json").plan?.weeks?.[0]?.gw === gw) {
        assert.match(await test("ld-aside").innerText(), /^Solved plan set aside.*deadline has passed/);
      }
      assert.doesNotMatch(await landing.innerText(), /Captain |Make \d+ transfer|Hold —|Sign |Sell |Buy /i);
      await check();
      console.log("PASS", engineName, "after last match, expired advice stays hidden");
    }
    if (next && next.draft) {
      const waiver = Date.parse(data.draft.events[next.gw]?.wv);
      if (waiver > due && waiver < Date.parse(next.draft.until)) {
        await resume(waiver - 1, "focus");
        await action("df-next").click();
        await test("df-next-status").waitFor();
        assert.doesNotMatch(await test("df-next").innerText(), /still to be signed before/);
        await check();
        await resume(waiver, "pageshow");
        await test("df-next-status").filter({ hasText: /Claims closed/ }).waitFor();
        assert.equal(await test("df-next").locator('[data-state="claim"]').count(), 0);
        assert.doesNotMatch(await test("df-next").innerText(), /Follow this list|still to be signed/);
        await check();
        await test("tab-command").click();
        await action("df-next").filter({ hasText: /Draft review/ }).waitFor();
        await resume(Math.max(...["classic","draft","redraft"].map(part => Date.parse(next[part].until))), "focus");
        await action("df-redraft").waitFor({ state: "detached" });
        assert.equal(await landing.locator("[data-upcoming]").count(), 0);
        await check();
        console.log("PASS", engineName, "waiver closure, draft review and independent plan expiry");
      }
    }
    assert.equal(await page.evaluate(() => localStorage.getItem("other-app")), "saved");
    if (engine === chromium) {
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
      const keys = await page.evaluate(() => caches.keys());
      assert.ok(keys.includes("other-app"));
      assert.ok(!keys.includes("fpl-mc-obsolete"));
      const siblingCached = await page.evaluate(async () => {
        await fetch("/other/");
        return !!(await caches.match("/other/"));
      });
      assert.equal(siblingCached, false);
      interrupted = true;
      const failedState = await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        const state = new Promise((resolve, reject) => {
          const limit = setTimeout(() => reject(new Error("update timed out")), 30000);
          reg.addEventListener("updatefound", () => {
            const candidate = reg.installing;
            candidate.addEventListener("statechange", () => {
              if (["redundant", "activated"].includes(candidate.state)) {
                clearTimeout(limit);
                resolve(candidate.state);
              }
            });
          }, { once: true });
        });
        await reg.update();
        return state;
      });
      assert.equal(failedState, "redundant");
      await page.reload();
      await test("menu").waitFor();
      await check();
      assert.deepEqual(await page.evaluate(() => caches.keys().then(names => names.filter(n => !n.endsWith("-update")))), keys);
      console.log("PASS", engineName, "interrupted upgrade leaves the last working shell available during a server failure");
      await page.context().setOffline(true);
      await page.reload();
      await test("menu").waitFor();
      await check();
      assert.equal(await page.evaluate(() => localStorage.getItem("other-app")), "saved");
      console.log("PASS", engineName, "cache isolation and offline reopen");
    }
    console.log("PASS", engineName, "sibling storage intact and no app errors");
    await page.close();
    await verifyMatchPreview(browser, engineName, root, gw, due);
  } finally {
    await browser.close();
  }
}
server.listen(0, "127.0.0.1", async () => {
  try {
    await run(process.argv[2] === "webkit" ? webkit : chromium);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
