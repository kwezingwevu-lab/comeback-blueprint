"use strict";
// Keep the plan, prices, league positions and original snapshot clock intact
// between a deadline and the official closure of the saved gameweek.
const { inPlay } = require("../qa/in_play.cjs");

function refreshPlayers(saved, boot, now) {
  const gw = saved.next_event;
  if (!inPlay(boot, gw, now) || saved.current_event !== gw - 1 ||
      !(now > Date.parse(saved.players_checked_at || saved.fetched_at))) {
    throw new Error("Not a newer check for the saved week in play");
  }
  for (const id of [gw, gw + 1]) {
    const before = saved.events.find(e => e.id === id);
    const after = boot.events.find(e => e.id === id);
    if (!before || before.finished !== false || before.deadline_time !== after.deadline_time)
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
  return { ...saved, players_checked_at: new Date(now).toISOString(), elements };
}

if (require.main === module) {
  const fs = require("node:fs");
  async function run() {
    const path = require.resolve("./live.json");
    const saved = require(path);
    const response = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/",
      { signal: AbortSignal.timeout(20000), redirect: "error", cache: "no-store" });
    if (!response.ok) throw new Error("Official player feed unavailable");
    const checked = refreshPlayers(saved, await response.json(), Date.now());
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
