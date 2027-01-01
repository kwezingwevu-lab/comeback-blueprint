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
    // An offline service-worker reload can leave Firefox with a working
    // connection but no online event. A visible page must recover on its own.
    const beforeSilent = calls;
    const setConnection = value => page.evaluate(connected => {
      Object.defineProperty(navigator, "onLine", { configurable: true, value: connected });
      if (!connected) window.dispatchEvent(new Event("offline"));
    }, value);
    await setConnection(false);
    await panel.getByText(/Offline/i).first().waitFor();
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    assert.equal(calls, beforeSilent);
    packet = { ...good, finished: 3 };
    await setConnection(true);
    await panel.getByText("3 of 6 finished · 1 in play").waitFor({ timeout: 15000 });
    assert.equal(calls, beforeSilent + 1);
    await setConnection(false);
    await panel.getByText(/Offline/i).first().waitFor();
    packet = good;
    await setConnection(true);
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await panel.getByText("1 of 6 finished · 3 in play").waitFor({ timeout: 3000 });
    await page.evaluate(() => { delete navigator.onLine; });
    assert.equal(calls, beforeSilent + 2);
    assert.match(await test("status").innerText(), /Classic deadline closed/);
    console.log("PASS", engineName, "silent reconnect recovers on a timer or page return without reopening the plan");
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
    // The old aggregate response above remains valid. A fixture list must
    // agree with every aggregate and must never invent a 0–0 or a kickoff.
    const fixtures = [
      ["AAA","AAB",-5,"provisional",0,2],
      ["AAC","AAD",-2,"live",0,0],
      ["AAE","AAF",-1,"live",3,1],
      ["AAG","AAH",-1,"live",null,null],
      ["AAI","AAJ",2,"scheduled",null,null],
      ["AAK","AAL",null,"scheduled",null,null]
    ].map(([home,away,h,state,homeGoals,awayGoals]) =>
      ({ home, away, kickoff: h === null ? null : iso(h), state, homeGoals, awayGoals }));
    const board = { ...good, trades: iso(1), provisional: 1, nextKickoff: iso(2), fixtures };
    await refresh(board);
    assert.match(await panel.innerText(), /Draft trades/);
    assert.match(await panel.innerText(), /1h 0m left/);
    assert.equal(await panel.locator(".match-kick time").getAttribute("datetime"), board.nextKickoff);
    await panel.locator(".fixture-board summary").focus();
    await page.keyboard.press("Enter");
    const games = panel.locator(".fixture-row");
    await games.first().waitFor();
    assert.equal(await games.count(), 6);
    assert.match(await games.first().innerText(), /0 – 2/);
    assert.match(await games.nth(1).innerText(), /0 – 0/);
    assert.equal(await games.nth(3).locator("b").innerText(), "–");
    assert.match(await games.last().innerText(), /TBC/);
    assert.ok(await panel.evaluate(el => Array.from(el.querySelectorAll(".fixture-row,summary,.match-date"))
      .every(n => n.scrollWidth <= n.clientWidth + 1)), "fixture board fits 320 px");
    await refresh({ ...board, trades: iso(0) });
    assert.match(await panel.innerText(), /Trades closed/);
    assert.ok(await games.first().isVisible(), "refresh preserves the open match list");
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await panel.getByText(/Offline/i).first().waitFor();
    assert.equal(await games.count(), 0);
    packet = board;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await panel.locator(".fixture-board summary").waitFor();
    for (const corrupt of [
      { provisional: 2 }, { trades: iso(25) }, { nextKickoff: iso(4) },
      { fixtures: fixtures.slice(1) }, { fixtures: [fixtures[1], ...fixtures.slice(1)] },
      ...[{ home: "<img>" }, { away: "AAA" }, { state: "final" }, { homeGoals: -1 }, { homeGoals: null }]
        .map(change => ({ fixtures: [{ ...fixtures[0], ...change }, ...fixtures.slice(1)] }))
    ]) {
      await refresh({ ...board, ...corrupt });
      assert.match(await panel.innerText(), /unavailable/);
      assert.equal(await games.count(), 0);
    }
    console.log("PASS", engineName, "fixture board, trades, scores, missing kickoffs, validation, keyboard and offline recovery");
    const done = { ...good, started: 6, finished: 6, draftDeadline: good.classicDeadline, waivers: iso(0) };
    await refresh(done);
    assert.match(await panel.innerText(), /Waiting for Classic and Draft/);
    assert.match(await panel.innerText(), /Waivers closed/);
    assert.equal(await panel.locator("time").count(), 2);
    await refresh({ ...done, settled: true });
    assert.match(await panel.innerText(), /Fixture results confirmed\./);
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
    // Same app shell, no network access to the public FPL service. The
    // optional picks check must never rewrite saved data or accept bad totals.
    const week = data.gw.events.find(e => e.id === gw);
    const following = data.gw.events.find(e => e.id === gw + 1);
    if (week && following && !week.fin && data.gw.next === gw && Date.parse(data.asOf) <= now) {
      const base = { gw, deadline: week.dl, nextDeadline: following.dl, checked: iso(0), ins: [], outs: [] };
      const classic = { ...base, gross: 23, cost: 4, total: data.classic.total + 19, bank: 7, transfers: 2 };
      const draft = { ...base, mine: 11, theirs: 5 };
      const owned = new Set(Object.keys(data.classic.sell).map(Number));
      const fifteen = next?.classic?.fifteen;
      const count = fifteen?.filter(id => !owned.has(id)).length;
      const budget = fifteen && { gw: gw + 1, checked: iso(0), fifteen, count, bank: 7, sales: count * 60, purchases: count * 60 };
      let payload, current, reads = 0, updates = "", shell = enabled, matchReads = 0;
      let estimate, fixture = good, currentStatus = 204;
      const requestHeaders = [], estimateHeaders = [];
      const estimateTag = '<meta name="fpl-points-estimate" content="enabled">';
      await page.unroute("**/*");
      await page.route("**/*", route => {
        const url = route.request().url();
        if (url === root + "/fpl/") {
          const content = Buffer.from(JSON.stringify(payload)).toString("base64");
          return route.fulfill({ contentType: "text/html", body: shell.replace("</head>",
            '<meta name="fpl-locked-check" content="' + content + '">' + updates + '</head>') });
        }
        if (url === root + "/fpl/status.json") {
          matchReads++;
          return route.fulfill({ json: fixture });
        }
        if (url === root + "/fpl/current.json") {
          reads++;
          requestHeaders.push({ method: route.request().method(), ...route.request().headers() });
          return current ? route.fulfill({ json: current }) : route.fulfill({ status: currentStatus });
        }
        if (url === root + "/fpl/estimate.json") {
          estimateHeaders.push({ method: route.request().method(), ...route.request().headers() });
          if (estimate === "unreachable") return route.abort();
          return estimate ? route.fulfill({ json: estimate }) : route.fulfill({ status: 204 });
        }
        if (url === root + "/fpl/brief/") return route.fulfill({ contentType: "text/html", body: '<p id="forwards">Forward comparison</p>' });
        if (url === root + "/fpl/budget/") return route.fulfill({ contentType: "text/html", body: "<p>Budget editor</p>" });
        if (url.startsWith(root + "/")) return route.continue();
        errors.push("external request");
        return route.abort();
      });
      const open = async value => {
        payload = value;
        await page.goto(root + "/fpl/");
        await panel.getByText("1 of 6 finished · 3 in play").waitFor();
      };
      // The private static deployment ships the snapshot and worksheet
      // without a match endpoint. An accidental squad flag cannot start polling.
      const staticTags = '<meta name="fpl-budget-worksheet" content="enabled">' +
        '<meta name="fpl-forward-comparison" content="enabled">' +
        '<meta name="fpl-squad-updates" content="enabled">' + estimateTag;
      payload = { classic, draft, budget };
      const withStaticTags = body => body.replace("</head>", staticTags + "</head>");
      let review = html;
      if (budget && next.gw !== gw + 1) {
        // The real plan can still belong to the week that has just locked.
        // Test its rejection before exercising a future plan in the mock response.
        shell = withStaticTags(html);
        await page.goto(root + "/fpl/");
        await test("locked-check").waitFor();
        assert.match(await test("locked-check").innerText(), /19 pts/);
        assert.equal(await page.locator(".landing .budget-check").count(), 0);
        assert.doesNotMatch(await test("check-differences").innerText(), /Wildcard estimate/);
        assert.equal(reads + matchReads + estimateHeaders.length, 0);
        console.log("PASS", engineName, "an expired plan cannot validate a later budget");

        // Keep the real fifteen and all validators. Only advance the embedded
        // plan's calendar in this intercepted response, never the saved bundle.
        const calendar = /(nextPlan: \{[^{}]*?\bgw: )(\d+)([^{}]*?classic: \{ until: ")([^"]+)"/g;
        const matches = Array.from(html.matchAll(calendar));
        assert.equal(matches.length, 1, "exactly one saved plan calendar");
        assert.equal(Number(matches[0][2]), next.gw);
        assert.equal(matches[0][4], next.classic.until);
        review = html.replace(calendar, (_, before, id, middle) =>
          before + (gw + 1) + middle + following.dl + '"');
        assert.notEqual(review, html);
      }
      shell = withStaticTags(review);
      await page.goto(root + "/fpl/");
      await test("locked-check").waitFor();
      assert.match(await test("locked-check").innerText(), /19 pts/);
      assert.match(await page.locator(".landing").innerText(), /Saved check/);
      assert.equal(await panel.count(), 0);
      if (budget) {
        await page.locator(".landing .forward-check").waitFor();
        await page.locator(".landing .budget-check:not(.forward-check)").click();
        await page.waitForURL(root + "/fpl/budget/");
      }
      assert.equal(matchReads, 0);
      assert.equal(reads, 0);
      assert.equal(estimateHeaders.length, 0);
      console.log("PASS", engineName, "static owner review shows dated scores and budget with no match or squad reads");
      shell = review.replace("</head>", '<meta name="fpl-match-status" content="enabled"></head>');
      await open({ classic, draft, budget });
      assert.match(await test("locked-check").innerText(), /19 pts/);
      assert.match(await test("locked-check").innerText(), /11 – 5/);
      assert.match(await test("status").innerText(), /£0.7m at lock/);
      assert.match(await page.locator('[data-testid="check-differences"]').innerText(), /Squad checked at lock/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const planButton = page.locator('.landing [data-upcoming="plan-next"]');
      if (budget && await planButton.count()) {
        await planButton.click();
        await test("classic-check").waitFor();
        assert.match(await test("classic-check").innerText(), /£0.7m left/);
        assert.match(await test("plan-next-lead").innerText(), /Saved forecast/);
        assert.doesNotMatch(await test("plan-next-lead").innerText(), /m left/);
        // The selected tab is saved. Return home before reloading the shell.
        await test("tab-command").click();
        await test("locked-check").waitFor();
      }
      await open({ classic, budget: { ...budget, fifteen: [] } });
      assert.equal(await test("locked-check").count(), 1);
      assert.doesNotMatch(await test("check-differences").innerText(), /Wildcard estimate/);
      await open({ classic: { ...classic, total: classic.total + 1 }, draft: { ...draft, checked: iso(1) } });
      assert.equal(await test("locked-check").count(), 0);
      assert.doesNotMatch(await test("status").innerText(), /at lock/);
      await open({ classic: { ...classic, nextDeadline: iso(1) }, draft: { ...draft, ins: [-1] } });
      assert.equal(await test("locked-check").count(), 0);
      assert.deepEqual(errors, []);
      console.log("PASS", engineName, "dated picks, net points, bank, budget and rejection of invalid notes");
      assert.equal(reads, 0, "a preview without the owner switch makes no owner requests");
      if (budget && Date.parse(following.dl) > now) {
        assert.equal(await page.getByRole("button", { name: "Compare forwards" }).count(), 0);
        updates = '<meta name="fpl-squad-updates" content="enabled"><meta name="fpl-budget-worksheet" content="enabled"><meta name="fpl-forward-comparison" content="enabled">';
        current = { classic: { ...classic, bank: 3, gross: 26, total: data.classic.total + 22 },
          draft: { ...draft, mine: 13 }, budget: { ...budget, bank: 3 } };
        await open({ classic, draft, budget });
        const card = test("locked-check");
        await card.getByText("22 pts").waitFor({ timeout: 10000 });
        assert.match(await card.innerText(), /13 – 5/);
        assert.match(await test("data-age").innerText(), /^Plan data/);
        assert.match(await test("status").innerText(), /£0.3m at lock/);
        assert.match(await test("check-differences").innerText(), /£0.3m left/);
        assert.equal(reads, 1);
        const valid = current;
        const verifiedTimes = await card.locator("time").allTextContents();
        for (const rejected of [null, { ...valid, draft: {} }, { ...valid, draft: undefined }, { ...valid, budget: { ...valid.budget, bank: 9 } },
            { ...valid, classic: { ...valid.classic, checked: iso(-1), bank: 9 }, budget: { ...valid.budget, bank: 9 } }]) {
          current = rejected;
          const response = page.waitForResponse(root + "/fpl/current.json");
          await test("check-matches").click();
          await response;
          await page.getByText(/Squad refresh unavailable/).waitFor({ timeout: 8000 });
          if (rejected === null) {
            assert.match(await page.locator('[data-testid="squad-status"]').innerText(), /Live scores unconfirmed.*last verified scores/);
            assert.deepEqual(await card.locator("time").allTextContents(), verifiedTimes);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          }
          assert.match(await card.innerText(), /22 pts/);
          assert.match(await test("status").innerText(), /£0.3m at lock/);
        }
        current = { ...valid, draft: { ...draft, mine: 15 } };
        await test("check-matches").click();
        await card.getByText("15 – 5").waitFor({ timeout: 8000 });
        assert.equal(reads, 7);
        assert.equal(await test("squad-status").count(), 0);
        current = { ...valid, classic: { ...valid.classic, gross: 27, total: data.classic.total + 23 }, draft: null };
        await test("check-matches").click();
        await test("draft-unavailable").waitFor({ timeout: 8000 });
        assert.match(await card.innerText(), /23 pts/);
        assert.doesNotMatch(await card.innerText(), /15 – 5/);
        assert.match(await test("check-differences").innerText(), /£0.3m left/);
        current = { ...current, draft: { ...draft, mine: 16 } };
        await test("check-matches").click();
        await card.getByText("16 – 5").waitFor({ timeout: 8000 });
        assert.equal(await test("draft-unavailable").count(), 0);
        assert.equal(reads, 9);
        assert.ok(requestHeaders.every(h => h.method === "GET" && h["x-fpl-preview"] === "squads" && !h.referer));
        assert.equal(await page.getByText(/Squad refresh unavailable/).count(), 0);
        const editor = test("check-differences").getByRole("button", { name: "Check selling prices" });
        // Compute the rendered pair. The note's inherited colour must not
        // override the button's high-contrast label.
        const contrast = await editor.evaluate(el => {
          const css = getComputedStyle(el);
          const luminance = color => {
            const channels = color.match(/\d+/g).slice(0, 3).map(Number).map(x => x / 255);
            return channels.reduce((sum, x, i) => sum + [0.2126, 0.7152, 0.0722][i] *
              (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)), 0);
          };
          const a = luminance(css.color), b = luminance(css.backgroundColor);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
        assert.ok(contrast >= 4.5, "budget button contrast " + contrast.toFixed(2));
        console.log("PASS", engineName, "budget button rendered contrast", contrast.toFixed(2));
        await editor.click();
        await page.getByText("Budget editor").waitFor({ timeout: 8000 });
        assert.equal(page.url(), root + "/fpl/budget/");
        await page.goBack();
        await test("check-differences").getByRole("button", { name: "Compare forwards" }).click();
        await page.getByText("Forward comparison").waitFor({ timeout: 8000 });
        assert.equal(page.url(), root + "/fpl/brief/#forwards");
        assert.deepEqual(errors, []);
        console.log("PASS", engineName, "private squad refresh, rejected price mismatch, stale read, recovery and budget navigation");
        current = null;
        await open({});
        await test("squad-status").waitFor();
        assert.match(await test("squad-status").innerText(), /Check the official game/);
        assert.equal(await card.count(), 0);
        if (Date.parse(following.dl) > Date.parse(iso(12))) {
          await page.clock.setFixedTime(new Date(iso(12)));
          payload = { classic, draft, budget };
          await page.goto(root + "/fpl/");
          await test("squad-status").waitFor();
          assert.match(await test("squad-status").innerText(), /Check the official game/);
          assert.doesNotMatch(await card.innerText(), /19 pts|11 – 5/);
          assert.equal(await card.getByText("Locked", { exact: true }).count(), 2);
          await page.clock.setFixedTime(new Date(now));
          console.log("PASS", engineName, "unconfirmed refresh, clear retry, no saved score and 12-hour expiry");
        }
        assert.equal(estimateHeaders.length, 0, "an owner preview without the estimate switch never asks for points");

        // A settled fixture result need not mean the personal score has reconciled.
        // Keep the estimate separate from the dated picks, Draft and transfer budget.
        updates += estimateTag;
        fixture = { ...done, settled: true };
        const points = { gw, checked: iso(0), deadline: week.dl, nextDeadline: following.dl, gross: 35, cost: 4, net: 31 };
        const estimateCard = test("points-estimate");
        estimate = points;
        payload = { classic, draft, budget };
        await page.goto(root + "/fpl/");
        await estimateCard.waitFor({ timeout: 8000 });
        await panel.getByText(/Fixture results confirmed\./).waitFor();
        assert.doesNotMatch(await panel.innerText(), /Waiting for Classic and Draft/);
        const text = await estimateCard.innerText();
        for (const part of ["Provisional Classic estimate", "31 pts", "35 points − 4 transfer points", "SAST"]) {
          assert.ok(text.includes(part), "missing estimate detail " + part);
        }
        assert.equal(estimateHeaders.length, 1);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        const unchanged = async () => {
          assert.match(await card.innerText(), /19 pts/);
          assert.match(await card.innerText(), /11 – 5/);
          assert.doesNotMatch(await card.innerText(), /31 pts/);
          assert.deepEqual(await card.locator("time").allTextContents(), verifiedTimes);
          assert.match(await test("status").innerText(), /£0.7m at lock/);
          assert.match(await test("check-differences").innerText(), /£0.7m left/);
        };
        await unchanged();

        for (const bad of [{ ...points, checked: iso(-0.1) }, { ...points, net: 35 }, { ...points, gw: gw + 1 },
            null, "unreachable"]) {
          estimate = bad;
          const before = estimateHeaders.length;
          // Chromium reports requestfailed for intercepted 204 responses.
          // Check the HTTP result directly and require the rendered fallback.
          const target = root + "/fpl/estimate.json";
          const finished = bad === "unreachable"
            ? page.waitForEvent("requestfailed", { predicate: request => request.url() === target, timeout: 8000 })
            : page.waitForResponse(target, { timeout: 8000 });
          await test("check-matches").click();
          const result = await finished;
          if (bad !== "unreachable") assert.equal(result.status(), bad ? 200 : 204);
          await test("squad-status").filter({ hasText: /Live scores unconfirmed/ }).waitFor({ timeout: 8000 });
          assert.equal(estimateHeaders.length, before + 1);
          assert.equal(await estimateCard.count(), 0);
          await unchanged();
        }
        assert.ok(estimateHeaders.every(h => h.method === "GET" && h["x-fpl-preview"] === "estimate" && !h.referer));
        const attempts = estimateHeaders.length;
        currentStatus = 503;
        estimate = points;
        const failed = page.waitForResponse(root + "/fpl/current.json");
        await test("check-matches").click();
        assert.equal((await failed).status(), 503);
        await test("squad-status").filter({ hasText: /Live scores unconfirmed/ }).waitFor({ timeout: 8000 });
        assert.equal(await estimateCard.count(), 0);
        assert.equal(estimateHeaders.length, attempts);
        await unchanged();
        currentStatus = 204;
        await test("check-matches").click();
        await estimateCard.waitFor({ timeout: 8000 });
        current = valid;
        await test("check-matches").click();
        await card.getByText("22 pts").waitFor({ timeout: 8000 });
        assert.equal(estimateHeaders.length, attempts + 1);
        assert.equal(await test("squad-status").count(), 0);
        assert.equal(await estimateCard.count(), 0);
        console.log("PASS", engineName, "opt-in provisional Classic estimate, stale or invalid responses, outage and recovery");
        assert.deepEqual(errors, []);
      }
    }
  } finally { await page.close(); }
}

async function verifyOpponentPlanner(browser, engineName, root, gw, due) {
  const deadline = live.events.find(e => e.id === gw + 1)?.deadline_time;
  if (!deadline) return;
  const page = await browser.newPage({ viewport: {width:320,height:760}, isMobile:true, hasTouch:true, serviceWorkers:"block" });
  const now = due + 3600000, checked = new Date(now).toISOString();
  const expires = new Date(now + 300000).toISOString();
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const tags = '<meta name="fpl-match-status" content="enabled"><meta name="fpl-opponents" content="enabled">';
  const errors = [], tokens = { 900000001:"a".repeat(24), 900000002:"b".repeat(24) };
  const team = (entry, entry_name, rank, total) => ({entry, entry_name, rank, total});
  const league = {id:900000000, name:"Fixture league", event:gw, at:checked, standings:[
    team(900000001,"North",1,405),team(live.entry.id,"Home",2,400),team(900000002,"South",3,381)
  ]};
  const payload = { event:gw, gw:gw+1, checked, asOf:checked, expires, deadline, flagged:[], expected:1, leagues:[league], tokens };
  let reads = 0, enabled = true, stale = false;
  const test = id => page.getByTestId(id);
  const open = async () => {
    await test("menu").click();
    await page.locator('[data-menu="opponents"]').click();
    await test("scout").waitFor();
  };
  try {
    page.setDefaultTimeout(11000);
    page.on("pageerror", e => errors.push(e.name));
    await page.clock.setFixedTime(new Date(now));
    await page.route("**/*", route => {
      const req = route.request(), url = req.url();
      if (url === root + "/fpl/") return route.fulfill({
        contentType:"text/html", body:enabled ? html.replace("</head>", tags + "</head>") : html
      });
      if (url === root + "/fpl/status.json") return route.fulfill({ status:204 });
      if (url === root + "/fpl/opponents.json" || url === root + "/fpl/scout.json") {
        reads++;
        if (req.method() !== "GET" || req.headers()["x-fpl-preview"] !== "opponents") errors.push("unexpected request");
        if (url.endsWith("scout.json")) {
          if (!Object.values(tokens).includes(req.headers()["x-fpl-rival"])) errors.push("unrecognised rival");
          return route.fulfill({status:204});
        }
        return route.fulfill({json:stale ? {...payload, expires:checked} : payload});
      }
      if (!url.startsWith(root + "/")) { errors.push("external request"); return route.abort(); }
      return route.continue();
    });
    await page.goto(root + "/fpl/");
    await test("menu").waitFor();
    await test("menu").click();
    await page.locator('[data-mode="full"]').click();
    for (const [tab,id] of [["rivals","rv-scout"],["draft","df-scout"]]) {
      await test("tab-" + tab).click();
      assert.equal(await test("sec-" + id).getAttribute("aria-expanded"),"false");
      assert.equal(await page.locator('.section .sec-h[aria-expanded="true"]').count(),1);
    }
    assert.equal(reads,0);
    await open();
    const report = test("scout-report");
    await test("scout-source").filter({hasText:"1 of 1 tables verified"}).waitFor();
    await page.locator('[data-testid="scout-detail"]').filter({hasText:"unavailable"}).waitFor();
    assert.match(await report.innerText(),/You trail by 5 pts/);
    await test("scout-search").fill("#3");
    await report.filter({hasText:"South"}).waitFor();
    assert.match(await report.innerText(),/You lead by 19 pts/);
    assert.doesNotMatch(await report.innerText(),/North/);
    await test("scout-search").fill("missing team");
    await report.waitFor({state:"detached"});
    await test("scout-pools").click();
    await report.waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await test("scout-cups").click();
    assert.equal(await report.count(),0);
    await test("scout-classic").click();
    stale = true;
    await test("scout").getByRole("button",{name:"Refresh",exact:true}).click();
    await test("scout-source").filter({hasText:"Live check unavailable"}).waitFor();
    assert.doesNotMatch(await test("scout").innerText(),/Fixture league/);
    await test("tab-command").click();
    enabled = false;
    const count = reads;
    await page.reload();
    await open();
    await test("scout-source").filter({hasText:"Saved"}).waitFor();
    await test("scout-draft").click();
    await report.waitFor();
    assert.equal(reads,count);
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes("Fixture league")),false);
    assert.deepEqual(errors,[]);
    console.log("PASS",engineName,"opponent planner, scoped reads, search, stale board, pool and offline Draft");
  } finally { await page.close(); }
}

