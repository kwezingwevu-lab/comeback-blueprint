"use strict";

// Optional private preview only. No polling server, no persisted response,
// no request parameters and no caller-selected entries or destinations.
const DRAFT_TTL = 12 * 3600000;
const {createHash} = require("node:crypto");
function project(note) {
  const schema = {
    classic: "gw deadline nextDeadline checked bank gross cost total transfers ins outs",
    draft: "gw deadline nextDeadline checked mine theirs ins outs",
    budget: "gw checked bank sales purchases count fifteen"
  };
  const data = {};
  for (const [name, fields] of Object.entries(schema)) {
    if (name === "draft" && note.draft === null) {
      data.draft = null;
      continue;
    }
    const row = {};
    for (const key of fields.split(" ")) {
      const value = note[name][key];
      if (key === "ins" || key === "outs" || key === "fifteen") {
        if (!Array.isArray(value) || value.length > 15 || !value.every(id => Number.isSafeInteger(id) && id > 0)) return null;
        row[key] = value.slice();
      } else if (key === "checked" || key === "deadline" || key === "nextDeadline") {
        if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) ||
            !Number.isFinite(Date.parse(value))) return null;
        row[key] = value;
      } else {
        if (!Number.isSafeInteger(value)) return null;
        row[key] = value;
      }
    }
    data[name] = row;
  }
  return data;
}

function createPrivateCheck({generate, render, week, next, now = Date.now}) {
  const start = Date.parse(week.dl), end = Date.parse(next.dl);
  if (!Number.isInteger(week.id) || next.id !== week.id + 1 || !(start < end)) throw new Error("Invalid gameweek");
  let pending, cache, until = 0;
  const active = () => now() >= start && now() < end;
  async function refresh() {
    try {
      const sample = await generate();
      const note = project(sample.note);
      const {classic, draft, budget} = note;
      const t = now();
      const matchesWeek = row => row.gw === week.id && row.deadline === week.dl &&
        row.nextDeadline === next.dl && Date.parse(row.checked) >= start && Date.parse(row.checked) <= t + 60000;
      if (!active() || !matchesWeek(classic) || (draft !== null && !matchesWeek(draft)) ||
          budget.gw !== next.id || budget.bank !== classic.bank || Date.parse(budget.checked) < start ||
          Date.parse(budget.checked) > t + 60000) throw new Error("Mismatched weeks");
      const oldest = Math.min(Date.parse(classic.checked), Date.parse(budget.checked));
      if (t - oldest >= 900000) throw new Error("Stale score or prices");
      if (draft && t - Date.parse(draft.checked) >= DRAFT_TTL) note.draft = null;
      const html = render({note, worksheet:sample.worksheet});
      if (typeof html !== "string" || !html.length) throw new Error("Worksheet unavailable");
      const tag = '"' + createHash("sha256").update(html).digest("hex") + '"';
      cache = {note, html, tag};
      // Never keep serving the last Draft score past its cut-off, even
      // if the shared five-minute cache still has fresh Classic data.
      const draftExpiry = note.draft ? Date.parse(note.draft.checked) + DRAFT_TTL : Infinity;
      until = Math.min(end, oldest + 900000, t + 300000, draftExpiry);
    } catch {
      // Do not convert a failed live read into an apparently current result.
      // The page still has its explicitly dated, independently validated note.
      cache = null;
      until = now() + 60000;
    }
    return cache;
  }
  async function get() {
    if (!active()) return null;
    if (now() < until) return cache;
    if (!pending) pending = refresh().finally(() => { pending = null; });
    return pending;
  }
  // The owner feed has no CORS response and requires the same-origin app's
  // request header. A navigation to the raw URL never returns personal data.
  async function current(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const finish = (status, data) => {
      if (res.destroyed || res.writableEnded) return;
      res.writeHead(status);
      res.end(req.method === "HEAD" || !data ? undefined : JSON.stringify(data));
    };
    if (req.url !== "/fpl/current.json") return finish(404);
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      return finish(405);
    }
    const site = req.headers["sec-fetch-site"];
    if ((site && site !== "same-origin") || req.headers["x-fpl-preview"] !== "squads") return finish(403);
    if (req.method === "HEAD") return finish(200);
    const value = await get();
    return value && active() ? finish(200, value.note) : finish(204);
  }
  async function worksheet(req, res, fallback) {
    if (req.url !== "/fpl/budget/") return res.writeHead(404).end();
    const value = await get();
    if (res.destroyed || res.writableEnded) return;
    if (!value || !active()) return fallback();
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "private, no-cache");
    res.setHeader("ETag", value.tag);
    if (req.headers["if-none-match"] === value.tag) return res.writeHead(304).end();
    res.setHeader("Content-Length", Buffer.byteLength(value.html));
    res.end(req.method === "HEAD" ? undefined : value.html);
  }
  return {current, worksheet};
}
function forSavedPlan() {
  const {generate} = require("./locked-check.cjs");
  const {renderWorksheet} = require("./worksheet.cjs");
  const mc = require("../data/mc_data.json");
  const plan = require("../data/next_plan.json");
  const find = id => mc.gw.events.find(e => e.id === id);
  return createPrivateCheck({generate, render: sample => renderWorksheet(sample, mc, plan),
    week:find(mc.gw.next), next:find(mc.gw.next + 1)});
}
module.exports = {createPrivateCheck, forSavedPlan};
