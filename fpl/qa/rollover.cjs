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
    await check();
    await resume(due, "visibilitychange");
    await test("status").getByText("Classic deadline closed").waitFor();
    assert.doesNotMatch(await landing.innerText(), /Make \d+ transfer|Captain |— points|Hold —/i);
    await check();
    console.log("PASS", engineName, "exact deadline on resume");
    if (next && Date.parse(next.classic.until) > due) {
      await action("plan-next").click();
      await test("plan-next-fifteen").waitFor();
      assert.equal(await test("plan-next-fifteen").locator(".row").count(), 16);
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