async function verifyWeeklyPoints(browser, engineName, root, gw, due) {
  const deadline = live.events.find(e => e.id === gw + 1)?.deadline_time;
  if (!deadline) return;
  const page = await browser.newPage({viewport:{width:320,height:760},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  const now = due + 3600000, checked = new Date(now).toISOString();
  const model = require("../src/mc_engine.js").create(data), saved = model.classicSquad();
  const tags = '<meta name="fpl-match-status" content="enabled"><meta name="fpl-weekly" content="enabled">';
  const html = fs.readFileSync(path.join(dist,"index.html"),"utf8").replace("</head>",tags+"</head>");
  const sample = {gw:gw+1,checked,asOf:checked,expires:new Date(now+300000).toISOString(),deadline,
    prices:Object.fromEntries(data.players.map(p=>[p.id,Math.round(p.pr*10)])),flagged:[],fixturesVerified:true,
    scores:[{gw:1,high:138,mine:59}],classic:{owned:saved.squad.map(p=>p.id),bank:Math.round(saved.bank*10),
      sell:Object.fromEntries(saved.squad.map(p=>[p.id,Math.round(p.sell*10)])),free:1,wildcard:false},
    draft:{owned:model.draftRoster(data.draft.me).map(p=>p.id),deadline,checked}};
  const errors = [], panel=page.getByTestId("weekly-points");
  let reads=0;
  try {
    page.setDefaultTimeout(16000);
    page.on("pageerror",e=>errors.push(e.name));
    await page.clock.setFixedTime(new Date(now));
    await page.route("**/*",route=>{
      const req=route.request(), url=req.url();
      if (url === root+"/fpl/") return route.fulfill({contentType:"text/html",body:html});
      if (url === root+"/fpl/status.json") return route.fulfill({status:204});
      if (url === root+"/fpl/weekly.json") {
        reads++;
        if (req.method()!=="GET" || req.headers()["x-fpl-preview"]!=="weekly") errors.push("unexpected weekly request");
        return route.fulfill({json:sample});
      }
      if (!url.startsWith(root+"/")) { errors.push("external request"); return route.abort(); }
      return route.continue();
    });
    await page.goto(root+"/fpl/");
    const enter=game=>page.locator('[data-weekly="'+game+'"]');
    await enter("classic").waitFor();
    assert.equal(reads,0);
    await enter("classic").click();
    await panel.locator(".wk-hits").filter({hasText:"reached 139 points"}).waitFor();
    assert.equal(await panel.locator(".wk-player").count(),11);
    assert.equal(await panel.locator('[data-route="wc"]').count(),0);
    assert.match(await panel.innerText(),/Vice-captain/);
    await panel.locator('input[name="goal"]').fill("75");
    await panel.getByRole("button",{name:"Set target"}).click();
    await panel.locator(".wk-hits").filter({hasText:"reached 75 points"}).waitFor();
    await panel.getByRole("button",{name:"Reset"}).click();
    assert.equal(await panel.locator('input[name="goal"]').inputValue(),"139");
    sample.fixturesVerified=false;
    await panel.getByRole("button",{name:"Refresh",exact:true}).click();
    await panel.getByText(/Fixture changes/).waitFor();
    assert.equal(await panel.locator(".wk-player").count(),0);
    sample.fixturesVerified=true;
    await page.getByTestId("tab-command").click();
    await enter("draft").click();
    await panel.locator(".wk-main").waitFor();
    assert.equal(await panel.locator(".wk-player").count(),11);
    assert.doesNotMatch(await panel.innerText(),/Vice-captain|Wildcard|free transfers/);
    assert.equal(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
    assert.ok(reads>=3);
    assert.deepEqual(errors,[]);
    console.log("PASS",engineName,"weekly net points, record target, changed fixtures and separate Draft XI");
  } finally {await page.close();}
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
    await verifyOpponentPlanner(browser, engineName, root, gw, due);
    await verifyWeeklyPoints(browser, engineName, root, gw, due);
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
