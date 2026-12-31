"use strict";
// Keep the plan, prices, league positions and original snapshot clock intact
// between a deadline and the official closure of the saved gameweek.
// Overnight work on pull request 29 (commit 8b3373d) is the source of this path.
// New players the game adds in that window are appended from the same public
// feeds; existing prices stay as saved.
const { inPlay } = require("../qa/in_play.cjs");

const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

function shapeElement(e) {
  return {
    id: e.id, code: e.code, web_name: e.web_name, team: e.team, element_type: e.element_type,
    now_cost: e.now_cost, cost_change_event: e.cost_change_event, cost_change_start: e.cost_change_start,
    selected_by_percent: num(e.selected_by_percent), status: e.status, news: e.news || "",
    chance: e.chance_of_playing_next_round === null || e.chance_of_playing_next_round === undefined ? null : Number(e.chance_of_playing_next_round),
    total_points: e.total_points, minutes: e.minutes, starts: e.starts,
    xg: num(e.expected_goals), xa: num(e.expected_assists), xgc: num(e.expected_goals_conceded),
    dc: e.defensive_contribution, bps: e.bps, ict: num(e.ict_index), form: num(e.form),
    goals: e.goals_scored, assists: e.assists, cs: e.clean_sheets, gc: e.goals_conceded,
    bonus: e.bonus, yc: e.yellow_cards, rc: e.red_cards, og: e.own_goals,
    pen_miss: e.penalties_missed, pen_save: e.penalties_saved, saves: e.saves,
    transfers_in_event: e.transfers_in_event, transfers_out_event: e.transfers_out_event,
  };
}

function shapeDraftElement(e, teamIdByCode, draftTeamCode) {
  return {
    id: e.id, code: e.code, web_name: e.web_name,
    team: teamIdByCode.get(draftTeamCode.get(e.team)) ?? e.team,
    element_type: e.element_type, status: e.status,
    chance: e.chance_of_playing_next_round === null || e.chance_of_playing_next_round === undefined ? null : Number(e.chance_of_playing_next_round),
    news: e.news || "", starts: e.starts, minutes: e.minutes, total_points: e.total_points,
  };
}

