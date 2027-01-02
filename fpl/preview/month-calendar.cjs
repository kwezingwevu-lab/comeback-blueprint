// A weekly match check alone cannot validate future substitutions or chips.
// Gate the month separately, so a postponed later game never disables the XI.
function monthCalendar(form, boot, weeks, live, fixtures, classic, matchesModel) {
  try {
    if(!form || !classic?.wildcard || classic.wildcardEnd!==form.gw ||
        !Number.isInteger(classic.free) || classic.free<1 || classic.free>5) return false;
    const phase=boot.phases.filter(p=>p.name==="January" && p.start_event===form.gw && p.stop_event===form.through);
    if(phase.length!==1 || form.through-form.gw!==4 || !Array.isArray(fixtures)) return false;
    const feb=boot.phases.find(p=>p.name==="February" && p.start_event===form.through+1);
    // Do not present the chip lock if the official February boundary
    // has moved relative to the season shown by the client.
    const lastFeb=live.events.filter(e=>e.deadline_time?.slice(5,7)==="02").at(-1);
    if (!feb || !lastFeb || feb.stop_event!==lastFeb.id || !boot.chips.some(c=>c.name==="wildcard" && c.start_event<=form.gw &&
      c.stop_event===form.gw && c.number===1)) return false;
    const settings=boot.game_settings;
    if (settings.squad_team_limit!==3 || settings.squad_squadsize!==15 ||
        settings.squad_squadplay!==11 || settings.max_extra_free_transfers!==4) return false;
    for(let g=form.gw;g<=form.through;g++) {
      const due=weeks.get(g).deadline_time;
      if (live.events.find(e=>e.id===g)?.deadline_time!==due ||
          !matchesModel(fixtures.filter(f=>f.event===g),live,g,Date.parse(due))) return false;
    }
    return true;
  } catch { return false; }
}
module.exports={monthCalendar};