function refreshPlayers(saved, boot, now, extra) {
  extra = extra || {};
  const gw = saved.next_event;
  if (!inPlay(boot, gw, now) || saved.current_event !== gw - 1 ||
      !(now > Date.parse(saved.players_checked_at || saved.fetched_at))) {
    throw new Error("Not a newer check for the saved week in play");
  }
  for (const id of [gw, gw + 1]) {
    const before = saved.events.find(e => e.id === id);
    const after = boot.events.find(e => e.id === id);
    if (!before || !after || before.finished !== false || before.deadline_time !== after.deadline_time)
      throw new Error("Saved and official deadlines differ");
  }
  const rows = new Map(boot.elements.map(p => [p.id, p]));
  if (rows.size !== boot.elements.length || !saved.elements.length)
    throw new Error("Duplicate or missing player data");
  const elements = saved.elements.map(old => {
    const p = rows.get(old.id);
    if (!p || ["code", "team", "web_name", "element_type"].some(k => p[k] !== old[k]))
      throw new Error("Player identity changed. Run the full refresh after the week closes.");
    const chance = p.chance_of_playing_next_round, news = p.news;
    const share = p.selected_by_percent;
    if (typeof share !== "string" || !/^\d+(\.\d+)?$/.test(share) || Number(share) > 100 ||
        !["a", "d", "i", "s", "u", "n"].includes(p.status) ||
        ![null, 0, 25, 50, 75, 100].includes(chance) ||
        typeof news !== "string" || news.length > 500 || /[<>]|ep_/.test(news))
      throw new Error("Invalid public player fields");
    return { ...old, selected_by_percent: Number(share), status: p.status, news, chance };
  });
  const savedIds = new Set(saved.elements.map((e) => e.id));
  const added = boot.elements.filter((p) => !savedIds.has(p.id)).map(shapeElement);
  added.forEach((p) => {
    if (!Number.isInteger(p.id) || !Number.isInteger(p.code) || typeof p.web_name !== "string" ||
        !Number.isInteger(p.now_cost) || p.now_cost <= 30 || p.now_cost >= 200)
      throw new Error("Invalid public player fields");
  });
  const next = { ...saved, players_checked_at: new Date(now).toISOString(), elements: elements.concat(added) };

  if (extra.draftBoot) {
    const draft = saved.draft || {};
    const draftRows = Array.isArray(extra.draftBoot.elements) ? extra.draftBoot.elements : [];
    const teamIdByCode = new Map((boot.teams || []).map((t) => [t.code, t.id]));
    const draftTeamCode = new Map(((extra.draftBoot.teams) || []).map((t) => [t.id, t.code]));
    const have = new Set((draft.elements || []).map((e) => e.code));
    const classicCodes = new Set(next.elements.map((e) => e.code));
    const draftAdded = draftRows.filter((e) => !have.has(e.code)).map((e) => shapeDraftElement(e, teamIdByCode, draftTeamCode));
    draftAdded.forEach((e) => {
      if (!classicCodes.has(e.code)) throw new Error("New draft player has no classic code");
    });
    next.draft = { ...draft, elements: (draft.elements || []).concat(draftAdded) };
    if (extra.status && Array.isArray(extra.status.element_status) && Array.isArray(next.draft.ownership)) {
      const byDraftId = new Map(draftRows.map((e) => [e.id, e.code]));
      const haveOwn = new Set(next.draft.ownership.map((r) => r.code));
      const leagueEntryOfEntry = new Map((next.draft.entries || []).map((e) => [e.entryId, e.leagueEntryId]));
      const knownLeagueEntry = new Set((next.draft.entries || []).map((e) => e.leagueEntryId));
      const ownership = next.draft.ownership.slice();
      const freeAgents = (next.draft.freeAgents || []).slice();
      extra.status.element_status.forEach((row) => {
        const code = byDraftId.get(row && row.element);
        if (!code || haveOwn.has(code) || !draftAdded.some((e) => e.code === code)) return;
        const raw = row.owner === null || row.owner === undefined ? null : Number(row.owner);
        let owner = null;
        if (raw !== null) {
          owner = leagueEntryOfEntry.has(raw) ? leagueEntryOfEntry.get(raw) : (knownLeagueEntry.has(raw) ? raw : null);
        }
        ownership.push({ code, owner, status: String(row.status || ""), owned: raw !== null });
        if (raw === null && row.status === "a") freeAgents.push(code);
      });
      ownership.sort((a, b) => a.code - b.code);
      freeAgents.sort((a, b) => a - b);
      next.draft = {
        ...next.draft,
        ownership,
        freeAgents,
        counts: {
          ...(next.draft.counts || {}),
          owned: ownership.filter((r) => r.owned).length,
          unowned: ownership.filter((r) => !r.owned).length,
          freeAgents: freeAgents.length,
        },
      };
    }
  }
  return next;
}

if (require.main === module) {
  const fs = require("node:fs");
  async function get(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error", cache: "no-store" });
    if (!response.ok) throw new Error("Official player feed unavailable");
    return response.json();
  }
  async function run() {
    const path = require.resolve("./live.json");
    const saved = require(path);
    const boot = await get("https://fantasy.premierleague.com/api/bootstrap-static/");
    const extra = { draftBoot: await get("https://draft.premierleague.com/api/bootstrap-static") };
    if (saved.draft && saved.draft.league_id) {
      extra.status = await get("https://draft.premierleague.com/api/league/" + saved.draft.league_id + "/element-status");
    }
    const checked = refreshPlayers(saved, boot, Date.now(), extra);
    const stage = path + "." + process.pid + ".tmp";
    try {
      fs.writeFileSync(stage, JSON.stringify(checked), { flag: "wx", mode: 0o600 });
      fs.renameSync(stage, path);
    } finally { fs.rmSync(stage, { force: true }); }
    console.log("Checked", checked.elements.length, "saved players at", checked.players_checked_at);
  }
  run().catch(err => { console.error(err.message); process.exitCode = 1; });
}
module.exports = refreshPlayers;
