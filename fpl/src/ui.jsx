import React from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Play, Pause, Crosshair, ClipboardList, Shield, Users, Layers, Zap, FlaskConical, RefreshCw, Ellipsis, ChevronRight, TriangleAlert, Check, Download, Upload, BookOpen, ListChecks, Percent, History } from "lucide-react";

/* ------------------------------------------------------------------ constants
   APP_VERSION is stamped by build.cjs above this line; never defined here.
   Colour lives in 21 custom properties on .mc-root and nowhere else: every rule
   below this comment addresses colour through var(--token). */

const TABS = [
  { id: "command", label: "Now", aria: "Command", Icon: Crosshair },
  { id: "plan", label: "Plan", Icon: ClipboardList },
  { id: "squad", label: "Squad", Icon: Shield },
  { id: "rivals", label: "Rivals", Icon: Users },
  { id: "draft", label: "Draft", Icon: Layers },
  { id: "chips", label: "Chips", Icon: Zap },
  { id: "odds", label: "Odds", Icon: Percent },
  { id: "review", label: "Review", Icon: History },
  { id: "lab", label: "Lab", Icon: FlaskConical }
];

const TOKENS = ["--bg", "--bg2", "--bg3", "--line", "--text", "--dim", "--mute", "--grn", "--grn2", "--pnk", "--pnk2", "--amb", "--cyn", "--blu", "--pur", "--wht", "--shadow", "--focus", "--ok", "--warn", "--err"];

const PRIMARY = { command: "cmd-stand", plan: "plan-solved", squad: "sq-fifteen", rivals: "rv-december", draft: "df-assault", chips: "ch-now", odds: "od-next", review: "rw-classic", lab: "lab-data" };

const STYLE = `
:root{--sat:env(safe-area-inset-top,0px);--sar:env(safe-area-inset-right,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px)}
.mc-root{
  --bg:#0b0e13; --bg2:#131822; --bg3:#1b2130; --line:#28303e; --text:#e9eef6; --dim:#a2adbe;
  --mute:#8692a6; --grn:#42dda0; --grn2:#1d7a59; --pnk:#ff5f8d; --pnk2:#7c2542; --amb:#ffb84d;
  --cyn:#4fd1e0; --blu:#5d8cf0; --pur:#a98bfb; --wht:#ffffff; --shadow:#00000099; --focus:#7aa2ff;
  --ok:#42dda0; --warn:#ffb84d; --err:#ff5f8d;
  background:var(--bg); color:var(--text); min-height:100vh; min-height:100svh; padding:0 0 calc(44px + var(--sab));
  -webkit-tap-highlight-color:transparent;
  font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  -webkit-font-smoothing:antialiased; -webkit-text-size-adjust:100%;
}
.mc-root::before{content:"";position:fixed;left:0;right:0;top:0;height:var(--sat);background:var(--bg2);z-index:5}
.mc-root *{box-sizing:border-box; font-size:inherit}
.mc-root button,.mc-root select,.mc-root input,.mc-root textarea{font-family:inherit;color:inherit}
.wrap{max-width:720px;margin:0 auto;padding:0 max(12px,var(--sar)) 0 max(12px,var(--sal))}

/* The 29 Dec 2026 look (first glance): the header is one bar, the title on its first line beside the two round buttons and the status on its second as chips. */
.hdr{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:10px 8px;padding:calc(14px + var(--sat)) max(12px,var(--sar)) 12px max(12px,var(--sal));background:var(--bg2)}
.hdr-l{flex:1 1 auto;min-width:0}
.hdr h1{margin:0;font-size:20px;font-weight:800;line-height:1.2;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.status{flex:1 0 100%;min-width:0;display:flex;flex-wrap:wrap;gap:6px;font-size:12px;line-height:1.3;color:var(--dim)}
.status>span{display:inline-flex;align-items:center;max-width:100%;min-height:26px;padding:3px 10px;border-radius:13px;background:var(--bg3)}
.status b{display:inline-flex;align-items:center;min-height:26px;margin:-3px -10px;padding:3px 10px;border-radius:13px;background:var(--grn2);color:var(--wht);font-weight:700}
.hdr-r{display:flex;gap:12px;flex:none}
.gwbar{position:relative;height:3px;background:var(--bg3);overflow:hidden}
.gwbar i{display:block;height:100%;background:var(--grn2)}
.refbar{height:3px;background:var(--bg3);overflow:hidden}
.refbar i{display:block;height:100%;width:40%;background:var(--cyn);animation:sl 1.1s linear infinite}
@keyframes sl{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}

.tabs{display:flex;gap:1px;padding:6px 4px;background:var(--bg2);border-bottom:1px solid var(--line);position:sticky;top:var(--sat);z-index:4;
  overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tabs{padding-left:max(4px,var(--sal));padding-right:max(4px,var(--sar))}
.tabs::-webkit-scrollbar{width:0;height:0}
.tabi{flex:1 1 0;min-width:36px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  background:var(--bg2);border:1px solid var(--bg2);border-radius:12px;color:var(--dim);font-size:11px;cursor:pointer;padding:4px 0}
.tabi svg{width:20px;height:20px}
.tabi[aria-current="true"]{color:var(--text);border-color:var(--grn);background:var(--bg3)}
.tabi[aria-current="true"] svg{color:var(--grn)}
.tabi span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.btn{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg3);color:var(--text);font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.btn-go{background:var(--grn2);border-color:var(--grn);color:var(--wht)}
.btn-sm{min-height:32px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg3);color:var(--text);font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.btn-ic{width:44px;min-height:44px;padding:0;border-radius:22px}
.btn-ic svg{width:19px;height:19px}
.btn:disabled,.btn-sm:disabled{opacity:.5}
.inp{min-height:44px;width:100%;padding:8px 12px;border-radius:12px;border:1px solid var(--mute);background:var(--bg);color:var(--text);font-size:16px}
textarea.inp{min-height:88px;line-height:1.4;resize:vertical}

.card{background:var(--bg2);border:1px solid var(--line);border-radius:20px;margin:12px 0;overflow:hidden}
.section{background:var(--bg2);border:1px solid var(--line);border-radius:16px;margin:10px 0;overflow:hidden;scroll-margin-top:calc(73px + var(--sat))}
.sec-h{min-height:52px;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:12px;background:var(--bg2);border:0;border-bottom:1px solid var(--bg2);color:var(--text);font-size:15px;font-weight:600;text-align:left;cursor:pointer}
.sec-h[aria-expanded="true"]{border-bottom-color:var(--line)}
.wk-launch{display:flex;align-items:center;gap:7px;margin:8px 0 10px;flex-wrap:wrap}
.wk-launch b{flex:1;min-width:84px;font-size:13px;color:var(--text);line-height:1.25}
.wk-launch .btn-sm{font-size:13px;color:var(--cyn);min-height:44px;padding:6px 12px}
.weekly .wk-routes,.weekly .wk-band{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));margin:12px 0 7px;gap:6px}
.weekly .wk-routes button{display:flex;flex-direction:column;align-items:center;padding:8px 2px;line-height:1.3;font-size:13px}
.weekly .wk-routes b{display:block;font-size:20px;letter-spacing:-.4px;font-variant-numeric:tabular-nums}
.weekly small{display:block;font-size:11px}
.weekly .wk-main{margin-top:12px}
.weekly .wk-main .scout-head{flex-wrap:wrap;gap:3px 12px}
.weekly .wk-score{margin-top:5px;font-size:13px}
.weekly .wk-score strong{font-size:32px;line-height:1.2;font-variant-numeric:tabular-nums;letter-spacing:-1px}
.weekly .wk-band{grid-template-columns:repeat(4,1fr);text-align:center;background:var(--bg3);border-radius:8px;padding:9px 3px;color:var(--dim);font-size:12px}
.weekly .wk-band b{display:block;font-size:18px;color:var(--text);font-variant-numeric:tabular-nums}
.weekly .wk-band div:last-child b{color:var(--cyn)}
.weekly .wk-trade,.weekly .wk-hits{color:var(--grn);margin-top:7px;font-size:13px}
.weekly .wk-player{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:3px 0}
.weekly .wk-player b{font-variant-numeric:tabular-nums}
.weekly .wk-target{margin:10px 0;padding:13px;border:1px solid var(--line);border-radius:10px;background:var(--bg3)}
.weekly .wk-target form{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:9px}
.weekly .wk-target input{flex:1;min-width:65px;max-width:116px;background:var(--bg)}
.weekly .wk-target button{padding:6px 9px;font-size:13px;background:var(--bg)}
.jan{margin:12px 0;font-variant-numeric:tabular-nums}
.jan-hero{padding:14px;border-radius:12px;background:linear-gradient(110deg,var(--bg3),var(--bg));border:1px solid var(--line);border-left:3px solid var(--grn)}
.jan-total{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 9px;color:var(--dim);font-size:13px}
.jan-total strong{font-size:42px;line-height:1.23;letter-spacing:-1.8px;color:var(--grn)}
.jan-meta,.jan-tip,.jan-summary{font-size:13px;margin-top:8px;color:var(--dim)}
.jan-tip{border-left:2px solid var(--amb);padding:6px 10px;background:var(--bg3)}
.jan-options,.jan-weeks{display:flex;gap:4px;margin:10px 0}
.jan .jan-options button,.jan .jan-weeks button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px 1px;font-size:12px}
.jan .jan-options b{font-size:17px}
.jan .jan-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(105px,45%),1fr))}
.jan-options button small{font-size:11px;color:inherit}
.jan-weeks b{font-size:15px}
.jan .scout-report h3{margin-top:10px;font-size:19px}
.jan .jan-summary{color:var(--grn)}
.jan .jan-calendar button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:6px;text-align:left;font-size:13px;margin-bottom:4px}
.jan-calendar button span+span{text-align:right}
.jan .scout-report dl>div{grid-template-columns:minmax(88px,20%) 1fr}
@media(max-width:540px){.jan .scout-report dl>div{grid-template-columns:1fr}.jan .jan-options button{font-size:11px}.jan .jan-weeks b{font-size:13px}}
.weekly details{color:var(--dim);font-size:13px}
.wk-launch{padding:12px;background:linear-gradient(112deg,var(--bg3),var(--bg2));border:1px solid var(--line);border-left:3px solid var(--grn);border-radius:12px}
.wk-launch b{font-size:16px;min-width:142px}
.wk-launch small{font-size:11px;color:var(--grn);display:block;margin-bottom:4px;letter-spacing:1px;text-transform:uppercase}
.weekly .wk-decision{border-left:3px solid var(--grn);padding:10px 12px;margin-top:12px;border-radius:4px 12px 12px 4px;background:var(--bg3)}
.weekly .wk-decision strong{color:var(--grn)}
.weekly .wk-claims{list-style:none;counter-reset:claim;margin:8px 0;padding:0}
.weekly .wk-claims li{display:grid;grid-template-columns:22px 1fr auto;gap:2px 6px;border-top:1px solid var(--line);padding:10px 0;font-size:13px}
.weekly .wk-claims li:before{counter-increment:claim;content:counter(claim);border-radius:6px;background:var(--grn);color:var(--bg);font-weight:800;text-align:center;height:20px}
.weekly .wk-claims small{grid-column:2/-1;color:var(--dim);font-size:12px}
.weekly .wk-series{display:flex;align-items:flex-end;gap:4px;padding-top:10px}
.weekly .wk-series div{flex:1;min-width:0;text-align:center;background:var(--bg3);border-radius:6px;padding:5px 0;font-variant-numeric:tabular-nums}
.weekly .wk-series div:first-child{color:var(--grn);box-shadow:inset 0 -2px var(--grn)}
.weekly .wk-series small{line-height:1.3}
.weekly .wk-series b{display:block;font-size:15px}
.weekly .wk-arms{width:100%;font-size:12px;border-collapse:collapse;text-align:right;font-variant-numeric:tabular-nums}
.weekly .wk-arms td,.weekly .wk-arms th{padding:7px 2px;border-bottom:1px solid var(--line)}
.weekly .wk-arms tr>:first-child{text-align:left}
.weekly .wk-arms tbody tr:first-child{color:var(--grn)}
.weekly .wk-player small,.weekly .wk-pair small{color:var(--dim);font-size:12px}
.weekly .wk-pair{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 6px;margin-bottom:7px}
.weekly .wk-pair b{color:var(--grn)}
.weekly .wk-pair small{font-variant-numeric:tabular-nums}
@media(max-width:470px){.weekly .wk-routes{grid-template-columns:repeat(2,minmax(0,1fr))}.weekly .wk-routes button:only-child{grid-column:1/-1}.wk-launch b{flex-basis:100%}.wk-launch .btn-sm{flex:1}}
.scout{font-size:14px;line-height:1.45;overflow-wrap:anywhere;background:var(--bg2)}
.scout-head,.scout-step,.scout-modes{display:flex;justify-content:space-between;gap:6px;align-items:center}
.scout h2,.scout h3{margin:2px 0 0;font-size:21px;font-weight:750;letter-spacing:-.4px;line-height:1.22}
.scout .scout-kicker{color:var(--cyn);font-size:11px;font-weight:750;letter-spacing:1.3px;text-transform:uppercase}
.scout .scout-modes{padding:3px;margin:12px 0 0;background:var(--bg);border-radius:10px;gap:0}
.scout button,.scout select,.scout input{min-height:44px;min-width:0;background:var(--bg3);border:1px solid var(--line);border-radius:8px;padding:7px 9px;font-size:14px}
.scout button,.scout summary,.scout select{cursor:pointer}
.scout .scout-modes button{font-size:13px;padding:4px 1px;background:transparent;border:0;color:var(--dim);flex:1 1 auto;font-weight:650}
.scout button[aria-pressed=true]{background:var(--cyn);color:var(--bg)}
.scout button:disabled{opacity:.52;cursor:default}
.scout .scout-source{margin:9px 0 0;font-size:12px;color:var(--dim);font-variant-numeric:tabular-nums}
.scout select,.scout input{display:block;width:100%;font-size:16px;color:var(--text);box-sizing:border-box}
.scout-label{display:block;margin:11px 0 5px;color:var(--dim);font-size:12px;font-weight:550}
.scout .scout-label select,.scout .scout-label input{margin-top:4px;color:var(--text)}
.scout .scout-step{margin:8px 0 12px}
.scout .scout-step button{font-size:24px;line-height:1;flex:0 0 44px}
.scout-report{padding:14px;background:var(--bg);border-radius:10px;border:1px solid var(--line)}
.scout-summary{margin-top:4px;font-size:14px;font-weight:550;color:var(--grn)}
.scout-report ol{margin:12px 0 0;padding:9px 12px 9px 28px;background:var(--bg2);border-left:2px solid var(--grn);border-radius:2px 8px 8px 2px}
.scout-report li+li{margin-top:5px}
.scout-report li::marker{color:var(--grn);font-weight:700}
.scout-report dl,.scout-report dd{margin:0}
.scout-report dl{margin-top:10px;font-size:13px}
.scout-report dl>div{display:grid;grid-template-columns:minmax(108px,26%) 1fr;gap:9px;padding:8px 0;border-top:1px solid var(--line)}
.scout-report dt{color:var(--dim)}
.scout details{margin-top:12px}
.scout summary{color:var(--cyn);padding:10px 0}
@media (max-width:520px){.scout-report dl>div{grid-template-columns:1fr;gap:2px}.scout-report dt{font-size:12px}}
.sec-h .cv{flex:none;color:var(--dim);transition:transform .15s ease}
.sec-h[aria-expanded="true"] .cv{transform:rotate(90deg)}
.sec-h svg{width:18px;height:18px}
.sec-b{padding:12px 12px 16px}
.sec-b>*+*{margin-top:10px}

.reveal{width:100%;min-height:44px;display:flex;align-items:center;gap:6px;padding:6px 0;background:none;border:0;color:var(--dim);font-size:12px;text-align:left;cursor:pointer}
.reveal .tri{color:var(--grn);font-size:12px;transition:transform .15s ease}
.reveal[aria-expanded="true"] .tri{transform:rotate(90deg)}
.reveal-b{padding:2px 0 6px;font-size:12px;color:var(--dim);line-height:1.5}
.reveal-b>*+*{margin-top:6px}

.upcoming{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.upcoming .btn{flex:1 1 108px;color:var(--grn);background:var(--bg2)}
.match-head,.match-date{display:flex;align-items:center;justify-content:space-between;gap:8px}
.match-head .btn-sm{color:var(--cyn);flex:none;min-height:44px}
.match-track{display:flex;gap:3px;height:6px;margin:9px 0 14px}
.match-track i{flex:1;background:var(--bg);border-radius:3px}
.match-track .playing{background:var(--cyn)}
.match-track .done{background:var(--grn2)}
.match-date{flex-wrap:wrap;gap:0 8px;font-size:13px;margin:4px 0}
.match-date time{font-variant-numeric:tabular-nums;color:var(--cyn)}
.match-result{color:var(--grn);margin-bottom:9px}
.locked-read{display:flex;flex-wrap:wrap;background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:10px 0;margin:10px 0;gap:8px 0}
.locked-read>div{flex:1 1 118px;padding:0 10px;color:var(--dim);font-size:12px;font-variant-numeric:tabular-nums}
.locked-read>div+div{border-left:1px solid var(--line)}
.locked-read b{display:block;color:var(--text);font-size:20px;line-height:1.25;margin:2px 0}
.locked-read time{display:block;font-size:11px;margin-top:4px}
.note.squad-check{font-size:13px;margin-bottom:10px}
.squad-check b{color:var(--text)}
.squad-check>div+div{margin-top:5px}
.squad-check .price-summary{border-top:1px solid var(--line);padding-top:9px}
.squad-check .budget-check{color:var(--wht);display:block;width:100%;margin-top:8px;font-size:13px;min-height:44px}
.squad-check .forward-check{color:var(--text);background:var(--bg2);border:1px solid var(--line)}
.squad-status{margin:4px 0 10px}
.points-estimate{margin:10px 0;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg3);font-size:12px;line-height:1.5;color:var(--dim)}
.points-estimate .estimate-label{color:var(--warn);font-size:13px;font-weight:700}
.points-estimate .estimate-total{display:flex;align-items:baseline;gap:2px 14px;flex-wrap:wrap;margin:4px 0}
.points-estimate strong{font-size:26px;line-height:1.2;letter-spacing:-.03em;color:var(--text);font-variant-numeric:tabular-nums}
.points-estimate time{display:block;margin-top:4px;font-variant-numeric:tabular-nums}
.match-panel+.squad-check,.squad-check+.note{margin-top:10px}
.match-panel .panel-k{color:var(--dim)}
.match-panel .match-head b{font-size:15px;font-variant-numeric:tabular-nums}
.match-panel .match-track{margin:10px 0;height:5px;gap:4px}
.match-kick{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;font-size:13px;margin:4px 0;color:var(--dim)}
.match-kick time{color:var(--text);font-weight:600;font-variant-numeric:tabular-nums}
.fixture-board{border:1px solid var(--line);background:var(--bg2);margin:9px 0 14px;border-radius:10px}
.fixture-board summary{list-style:none;min-height:46px;padding:8px 12px;display:flex;align-items:center;gap:4px 10px;cursor:pointer;flex-wrap:wrap;font-size:13px;font-weight:600;color:var(--cyn)}
.fixture-board summary::-webkit-details-marker{display:none}
.fixture-board summary:focus-visible{outline:2px solid var(--focus);border-radius:8px}
.fixture-board summary::after{content:"";height:7px;width:7px;border-bottom:2px solid;border-right:2px solid;transform:rotate(45deg);margin:-4px 2px 0 auto}
.fixture-board[open] summary::after{transform:rotate(225deg);margin-top:3px}
.fixture-board .fixture-note{color:var(--dim);font-size:12px;font-weight:400}
.fixture-board .fixture-day{padding:6px 10px;color:var(--dim);background:var(--bg);font-size:11px;font-weight:600;letter-spacing:.04em}
.fixture-row{min-height:40px;padding:6px 8px;display:grid;grid-template-columns:minmax(3ch,1fr) 5.2em minmax(3ch,1fr) minmax(6em,1.6fr);gap:5px;align-items:center;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.fixture-row+.fixture-row{border-top:1px solid var(--line)}
.fixture-row>span:first-child{text-align:right}
.fixture-row b{background:var(--bg3);border-radius:5px;text-align:center;padding:4px 0}
.fixture-row .fixture-state{text-align:right;color:var(--dim);font-size:12px;font-weight:400}
.fixture-row[data-state="live"] b,.fixture-row[data-state="live"] .fixture-state{color:var(--grn)}
.fixture-row[data-state="live"] .fixture-state{font-weight:700}
.fixture-row[data-state="scheduled"] b{color:var(--cyn);background:none}
.match-panel .match-deadlines{padding:0;margin:4px 0 8px;list-style:none}
.match-panel .match-date{padding:4px 0;margin:0}
.match-panel .match-date+.match-date{border-top:1px solid var(--line)}
.match-date .match-urgent{font-weight:600;color:var(--amb);font-size:12px}
.match-panel .match-date[data-closed="true"],.match-panel .match-date[data-closed="true"] time{color:var(--dim)}
@media (max-width:359px){
  .fixture-row{font-size:12px;gap:4px;padding:6px;grid-template-columns:minmax(3ch,1fr) 4em minmax(3ch,1fr) 5.8em}
  .fixture-row .fixture-state{font-size:11px}
  .fixture-board summary{column-gap:7px;padding:8px}
}
.landing{padding:16px 14px 14px}
.lead{font-size:21px;font-weight:800;line-height:1.22;letter-spacing:-.4px}
.lead .hi{color:var(--grn)}
.lead .no{color:var(--pnk)}
.panel{margin-top:10px;padding:11px 12px;background:var(--bg3);border:1px solid var(--bg3);border-radius:14px}
.panel-k{font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px}
.landing .panel-k{color:var(--blu)}
.landing [data-testid="ld-draft"] .panel-k,.landing [data-testid="ld-draft-app"] .panel-k{color:var(--pur)}
.xf{display:grid;grid-template-columns:1fr 1fr;column-gap:12px;row-gap:2px}.xf-h{font-size:11px;text-transform:uppercase;letter-spacing:.08em}.xf-h.out{color:var(--pnk)}.xf-h.go{color:var(--grn)}
.panel-v{font-size:13px;line-height:1.45}
.panel-v b{font-weight:600}
.names{font-size:13px;line-height:1.5}
.names i{font-style:normal;color:var(--dim)}
.block{margin-top:10px;padding:10px;border:1px solid var(--pnk);background:var(--pnk2);border-radius:10px;font-size:13px}

.note::first-letter{text-transform:uppercase}
.note{font-size:11px;line-height:1.5;color:var(--dim);padding:8px 10px;background:var(--bg3);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:8px}
.note-w{border-left-color:var(--warn)}
.note-a{border-left-color:var(--pnk)}
/* iOS 27 · the storage and update notes sit above every view (IOS27-04, -05, -07, -10) */
.notes{margin-top:10px}
.notes>*+*{margin-top:8px}
.upd{width:100%;border-color:var(--warn)}
/* iOS 27 · IOS27-08: a section a menu jump scrolls to stops below the pinned tab strip (65px: 6 + 52 + 6 + its 1px edge)
   with 8px to spare, and below the status-bar inset in the Home Screen app. IOS27-11: .vh keeps a node in the accessibility
   tree and off the screen (the one status region). IOS27-14: the file picker is a real input laid over its 44px label
   button, invisible, so the tap lands on the input itself and a screen reader gets a full-size frame; the label's border
   is the edge people see, and its focus ring shows when the input has focus. */
.vh{position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.filebtn{position:relative;overflow:hidden}
.filebtn input{position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.filebtn:focus-within{outline:2px solid var(--focus);outline-offset:2px}
.err{font-size:12px;line-height:1.45;color:var(--text);padding:9px 10px;background:var(--pnk2);border:1px solid var(--pnk);border-radius:9px;word-break:break-word}
.boundary{margin:12px;padding:14px;border:1px solid var(--pnk);background:var(--pnk2);border-radius:12px;font-size:13px}
/* C2: --dim was never sized against --pnk2 (3.74 at 11px). On these three surfaces the
   quiet grey becomes --text (8.19). The token is untouched; its other 12 usages keep it. */
.block .dim,.err .dim,.boundary .dim{color:var(--text)}

.row{min-height:38px;display:grid;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--line);font-size:12px}
.row:last-child{border-bottom:0}
.row-h{min-height:38px;color:var(--mute);font-size:11px;text-transform:uppercase;letter-spacing:.05em}
.row-h>*{min-width:0;overflow-wrap:anywhere}
.row .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.nmw{font-size:13px;overflow-wrap:anywhere;line-height:1.3}.nmw .nms{display:block;font-size:11px;color:var(--dim);margin-top:2px}
.row .rt{text-align:right;font-variant-numeric:tabular-nums}
.kv{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-height:38px;padding:5px 0;border-bottom:1px solid var(--line);font-size:13px}
.kv:last-child{border-bottom:0}
.kv .k{color:var(--dim);font-size:12px;min-width:0;overflow-wrap:anywhere}
.kv .v{text-align:right;font-weight:600;font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere}
.tbl{overflow-x:auto;-webkit-overflow-scrolling:touch}

.dim{color:var(--dim);font-size:11px;line-height:1.5}
.tier{color:var(--mute);font-size:11px;letter-spacing:.04em}
.go{color:var(--grn)}
.out{color:var(--pnk)}
.warnt{color:var(--warn)}
.cynt{color:var(--cyn)}
.put{color:var(--pur)}
.blut{color:var(--blu)}
.tag{display:inline-block;max-width:100%;padding:1px 6px;border-radius:6px;font-size:11px;border:1px solid var(--line);background:var(--bg);color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row>.tag{text-align:center}
.sec-game{margin-left:8px;vertical-align:1px}
.section[data-game="draft"] .sec-game{color:var(--pur)}
.tag-e{border-color:var(--grn2);color:var(--grn)}
.tag-s{border-color:var(--line);color:var(--blu)}
.tag-d{border-color:var(--pnk2);color:var(--pnk)}
.meter{height:6px;border-radius:4px;background:var(--bg);overflow:hidden;border:1px solid var(--mute)}
.meter i{display:block;height:100%;background:var(--cyn)}
.chips-r{display:flex;flex-wrap:wrap;gap:12px}

.menu{position:absolute;right:max(10px,var(--sar));top:calc(100% + 4px);z-index:9;min-width:190px;background:var(--bg3);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px var(--shadow);overflow:hidden}
.menu-i{min-height:44px;width:100%;display:flex;align-items:center;gap:8px;padding:10px 12px;background:none;border:0;border-bottom:1px solid var(--line);color:var(--text);font-size:13px;text-align:left;cursor:pointer}
.menu-i:last-child{border-bottom:0}
.menu-i[aria-current="true"]{color:var(--grn)}
.menu-i svg{width:15px;height:15px;color:var(--dim)}
.mhead{padding:7px 12px;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.08em;background:var(--bg2)}

.mc-root button:active,.mc-root select:active,.mc-root input:active,.mc-root textarea:active,
.btn:active,.btn-sm:active,.tabi:active,.sec-h:active,.menu-i:active,.inp:active,.reveal:active{transform:scale(.97)}
.mc-root button,.mc-root .tabi,.mc-root .sec-h,.mc-root .menu-i,.mc-root .reveal{transition:transform .08s ease,background .12s ease,color .12s ease}
.mc-root :focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.tabi,.btn,.btn-sm,.btn-ic,.sec-h,.menu-i,.reveal{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
@media (prefers-reduced-motion: reduce){
  .mc-root,.mc-root *,.mc-root *::before,.mc-root *::after{transition:none !important;animation:none !important;scroll-behavior:auto !important}
  .mc-root button:active,.mc-root select:active,.mc-root input:active,.mc-root textarea:active,
  .mc-root .btn:active,.mc-root .btn-sm:active,.mc-root .tabi:active,.mc-root .sec-h:active,.mc-root .menu-i:active,.mc-root .inp:active,.mc-root .reveal:active{transform:none}
  .mc-root .btn:not(.btn-go):active,.mc-root .btn-sm:active,.mc-root .tabi:active,.mc-root .sec-h:active,.mc-root .menu-i:active,.mc-root .reveal:active{background:var(--line)}
  .mc-root .btn-go:active{border-color:var(--wht)}
}
/* Increase Contrast: the same token names, raised. --dim and --mute reach 7:1 on --bg3 and --line reaches 3:1 on --bg3
   (so on --bg2 too). qa/visual.cjs reads this block, allows hex only here and in the base token block, and accepts
   only names from the 21-token list. */
@media (prefers-contrast: more){
  .mc-root{--dim:#c6cdd7; --mute:#a7b0be; --line:#5c6f8f}
}
/* Forced colours: the system draws the colours, so a control that has no border must keep an edge of its own. */
@media (forced-colors: active){
  .reveal,.sec-h,.menu-i{outline:1px solid var(--line);outline-offset:-1px}
  .scout .scout-modes button{outline:1px solid ButtonText;outline-offset:-1px}
  .scout .scout-modes button[aria-pressed=true]{outline:3px double Highlight;outline-offset:-3px}
  .scout .scout-modes button:focus-visible{outline:2px solid Highlight;outline-offset:2px}
}
.mini{display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:var(--dim);line-height:1.5;grid-column:1 / -1}
.mini b{color:var(--text);font-weight:600}
.chartwrap{width:100%}
.reveal-w{margin-top:2px}
.sec-b p{margin:0 0 8px}
.sec-b p:last-child{margin-bottom:0}
@media (max-width:380px){ .tabi{min-width:30px;font-size:11px;padding:4px 0} .tabi span{display:none} .wrap{padding-left:max(10px,var(--sal));padding-right:max(10px,var(--sar))} }
/* v110 interface — START */
/* The v110 interface wave appends here, one comment-delimited block per item, below this line and above the END
   marker. Colour only through var(--token); the 11px type floor and the Part G touch floors hold in every rule. */
/* v110 D2 · the solved Classic plan (TabPlan, plan-solved) — START */
.pstrip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.pst{display:flex;flex-direction:column;gap:1px;min-width:0;padding:7px 9px;background:var(--bg3);border:1px solid var(--line);border-radius:9px}
.pst-k,.pst-s{font-size:11px;line-height:1.35;color:var(--dim);overflow-wrap:anywhere}
.pst-v{font-size:17px;line-height:1.25;font-weight:700;color:var(--text);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.pwk{min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:12px}
.npl>*{margin-bottom:8px}.fcs{margin-top:8px}.fck{font-size:13px;font-weight:600;padding:8px 0 0;overflow-wrap:anywhere}
.pwx{font-size:11px;line-height:1.4;color:var(--dim);overflow-wrap:anywhere;padding:0 0 6px 26px}
@media (min-width:600px){ .pstrip{grid-template-columns:repeat(4,minmax(0,1fr))} }
/* v110 D2 · the solved Classic plan — END */
/* v110 D3 · the Draft tab (TabDraft: df-claims, df-solved, df-pool, df-trades) — START */
.dfv>*+*{margin-top:8px}
.dfln{min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:13px}
.dfhow{min-width:0;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}
/* v110 D3 · the Draft tab — END */
/* v110 D1 · Today: the landing card and the Command tab (GwActionCard, TabCommand: cmd-next, cmd-notes) — START */
.todo{width:100%;min-height:44px;display:grid;grid-template-columns:22px minmax(0,1fr);column-gap:8px;row-gap:2px;align-items:start;margin-top:6px;
  padding:8px 10px;background:var(--bg3);border:1px solid var(--line);border-radius:9px;color:var(--text);font-size:13px;line-height:1.4;text-align:left;cursor:pointer}
.todo-box{grid-row:1 / span 2;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid var(--mute);border-radius:5px;background:var(--bg)}
.todo-box svg{width:14px;height:14px}
.todo.on .todo-box{background:var(--grn2);border-color:var(--grn);color:var(--wht)}
.todo-t{min-width:0;overflow-wrap:anywhere}
.todo.on .todo-t{color:var(--dim)}
.todo-d{grid-column:2;min-width:0;font-size:11px;line-height:1.35;color:var(--dim);font-variant-numeric:tabular-nums}
.cmdn{font-size:12px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.cmdl{margin:0;padding-left:18px;font-size:12px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.cmdl li+li{margin-top:5px}
/* v110 D1 · Today — END */
/* v110 D6 · the Lab: method, limits, dated sources (TabLab: lab-method, lab-backtest, lab-limits, lab-sources) — START */
.labl{margin:6px 0 0;padding-left:18px;font-size:12px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.labl li+li{margin-top:6px}
.labl b{font-weight:600}
.labt{margin-top:10px}
.labn{margin-top:10px;font-size:12px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.labn>div+div{margin-top:6px}
/* v110 D6 · the Lab — END */
/* E-228 · certainty and calibration (CertaintyLine, CertaintyNote, CalibrationCard) — START */
.cert{font-size:12px;line-height:1.45;color:var(--text);margin:6px 0;padding:3px 0 3px 8px;border-left:2px solid var(--cyn);overflow-wrap:anywhere}
.cert-n{font-size:12px;line-height:1.45;overflow-wrap:anywhere}.cert-n>*+*{margin-top:6px}
.cert-n ul{margin:0;padding-left:18px}.cert-n li{font-size:11px;line-height:1.45;color:var(--dim)}
.cal-v{min-width:0;font-size:12px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.cal-m{padding-left:0}
/* E-228 · certainty and calibration — END */
/* 4D · the three drawn views (pitch view, season runway, certainty bars) — START
   Colour only through the 21 custom properties on .mc-root, the 11px floor in every rule (SVG text included), no transition or animation: the one
   moving thing, the runway's Play, is a timer in the component and is not drawn at all under prefers-reduced-motion. */
/* No card lift (E-235): a blurred shadow and a gradient broke qa/ios.cjs's byte-identical screenshots under WebKit at 3x, and a
   crisp highlight line in their place broke its pressed-button measurement twice; sections keep the styling version 45 shipped. */
.pv{margin:2px 0}
.pv-cap{font-size:11px;line-height:1.4;color:var(--dim);margin-bottom:4px;overflow-wrap:anywhere}
.pv-3d{position:relative;height:288px;margin-top:-26px;perspective:720px}
.pv-plane{position:absolute;left:0;top:0;width:100%;height:288px;transform-origin:50% 100%;transform:rotateX(20deg)}
.pv-over{position:absolute;left:0;top:0;width:100%;height:288px;container-type:inline-size}
.pv-field{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.pv-g{fill:var(--grn2);fill-opacity:.5}
.pv-s{fill:var(--grn2);fill-opacity:.3}
.pv-l{fill:none;stroke:var(--text);stroke-opacity:.4;stroke-width:1;vector-effect:non-scaling-stroke}
.pv-p{position:absolute;width:60px;display:flex;flex-direction:column;align-items:center;gap:1px;transform:translate(-50%,-100%)}
.pv-pb{position:static;transform:none}
.pv-sh{position:relative;flex:none;width:24px;height:24px;border-radius:50%;background:var(--bg3);border:2px solid var(--blu);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;line-height:1;color:var(--text)}
.pv-p[data-flag="amb"] .pv-sh{border-color:var(--amb)}
.pv-p[data-flag="pnk"] .pv-sh{border-color:var(--pnk)}
.pv-t,.pv-f{position:absolute;top:-8px;min-width:16px;height:16px;padding:0 3px;border-radius:8px;font-size:11px;font-weight:700;font-style:normal;line-height:13px;text-align:center;background:var(--bg);border:1px solid var(--line)}
.pv-t{right:-10px;background:var(--grn2);border-color:var(--grn);color:var(--wht)}
.pv-p[data-tag="V"] .pv-t{background:var(--bg);color:var(--grn)}
.pv-f{left:-10px}
.pv-f-amb{color:var(--amb);border-color:var(--amb)}
.pv-f-pnk{color:var(--pnk);border-color:var(--pnk)}
.pv-n{display:block;width:auto;max-width:100%;white-space:normal;overflow-wrap:break-word;hyphens:manual;text-align:center;font-size:11px;line-height:1.1;color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:1px 3px}
.pv-bn{display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px 10px;margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}
.pv-bl{align-self:center;font-size:11px;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}
.rw{margin:0 0 8px}
.rw-top{display:flex;align-items:center;gap:12px;margin-bottom:6px}
.rw-now{flex:1 1 auto;min-width:0;min-height:18px;font-size:12px;line-height:1.4;color:var(--text);overflow-wrap:anywhere}
.rw-svg{display:block;max-width:100%;height:auto;margin:0 auto}
.rw-base{stroke:var(--line);stroke-width:1}
.rw-f{fill-opacity:.7}.rw-t{fill-opacity:.95}.rw-s{fill-opacity:.38}
.rw-c-no .rw-f,.rw-c-no .rw-t,.rw-c-no .rw-s{fill:var(--blu)}
.rw-c-WC .rw-f,.rw-c-WC .rw-t,.rw-c-WC .rw-s{fill:var(--pur)}
.rw-c-FH .rw-f,.rw-c-FH .rw-t,.rw-c-FH .rw-s{fill:var(--amb)}
.rw-c-BB .rw-f,.rw-c-BB .rw-t,.rw-c-BB .rw-s{fill:var(--cyn)}
.rw-c-TC .rw-f,.rw-c-TC .rw-t,.rw-c-TC .rw-s{fill:var(--grn)}
.rw-first .rw-f{stroke:var(--grn);stroke-width:1.5}
.rw-on .rw-f{stroke:var(--text);stroke-width:2}
.rw-off .rw-f,.rw-off .rw-t,.rw-off .rw-s{opacity:.45}
.rw-gw{font-size:11px;fill:var(--dim);text-anchor:middle}
.rw-ch{font-size:11px;font-weight:700;fill:var(--text);text-anchor:middle}
@media (prefers-reduced-motion: reduce){ .rw-play,.rw-now{display:none} .rw-off .rw-f,.rw-off .rw-t,.rw-off .rw-s{opacity:1} }
.sb{display:block;margin:-3px 0 6px 10px;max-width:100%;height:auto}
.sb-f{fill:var(--grn);fill-opacity:.16}.sb-o{fill:var(--pnk);fill-opacity:.13}
.sb-n{fill:var(--line);fill-opacity:.9}.sb-band{fill:var(--mute);fill-opacity:.35}
.sb-r{fill:var(--text);fill-opacity:.3}.sb-z{stroke:var(--text);stroke-width:1.5}
.sb-rr{fill:var(--grn);fill-opacity:.9}.sb-rl{fill:var(--pnk);fill-opacity:.8}.sb-coin .sb-r{fill-opacity:.6}
.sb-l{font-size:11px;fill:var(--dim)}
.sb-m{fill:var(--wht);stroke:var(--bg);stroke-width:1}
/* 4D — END */
/* v110 interface — END */
`;

/* ------------------------------------------------------------------ storage adapter
   Anthropic documents artifact storage as text only, so the adapter writes JSON text and reads it back
   (an object saved by an older build still loads). The dist shim over localStorage keeps the same text, byte for
   byte what the plain-localStorage fallback writes. Every write is queued, so results arrive in the order the writes
   were made, and the first save of mc_ui is read back and compared: that sets storeMode, "artifact" or "local" when the
   copy came back and "none" when it did not (no new storage key). Both paths are total: a broken store degrades to an
   unsaved session, and the app says so. */

const STORE_KEYS = { state: "mc_state", ui: "mc_ui" };

/* text → object; an unreadable value or anything that is not an object is null, so the app reseeds instead of crashing */
function decodeStored(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "string") {
    let o;
    try { o = JSON.parse(v); } catch (e) { return null; }
    if (typeof o === "string") { try { o = JSON.parse(o); } catch (e) { return null; } }   // text that was quoted once more
    return o && typeof o === "object" ? o : null;
  }
  return typeof v === "object" ? v : null;
}
function sortedJson(v) {
  try {
    return JSON.stringify(v, function (k, x) {
      if (x && typeof x === "object" && !Array.isArray(x)) { const o = {}; Object.keys(x).sort().forEach(function (q) { o[q] = x[q]; }); return o; }
      return x;
    });
  } catch (e) { return ""; }
}
/* the short reason a write failed, in words a manager can act on; e is a DOMException, an Error or the shim's {name, message} */
function whyNot(e) {
  const n = e && e.name ? String(e.name) : "", m = e && e.message ? String(e.message) : "";
  if (/quota/i.test(n + " " + m)) return "storage is full";
  if (/security|denied|not allowed|blocked/i.test(n + " " + m)) return "storage is blocked here";
  const t = (m || n).replace(/\s+/g, " ").replace(/[.\s]+$/, "").slice(0, 60);
  return t || "storage refused the write";
}
/* "artifact" (the host's own window.storage), "local" (localStorage, directly or through the dist shim), "none", or "pending" */
let storeMode = "pending";
let storeQueue = Promise.resolve();
let persistAsked = false;

function windowStore() {
  try { return typeof window !== "undefined" && window.storage ? window.storage : null; } catch (e) { return null; }
}
/* navigator.storage.persist() asks the browser to keep the copy through storage pressure; where it does not exist there is nothing to ask */
function askForPersistence() {
  if (persistAsked) return;
  try {
    if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.persist === "function") {
      persistAsked = true;
      const p = navigator.storage.persist();
      if (p && typeof p.then === "function") p.then(function () {}, function () {});
    }
  } catch (e) { /* the request is a courtesy */ }
}
async function readBack(key, via) {
  try {
    if (via === "window") {
      const r = await windowStore().get(key);
      if (r === null || r === undefined) return null;
      return decodeStored(r && typeof r === "object" && "value" in r ? r.value : r);
    }
    return decodeStored(window.localStorage.getItem(key));
  } catch (e) { return null; }
}

const store = {
  async get(key) {
    try {
      const S = windowStore();
      if (S && typeof S.get === "function") {
        const r = await S.get(key);
        if (r === null || r === undefined) return null;
        return decodeStored(r && typeof r === "object" && "value" in r ? r.value : r);
      }
    } catch (e) { /* fall through to localStorage */ }
    try { return decodeStored(window.localStorage.getItem(key)); } catch (e) { return null; }
  },
  /* resolves { ok, reason, mode } and never rejects: reason is empty on success, mode is storeMode after this write */
  set(key, value) {
    const run = async function () {
      try {
        let text;
        try { text = JSON.stringify(value); } catch (e) { text = undefined; }
        if (typeof text !== "string") return { ok: false, reason: "the data could not be written as text", mode: storeMode };
        const S = windowStore();
        let via = "", reason = "", tryLocal = !(S && typeof S.set === "function");
        if (!tryLocal) {
          try {
            const r = await S.set(key, text);
            if (r === false) reason = whyNot(S.__error);   // the dist shim says no, and says why
            else via = "window";
          } catch (e) { reason = whyNot(e); tryLocal = true; }
        }
        if (tryLocal) {
          try { window.localStorage.setItem(key, text); via = "local"; reason = ""; } catch (e) { reason = whyNot(e); }
        }
        const ok = via !== "";
        if (ok && key === STORE_KEYS.ui && (storeMode === "pending" || storeMode === "none")) {
          const back = await readBack(key, via);
          storeMode = back && sortedJson(back) === sortedJson(value) ? (via === "window" && !S.__shim ? "artifact" : "local") : "none";
        } else if (!ok && storeMode === "pending") storeMode = "none";
        if (ok && storeMode === "local") askForPersistence();
        return { ok: ok, reason: ok ? "" : reason, mode: storeMode };
      } catch (e) { return { ok: false, reason: whyNot(e), mode: storeMode }; }
    };
    const p = storeQueue.then(run);
    storeQueue = p.then(function () {}, function () {});
    return p;
  }
};

/* Where the page came from, read from what the page has and never from the user agent. The dist build's shim marks
   window.storage; the artifact host never does. */
function hostIsDist() {
  try { return !!(typeof window !== "undefined" && window.storage && window.storage.__shim); } catch (e) { return false; }
}
/* Installed to the Home Screen. iOS reports fullscreen where a manifest asks for standalone (WebKit bug 264218), so both
   display modes count, and navigator.standalone is Apple's own flag. */
function runsAsApp() {
  try {
    if (typeof window === "undefined") return false;
    if (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) return true;
    return typeof navigator !== "undefined" && "standalone" in navigator && navigator.standalone === true;
  } catch (e) { return false; }
}
/* the registration script in the page sets this when a newer worker has taken over or is waiting */
function pwaUpdated() {
  try { return !!(typeof window !== "undefined" && window.__PWA__ && window.__PWA__.updated === true); } catch (e) { return false; }
}
/* Reload into the new build. A waiting worker is told to take over first and the reload follows its controllerchange
   (or two seconds, whichever is first), so the old cache is gone when the new page asks for it. Nothing to reload
   without a worker or a location: the state is saved on every change, so a reload loses nothing. */
function reloadIntoNewBuild() {
  const go = function () { try { window.location.reload(); } catch (e) { /* nothing to reload */ } };
  try {
    const sw = navigator.serviceWorker;
    if (!sw || typeof sw.getRegistration !== "function") { go(); return; }
    sw.getRegistration().then(function (reg) {
      const w = reg && reg.waiting;
      if (!w) { go(); return; }
      let done = false;
      const once = function () { if (done) return; done = true; go(); };
      try { sw.addEventListener("controllerchange", once); } catch (e) { /* the timer below covers it */ }
      try { w.postMessage({ type: "SKIP_WAITING" }); } catch (e) { once(); return; }
      setTimeout(once, 2000);
    }, go);
  } catch (e) { go(); }
}
/* The dist build's refresh: ask the server for a newer worker. "reload" means there is no worker to ask (file://, an
   engine without service workers), so the only way to pick up a replaced file is to load the page again. "new" means a
   newer build was found (the note in the page offers the reload), "same" means the server has nothing newer. */
async function checkForNewBuild() {
  const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : null;
  if (!sw || typeof sw.getRegistration !== "function") return "reload";
  const reg = await sw.getRegistration();
  if (!reg || typeof reg.update !== "function") return "reload";
  const before = pwaUpdated();
  let timer = null;
  await Promise.race([
    reg.update(),
    new Promise(function (resolve, reject) { timer = setTimeout(function () { reject(new Error("the server did not answer in 15 seconds")); }, 15000); })
  ]).then(function () { if (timer) clearTimeout(timer); }, function (e) { if (timer) clearTimeout(timer); throw e; });
  return reg.installing || reg.waiting || (pwaUpdated() && !before) ? "new" : "same";
}

/* iOS 27 · IOS27-08. Where a tab switch or a menu jump lands. With no section id the page goes back to the top, so the
   new tab's first section sits just under the tab strip; with one, that section is scrolled to the top of the
   viewport (STYLE .section{scroll-margin-top} keeps it clear of the pinned strip and the status-bar inset) and its
   header takes focus without a second scroll. Window scrolling only. Ids are the app's own, so the selector is safe.
   Older Safari that ignores scroll-margin lands the section under the strip by at most the strip's height; one that
   ignores preventScroll finds the header already in view. Total: any failure leaves the page where it is. */
function landOn(sectionId) {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const s = sectionId ? document.querySelector('[data-section="' + sectionId + '"]') : null;
    if (!s) { window.scrollTo(0, 0); return; }
    if (typeof s.scrollIntoView === "function") s.scrollIntoView({ block: "start" });
    const h = s.querySelector(".sec-h");
    if (h && typeof h.focus === "function") h.focus({ preventScroll: true });
  } catch (e) { /* the page stays where it is */ }
}

/* 16 Oct 2026 · the refresh that runs from the app (ERRORS.md E-171). The manager: "every time I open the app it needs to
   update and refresh every single thing" (15 Oct) and "Data is 8 hours stale" (16 Oct). A published page cannot fetch the
   FPL API (the browser's origin rules), but the claude.ai viewer lets it call the viewer's own connectors (the artifact
   `mcp` capability). REFRESH_ROUTINE names the scheduled refresh that fires into the Claude Code session that owns this app:
   through the built-in "Claude Code Remote" connector the page reads its last run (get_trigger) and starts one
   (fire_trigger). That session pulls the feeds, re-solves when anything moved and republishes the page. Opening the app
   starts one by itself only when the data is older than staleH hours and nothing started in the last quietMin minutes;
   the refresh button starts one at any time. Where the viewer offers no connector (the dist build, an older viewer) the
   app keeps the refresh paths it had. */
/* 20 Oct 2026 (the manager): refresh only 48 hours before each deadline. The routine runs once per gameweek on that
   schedule, so opening the app starts nothing (autoOnOpen false); ↻ stays as a manual override. */
const REFRESH_ROUTINE = { server: "Claude Code Remote", trigger: "trig_01QuZE4jqj5L9gq3dPhYFNfr", staleH: 2, quietMin: 60, autoOnOpen: false };
/* get_trigger's payload (or junk) → what the page shows. Total: anything else is {ok:false}. */
function routineRun(payload) {
  const out = { ok: false, enabled: null, lastFired: null, status: null, finished: null, next: null };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const t = isO(payload) ? (isO(payload.trigger) ? payload.trigger : payload) : null;
    if (!t) return out;
    const iso = function (v) { return typeof v === "string" && isFinite(Date.parse(v)) ? v : null; };
    const lr = isO(t.last_run) ? t.last_run : {};
    out.enabled = typeof t.enabled === "boolean" ? t.enabled : null;
    out.lastFired = iso(t.last_fired_at) || iso(lr.fired_at);
    out.status = typeof lr.status === "string" && /^[A-Z_]{1,60}$/.test(lr.status) ? lr.status.replace(/^ROUTINE_RUN_STATUS_/, "").replace(/_/g, " ").toLowerCase() : null;
    out.finished = iso(lr.finished_at);
    out.next = iso(t.next_run_at);
    out.ok = out.enabled !== null || out.lastFired !== null || out.next !== null;
  } catch (e) { /* total */ }
  return out;
}
/* Whether opening the app should start a refresh by itself: only when the data is stale (or its age unknown), the routine
   is not paused, and nothing started within quietMin minutes, so two opens a minute apart start one refresh, not two. */
function autoRefreshDue(ageH, run, nowMs, cfg) {
  const c = cfg && typeof cfg === "object" && !Array.isArray(cfg) ? cfg : REFRESH_ROUTINE;
  const staleH = typeof c.staleH === "number" && isFinite(c.staleH) ? c.staleH : REFRESH_ROUTINE.staleH;
  const quietMin = typeof c.quietMin === "number" && isFinite(c.quietMin) ? c.quietMin : REFRESH_ROUTINE.quietMin;
  if (c.autoOnOpen === false) return { due: false, why: "off" };
  const age = typeof ageH === "number" && isFinite(ageH) ? ageH : null;
  if (age !== null && age <= staleH) return { due: false, why: "fresh" };
  const r = run && typeof run === "object" && !Array.isArray(run) ? run : {};
  if (r.enabled === false) return { due: false, why: "paused" };
  const fired = typeof r.lastFired === "string" ? Date.parse(r.lastFired) : NaN;
  const now = typeof nowMs === "number" && isFinite(nowMs) ? nowMs : NaN;
  if (isFinite(fired) && isFinite(now) && now - fired < quietMin * 60000) return { due: false, why: "recent" };
  return { due: true, why: age === null ? "unknown age" : "stale" };
}
/* One sentence per connector failure that has its own fix (the mcp contract: never one banner for all of them). A failed
   start (write) may still have gone through on the ambiguous codes, so it says so; a failed read does not. */
function routineErrorText(code, server, write) {
  const s = typeof server === "string" && server ? server : REFRESH_ROUTINE.server;
  switch (code) {
    case "needs_reauth": return "Reconnect " + s + " in claude.ai Settings, Connectors, then tap refresh again.";
    case "server_not_connected": case "server_not_found": return "Add " + s + " in claude.ai Settings, Connectors, to refresh from the app.";
    case "selection_required": return "Choose which " + s + " connection this page uses when claude.ai asks, then tap refresh again.";
    case "not_in_manifest": case "approval_required": case "consent_required": return "This page needs your permission to use " + s + ": allow it in the page's Permissions menu, then tap refresh again.";
    case "blocked_by_policy": return "Your organisation's policy blocks " + s + " for this page.";
    case "tool_error": return s + " refused the request.";
    case "server_unavailable": case "upstream_error": case "rate_limited":
      return write === true ? s + " did not answer, so the refresh may still have started: check the age above in a few minutes before tapping again." : s + " did not answer; try again in a minute.";
    default: return "Refreshing from the app is not available in this view; the scheduled refresh still runs every two hours.";
  }
}
/* The line the Lab shows about the routine. */
function routineLine(run) {
  const r = run && typeof run === "object" && !Array.isArray(run) ? run : {};
  const at = function (iso) { const t = sastText(iso); return t ? t + " SAST" : ""; };
  const parts = [];
  if (typeof r.lastFired === "string" && at(r.lastFired)) parts.push("last started " + at(r.lastFired) + (typeof r.status === "string" && r.status ? " (" + r.status + ")" : ""));
  if (r.enabled === false) parts.push("paused");
  else if (typeof r.next === "string" && at(r.next)) parts.push("next " + at(r.next));
  return parts.length ? "Scheduled refresh: " + parts.join("; ") + "." : "Scheduled refresh: no run recorded yet.";
}

/* iOS 27 · IOS27-11. What a settled refresh says out loud, built from the game week the app is on (never a typed one).
   80 characters at most: "Refresh failed: " and the first 60 characters of the reason. In the dist build the refresh is a
   check for a newer build, so its outcomes are worded for that: okMsg is the "Nothing newer" note the check leaves when
   the server holds no newer build, and a check that ended with neither an error nor that note found one. */
function refreshMessage(err, dist, okMsg, gw) {
  /* Only a string or an Error is said aloud as the reason, and only a whole gameweek number is named (mc_full P07). */
  const why = typeof err === "string" ? err : err instanceof Error ? err.message : "";
  const g = typeof gw === "number" && isFinite(gw) && gw === Math.floor(gw) && gw > 0 ? "GW" + gw + " " : "";
  if (err) return "Refresh failed" + (why.trim() ? ": " + why.replace(/\s+/g, " ").trim().slice(0, 60) : ".");
  if (dist) return okMsg ? "Nothing newer. " + (g ? g + "data is" : "This data is") + " the latest." : "A newer build was found.";
  return "Refreshed" + (g ? ", " + g + "data" : "");
}
/* Safari 27 speaks through ariaNotify; where it exists it is called once and the status region stays empty. The
   caller writes the region only when this returns false, so exactly one path speaks. */
function ariaSpeak(msg) {
  try {
    const b = typeof document !== "undefined" ? document.body : null;
    if (b && typeof b.ariaNotify === "function") { b.ariaNotify(msg); return true; }
  } catch (e) { /* the status region carries it */ }
  return false;
}

/* iOS 27 · IOS27-14. The export as one file for the share sheet, where the platform will take it. canShareFiles() only
   asks; tryShare() starts the share from the tap itself (share() needs the tap's transient activation, so it is called
   before any await) and answers a promise, or null when there is no sheet to open, so the caller can download in the
   same tick. A refused share falls back to the download; closing the sheet (AbortError) is an answer, not a failure. */
function canShareFiles() {
  try {
    if (typeof File !== "function" || typeof navigator === "undefined" || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return false;
    return !!navigator.canShare({ files: [new File(["{}"], "mc_state.json", { type: "application/json" })] });
  } catch (e) { return false; }
}
function tryShare(json, name) {
  try {
    if (typeof File !== "function" || typeof navigator === "undefined" || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return null;
    const f = new File([json], name, { type: "application/json" });
    if (!navigator.canShare({ files: [f] })) return null;
    return navigator.share({ files: [f], title: "FPL MC state" }).then(function () { return true; }, function (e) { return !!(e && e.name === "AbortError"); });
  } catch (e) { return null; }
}
function saveAsFile(json, name) {
  try {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  } catch (e) { /* a blocked download is not an error worth a panel */ }
}
/* 4 Dec 2026: Export inside the claude.ai viewer. The page is framed there, so an anchor download does nothing; the viewer's
   downloads capability saves the file instead (window.claude.use("downloads") resolves its namespace, or null where it is
   not offered). viewerHas says whether the page runs in a viewer at all; exportSaveText words one save's outcome: saved,
   declined by the viewer (nothing alarming), or any other refusal (Copy named as the way out). */
function viewerHas() {
  try { return typeof window !== "undefined" && !!window.claude && typeof window.claude === "object" && typeof window.claude.use === "function"; } catch (e) { return false; }
}
const EXPORT_NO_SAVE = "Saving a file is not available in this view. Use Copy instead.";
function exportSaveText(outcome, name) {
  try {
    const nm = typeof name === "string" && /^[A-Za-z0-9_.-]{1,80}$/.test(name) ? name : "the file";
    if (outcome && typeof outcome === "object" && outcome.status === "saved") return "Saved as " + nm + ".";
    const code = outcome && typeof outcome === "object" && typeof outcome.code === "string" ? outcome.code : "";
    if (code === "declined") return "Not saved.";
    return "The file could not be saved in this view" + (code === "too_large" ? " (it is too large)" : code === "rate_limited" ? " (too many saves just now)" : "") + ". Use Copy instead.";
  } catch (e) { return "The file could not be saved in this view. Use Copy instead."; }
}
/* File.text() where it exists (Safari 14 and later), a FileReader before that. */
function readFileText(file) {
  if (file && typeof file.text === "function") return file.text();
  return new Promise(function (resolve, reject) {
    try {
      const r = new FileReader();
      r.onload = function () { resolve(String(r.result)); };
      r.onerror = function () { reject(r.error || new Error("the file could not be read")); };
      r.readAsText(file);
    } catch (e) { reject(e); }
  });
}

/* iOS 27 · IOS27-15. What this device says about itself, read when the readout draws and never typed. Every field is a
   feature read that answers "n/a" where its API is missing; nothing reads the user agent. The safe-area probe reads the
   same custom properties the layout consumes (--sat and its three siblings, which hold env(safe-area-inset-*)), so it
   shows what the layout got. The display-mode queries are asked one by one because this is a diagnostic: it shows which
   of them the Home Screen app matches (iOS reports fullscreen where a manifest asks for standalone) and decides nothing;
   runsAsApp() decides, and asks for standalone and fullscreen together. Rows are [label, text] pairs. */
function bytesText(n) {
  const v = Number(n);
  if (!isFinite(v) || v < 0) return "n/a";
  if (v < 1000) return Math.round(v) + " B";
  if (v < 1e6) return Math.round(v / 1e3) + " kB";
  if (v < 1e9) return (v / 1e6).toFixed(1) + " MB";
  return (v / 1e9).toFixed(1) + " GB";
}
function readDevice(mode, mem) {
  const NA = "n/a";
  const w = typeof window !== "undefined" && window ? window : null;
  const nav = typeof navigator !== "undefined" && navigator ? navigator : null;
  const fin = function (v) { return typeof v === "number" && isFinite(v); };
  const size = function (a, b) { return fin(a) && fin(b) ? a + "×" + b : NA; };
  const mq = function (q) { try { return w && typeof w.matchMedia === "function" ? !!w.matchMedia(q).matches : null; } catch (e) { return null; } };
  const yn = function (v) { return v === null ? NA : v ? "yes" : "no"; };
  const has = function (f) { try { return f() ? "yes" : "no"; } catch (e) { return "no"; } };
  let insets = NA;
  try {
    if (typeof document !== "undefined" && document.body && w && typeof w.getComputedStyle === "function") {
      const p = document.createElement("div");
      p.setAttribute("aria-hidden", "true");
      p.style.cssText = "position:absolute;visibility:hidden;width:0;height:0;padding:var(--sat) var(--sar) var(--sab) var(--sal)";
      document.body.appendChild(p);
      const cs = w.getComputedStyle(p);
      const v = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft];
      document.body.removeChild(p);
      if (v.every(function (x) { return /^-?\d+(\.\d+)?px$/.test(x); })) insets = "top " + v[0] + " · right " + v[1] + " · bottom " + v[2] + " · left " + v[3];
    }
  } catch (e) { insets = NA; }
  /* the modes are queried one by one, the string built here so no query stands alone in the source as a decision */
  const modes = ["standalone", "fullscreen", "browser"].map(function (m) { return m + " " + yn(mq("(display-mode: " + m + ")")); }).join(" · ");
  const pref = function (feature, values) {
    for (let i = 0; i < values.length; i++) if (mq("(" + feature + ": " + values[i][0] + ")") === true) return values[i][1];
    return NA;
  };
  const sw = w && w.__PWA__ && typeof w.__PWA__.sw === "string" && w.__PWA__.sw ? w.__PWA__.sw : NA;
  const m = typeof mode === "string" && ["artifact", "local", "none", "pending"].indexOf(mode) >= 0 ? mode : NA;
  const mm = mem && typeof mem === "object" ? mem : {};
  return [
    ["Window", w ? size(w.innerWidth, w.innerHeight) : NA],
    ["Screen", w && w.screen ? size(w.screen.width, w.screen.height) : NA],
    ["Pixel ratio", w && fin(w.devicePixelRatio) ? String(w.devicePixelRatio) : NA],
    ["Safe area", insets],
    ["Display mode", modes],
    ["navigator.standalone", nav && "standalone" in nav ? String(nav.standalone === true) : NA],
    ["Storage mode", m],
    ["Persistent storage", typeof mm.persisted === "string" ? mm.persisted : NA],
    ["Storage used", typeof mm.usage === "string" ? mm.usage : NA],
    ["Service worker", sw],
    ["ariaNotify", has(function () { return typeof document !== "undefined" && document.body && typeof document.body.ariaNotify === "function"; })],
    ["Share sheet for files", canShareFiles() ? "yes" : has(function () { return typeof nav.share === "function"; }) === "yes" ? "share only" : "no"],
    ["storage.persist()", has(function () { return typeof nav.storage.persist === "function"; })],
    ["Contrast", pref("prefers-contrast", [["more", "more"], ["less", "less"], ["custom", "custom"], ["no-preference", "no preference"]])],
    ["Reduced motion", pref("prefers-reduced-motion", [["reduce", "reduce"], ["no-preference", "no preference"]])],
    ["Colour scheme", pref("prefers-color-scheme", [["dark", "dark"], ["light", "light"]])]
  ];
}

/* ------------------------------------------------------------------ time helpers */

function nowISO() {
  try { if (typeof window !== "undefined" && window.__NOW__) return String(window.__NOW__); } catch (e) { /* noop */ }
  return new Date().toISOString();
}
function msOf(iso) { const t = Date.parse(iso); return isFinite(t) ? t : 0; }
function sastText(iso) {
  const t = msOf(iso); if (!t) return "";
  const d = new Date(t + 2 * 3600000);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hh = String(d.getUTCHours()).padStart(2, "0"), mm = String(d.getUTCMinutes()).padStart(2, "0");
  return days[d.getUTCDay()] + " " + hh + ":" + mm;
}
/* hoursText is a magnitude and never a state: it says how long, and each call site says
   what that length is. Returning the bare word "closed" from here put "closed to deadline"
   in the header and "closed left, nobody flagged" on the landing the moment a deadline
   passed, because every call site appended its own suffix. The three phrases below are
   complete on their own. */
function hoursText(h) {
  if (h === null || h === undefined || !isFinite(h)) return "—";
  const a = Math.abs(h);
  if (a < 1) return Math.max(1, Math.round(a * 60)) + "min";
  if (a < 48) return Math.round(a) + "h";
  return Math.round(a / 24) + "d";
}
function deadlineLine(h) {
  if (h === null || h === undefined || !isFinite(h)) return "deadline unknown";
  return h <= 0 ? "deadline closed" : hoursText(h) + " to deadline";
}
function leftLine(h) {
  if (h === null || h === undefined || !isFinite(h)) return "time unknown";
  return h <= 0 ? "closed" : hoursText(h) + " left";
}
/* Age is elapsed time and has no closed state: a snapshot stamped ahead of the clock is
   simply fresh. */
function ageText(h) {
  if (h === null || h === undefined || !isFinite(h)) return "—";
  return h < 0 ? "fresh" : hoursText(h);
}
/* How old the numbers are, on every screen (2 Oct 2026, the manager: "up to date at all times"). The feeds are pulled
   when the app is built or refreshed; nothing in the file is live, so the honest thing it can do is say how old its
   figures are, and say it louder once a price window has certainly passed (prices change overnight, so a day-old
   snapshot has missed at least one) and louder again after three days. */
function dataAgeH(ctx) {
  const t = ctx && ctx.live ? msOf(ctx.live.fetched_at) : 0;
  return t && ctx.now ? (ctx.now - t) / 3600000 : null;
}
function dataAgeTone(h) { return h === null || !isFinite(h) ? "warnt" : h > 72 ? "out" : h > 24 ? "warnt" : ""; }
/* In the status line the age takes the version's old slot, so the line stays on one row at 390px: "5h old". The version
   moved to the Lab's build line, where it sits with the content hash it belongs with. */
function dataAgeShort(h) { return h === null || !isFinite(h) ? "data age unknown" : h < 1 ? "data <1h old" : "data " + ageText(h) + " old"; }
function dataAgeText(h) { return h === null || !isFinite(h) ? "data age unknown" : h < 1 ? "data under an hour old" : "data " + ageText(h) + " old"; }
function StaleNote(props) {
  const h = dataAgeH(props.ctx);
  if (h !== null && isFinite(h) && h <= 24) return null;
  return <div className="note note-w" data-testid="ld-stale">{(h === null || !isFinite(h) ? "Data age unknown" : "Data " + ageText(h) + " old") + ": check for new data before acting."}</div>;
}
function gwProgress(ctx) {
  try {
    const evs = ctx.events || [];
    const next = evs.filter(function (e) { return Number(e.id) === ctx.nextEvent; })[0];
    const prev = evs.filter(function (e) { return Number(e.id) === ctx.nextEvent - 1; })[0];
    const a = prev ? msOf(prev.deadline_time) : 0, b = next ? msOf(next.deadline_time) : 0;
    if (!a || !b || b <= a || !ctx.now) return 0;
    const p = ((ctx.now - a) / (b - a)) * 100;
    return Math.max(0, Math.min(100, Math.round(p)));
  } catch (e) { return 0; }
}
/* The gameweek that is actually under way: the last event whose deadline has passed,
   read from the clock and not from the snapshot's current_event. A snapshot taken on
   the Friday still says current_event 3 while GW4 is being played, and keying the live
   window on it left the transfer panels open all Saturday. */
function liveEventOf(ctx) {
  try {
    if (!ctx || !ctx.ok || !ctx.now) return 0;
    let best = 0;
    (ctx.events || []).forEach(function (e) {
      const dl = msOf(e.deadline_time);
      if (dl && dl <= ctx.now && Number(e.id) > best) best = Number(e.id);
    });
    return best;
  } catch (e) { return 0; }
}
/* The live window the UX standard names: from that event's deadline to two hours past
   its last kick-off, and only while one of its fixtures is unfinished. ctx.phase is the
   engine's coarser answer. */
function inLiveWindow(ctx) {
  try {
    const ev = liveEventOf(ctx);
    if (!ev) return false;
    const fx = ctx.fixturesByEvent[ev] || [];
    if (!fx.length) return false;
    if (fx.every(function (f) { return !!f.finished; })) return false;
    let last = 0;
    fx.forEach(function (f) { const k = msOf(f.kickoff_time); if (k > last) last = k; });
    if (!last) return false;
    return ctx.now <= last + 2 * 3600000;
  } catch (e) { return false; }
}
function livePointsNow(ctx) {
  try {
    const ev = liveEventOf(ctx) || ctx.currentEvent;
    const gw = ctx.live && ctx.live.gw ? ctx.live.gw[ev] || ctx.live.gw[String(ev)] : null;
    const pk = ctx.live && ctx.live.picks ? ctx.live.picks[ev] || ctx.live.picks[String(ev)] : null;
    // Never apply a later week's points to an earlier week's picks.
    const picks = pk && Array.isArray(pk.picks) ? pk.picks : [];
    if (!gw || !picks.length) return null;
    return gwPoints(picks, gw);
  } catch (e) { return null; }
}

/* ------------------------------------------------------------------ format helpers */

function canCopy() { try { return !!(navigator.clipboard && navigator.clipboard.writeText); } catch (e) { return false; } }
// page review finding 13 (11 Dec 2026): a negative sum carries its sign in front, "−£0.2m", never "£-0.2m"
function money(tenths) { const v = Number(tenths); return isFinite(v) ? (v < 0 && (Math.abs(v) / 10).toFixed(1) !== "0.0" ? "−" : "") + "£" + (Math.abs(v) / 10).toFixed(1) + "m" : "—"; }
function one(x) { const v = Number(x); return isFinite(v) ? v.toFixed(1) : "—"; }
function two(x) { const v = Number(x); return isFinite(v) ? v.toFixed(2) : "—"; }
function pc(x) { const v = Number(x); return isFinite(v) ? Math.round(v * 100) + "%" : "—"; }
function grp(n) { const v = Number(n); return isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—"; }
function nameOf(ctx, id) { const el = ctx && ctx.els ? ctx.els[id] : null; const n = Number(id); return el ? el.web_name : (isFinite(n) ? "id " + n : "unknown player"); }
function teamOf(ctx, id) { const el = ctx && ctx.els ? ctx.els[id] : null; const t = el && ctx.teams ? ctx.teams[el.team] : null; return t ? t.short_name : ""; }
function posOf(ctx, id) { const el = ctx && ctx.els ? ctx.els[id] : null; return el ? POS_NAME[el.element_type] || "" : ""; }
function codeName(ctx, code) { const r = draftEl(code, ctx); const c = Number(code); return r ? r.web_name : (isFinite(c) ? "code " + c : "unknown player"); }
function byPos(ctx, ids) {
  const out = { 1: [], 2: [], 3: [], 4: [] };
  if (!ctx || !ctx.els || !ctx.xp) return out;
  (Array.isArray(ids) ? ids : []).forEach(function (id) { const el = ctx.els[id]; if (el && out[el.element_type]) out[el.element_type].push(id); });
  [1, 2, 3, 4].forEach(function (t) { out[t].sort(function (a, b) { return (ctx.xp[b] ? ctx.xp[b].xp5 : 0) - (ctx.xp[a] ? ctx.xp[a].xp5 : 0); }); });
  return out;
}
function flagList(ctx, ids) {
  const out = [];
  if (!ctx || !ctx.flags) return out;
  (Array.isArray(ids) ? ids : []).forEach(function (id) {
    const fl = ctx.flags[id]; if (!fl || !fl.flagged) return;
    out.push({ id: id, name: nameOf(ctx, id), status: fl.status, chance: fl.chance, news: fl.news });
  });
  return out;
}

/* ------------------------------------------------------------------ seed + plan

   seedState builds the CONTRACT §6 state from the snapshot the first time the app
   runs: the fifteen and their purchase prices come from the entry's own picks (no
   transfers have been made, so purchase = season-start price), the draft roster is
   the Part M claim-outs plus the XI codes that are not claim-ins. */

function seedState(live) {
  const rec = typeof MC !== "undefined" && MC && MC.classic && MC.classic.sell && live && live.entry && Number(live.entry.id) === Number(MC.classic.entry) ? MC.classic.sell : null;
  const st = { version: 88, exported_at: null, entry: null, squad: [], bank: 0, ft: 1, value: 0, confirmed_gw: 0, leagues: [], draft: { league_id: null, roster: [], watchlist: [] }, ui: { mode: "simple", tab: "command", open: {}, reveals: {} }, ledger: [], refresh: { pair: "sonnet46", last: null }, market: {} };
  try {
    const cur = Number(live.current_event) || 0;
    /* E-245: the fifteen he owns for the next deadline. A Free Hit week's picks are that week's only, so the week after
       one the seed is the fifteen he went back to, with that week's bank (ownedPicks, the engine's one rule for it). */
    const own = ownedPicks(live, cur);
    const pk = own.ok ? { picks: own.picks } : (live.picks ? live.picks[cur] || live.picks[String(cur)] : null);
    const byId = {}; (live.elements || []).forEach(function (e) { byId[e.id] = e; });
    if (pk && Array.isArray(pk.picks)) {
      pk.picks.forEach(function (p) {
        const el = byId[p.element]; if (!el) return;
        // E-315: the price he paid, from FPL's own transfer record (MC.classic.sell); the season's first price only where the block has no record of him
        const paid = rec && rec[String(el.id)] ? Number(rec[String(el.id)].paid) : NaN;
        st.squad.push({ id: el.id, purchase: isFinite(paid) && paid > 0 ? Math.round(paid * 10) : Number(el.now_cost) - Number(el.cost_change_start || 0) });
      });
    }
    st.entry = live.entry ? Number(live.entry.id) : null;
    st.bank = own.ok && own.from !== null && own.bank !== null ? own.bank : (live.entry ? Number(live.entry.last_deadline_bank) || 0 : 0);
    st.value = own.ok && own.from !== null && own.value !== null ? own.value : (live.entry ? Number(live.entry.last_deadline_value) || 0 : 0);
    st.ft = Number(live.ft_available) || 1;
    st.confirmed_gw = cur;
    st.leagues = (live.leagues || []).map(function (l) { return Number(l.id); });
    const claims = (WEEKLY.draft && WEEKLY.draft.claims) || [];
    const xi = (WEEKLY.draft && WEEKLY.draft.xi) || {};
    const ins = {}; claims.forEach(function (c) { ins[c.in] = true; });
    const roster = [];
    claims.forEach(function (c) { if (roster.indexOf(c.out) < 0) roster.push(c.out); });
    [].concat([xi.gk], xi.def || [], xi.mid || [], xi.fwd || []).forEach(function (c) {
      if (c && !ins[c] && roster.indexOf(c) < 0) roster.push(c);
    });
    st.draft.roster = roster;
    st.draft.watchlist = (WEEKLY.draft && WEEKLY.draft.watchlist) || [];
  } catch (e) { /* defaults stand */ }
  return sanitiseState(st);
}

/* C1 rule 6 keeps anyone at or above 60% rival ownership out of the wildcard solver, so
   the engine's fifteen can differ from the fifteen the manager wrote down almost wholesale.
   Shipping that difference without naming the rule that caused it is the silent
   reprogramming the standing rules forbid, so the landing carries one line: the rule, and
   the two heaviest exclusions, with their numbers. The full pricing is on the Plan tab. */
function andList(names) {
  const a = (Array.isArray(names) ? names : [])
    .filter(function (v) { return typeof v === "string" ? v !== "" : (typeof v === "number" && isFinite(v)); })
    .map(String);
  if (!a.length) return "";
  if (a.length === 1) return a[0];
  return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
}
function writtenConflict(ctx, ids) {
  try {
    const w15 = writtenFifteen({ written: WEEKLY.classic ? WEEKLY.classic.wildcard15 : [] });
    if (!w15.length || !Array.isArray(ids) || !ids.length) return null;
    const shown = {};
    ids.forEach(function (id) { shown[id] = true; });
    const missing = w15.filter(function (id) { return !shown[id]; });
    if (!missing.length) return null;
    const dropped = missing
      .filter(function (id) { return convergenceRisk(id, ctx).risk; })
      .map(function (id) { return { id: id, name: nameOf(ctx, id), own: rivalOwnMax(id, ctx).max }; })
      .sort(function (a, b) { return b.own - a.own; });
    return { differ: missing.length, ruled: dropped.length, dropped: dropped.slice(0, 2) };
  } catch (e) { return null; }
}

/* buildPlan turns the engine's answers into the one decision the landing shows. */
function buildPlan(ctx, premLocked) {
  if (!ctx || typeof ctx !== "object") ctx = { ok: false };
  const plan = { kind: "hold", gw: ctx.nextEvent, deadline: ctx.deadline, hours: ctx.hoursToDeadline, tp: null, wc: null, timing: null, ids: [], capId: null, viceId: null, formation: "", flags: [], cost: 0, bank: 0, livePts: null, chipUsed: false, agree: true, conflict: null, locked: false, locks: [], why: [] };
  try {
    if (!ctx.ok) { plan.kind = "nodata"; return plan; }
    plan.livePts = livePointsNow(ctx);
    if (ctx.block && ctx.block.block) { plan.kind = "blocked"; return plan; }
    if (inLiveWindow(ctx)) { plan.kind = "live"; return plan; }
    if (typeof plan.hours === "number" && plan.hours <= 0) {
      plan.kind = "closed";
      plan.flags = flagList(ctx, ctx.squadIds);
      return plan;
    }
    plan.tp = transferProtocol(null, ctx);
    const chips = ctx.live && ctx.live.history ? ctx.live.history.chips || [] : [];
    plan.chipUsed = chips.some(function (c) { return c && c.name === "wildcard"; });
    const wantWc = WEEKLY.classic && WEEKLY.classic.plan === "wildcard" && !plan.chipUsed;
    if (wantWc) {
      plan.timing = wildcardTiming(ctx);
      const five = plan.timing.horizons.length ? plan.timing.horizons[0].sumDeficit : 0;
      plan.agree = five >= WC_TRIGGER;
      if (plan.agree) {
        plan.wc = wildcardSolver(ctx, {});
        if (premLocked) {
          const wo = wildcardOptions(ctx, { written: WEEKLY.classic ? WEEKLY.classic.wildcard15 : [] });
          if (wo && wo.ok && wo.locked && wo.locked.ok && wo.locked.ids.length === 15) {
            const lx = Array.isArray(wo.locked.xi) ? wo.locked.xi : [];
            plan.wc = {
              ok: true, ids: wo.locked.ids, cost: wo.locked.cost, bank: wo.locked.bank,
              score: wo.locked.objective,
              xi: { ids: lx, capId: wo.locked.captain, viceId: wo.locked.vice, formation: wo.locked.formation, score: wo.locked.objective },
              model: "TS", alt: null, disagreement: null, relaxed: false, reasons: wo.locked.reasons || [], budget: wo.budget
            };
            plan.locked = true;
            plan.locks = wo.locks || [];
            plan.writtenDiffer = wo.deltas && wo.deltas.writtenVsLocked ? wo.deltas.writtenVsLocked.playersDiffer : null;
          }
        }
        if (plan.wc.ok) {
          plan.kind = "wildcard";
          plan.ids = plan.wc.ids; plan.cost = plan.wc.cost; plan.bank = plan.wc.bank;
          plan.capId = plan.wc.xi ? plan.wc.xi.capId : null;
          plan.viceId = plan.wc.xi ? plan.wc.xi.viceId : null;
          plan.formation = plan.wc.xi ? plan.wc.xi.formation : "";
          plan.conflict = writtenConflict(ctx, plan.ids);
          plan.why.push("Five gameweeks of squad deficit come to " + one(five) + " points against a trigger of " + WC_TRIGGER + ".");
        }
      } else {
        plan.why.push("The written plan is the wildcard, but the five-gameweek deficit is only " + one(five) + " against a trigger of " + WC_TRIGGER + ".");
      }
    }
    if (plan.kind !== "wildcard") {
      const tp = plan.tp;
      plan.kind = tp && tp.moves.length ? "transfers" : "hold";
      plan.capId = tp ? tp.captain : null;
      plan.viceId = tp ? tp.vice : null;
      plan.formation = tp ? tp.formation || "" : "";
      plan.ids = ctx.squadIds;
    }
    plan.flags = flagList(ctx, plan.kind === "wildcard" ? plan.ids : ctx.squadIds);
  } catch (e) { plan.kind = "nodata"; plan.why.push("engine error: " + String(e && e.message ? e.message : e)); }
  return plan;
}

/* ------------------------------------------------------------------ hooks */

function useNow(live) {
  const [t, setT] = React.useState(nowISO());
  React.useEffect(function () {
    let mocked = false;
    try { mocked = !!(typeof window !== "undefined" && window.__NOW__); } catch (e) { mocked = false; }
    if (mocked) return undefined;
    // A tab can sleep across a deadline. Re-read the clock on resume, and wake at
    // the cut-off even when the previous minute tick was just before it.
    const deadlines = [];
    const add = function (iso) { const d = msOf(iso); if (d) deadlines.push(d); };
    if (live && Array.isArray(live.events)) live.events.forEach(function (e) { if (e) add(e.deadline_time); });
    if (live && live.draft && Array.isArray(live.draft.events)) live.draft.events.forEach(function (e) {
      if (e) { add(e.trades_time); add(e.waivers_time); add(e.deadline_time); }
    });
    const next = PRE && PRE.nextPlan;
    if (next) [next.classic, next.draft, next.redraft].forEach(function (part) { if (part) add(part.until); });
    let timer;
    const tick = function () {
      clearTimeout(timer);
      const iso = nowISO(), now = msOf(iso);
      setT(iso);
      let delay = 60000;
      deadlines.forEach(function (d) { if (d > now) delay = Math.min(delay, d - now); });
      timer = setTimeout(tick, delay);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    window.addEventListener("focus", tick);
    return function () {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
      window.removeEventListener("focus", tick);
    };
  }, [live]);
  return t;
}

function useBoot(live) {
  const [ready, setReady] = React.useState(false);
  const [state, setState] = React.useState(function () { return seedState(live); });
  const [ui, setUi] = React.useState({ mode: "simple", tab: "command", open: {}, reveals: {} });
  /* fresh: nothing was saved when the page opened. save: where the copy goes (storeMode) and why the last write of each
     key failed, if it did. */
  const [fresh, setFresh] = React.useState(false);
  const [save, setSave] = React.useState({ mode: storeMode, err: { ui: "", state: "" } });
  React.useEffect(function () {
    let dead = false;
    (async function () {
      const savedState = await store.get(STORE_KEYS.state);
      const savedUi = await store.get(STORE_KEYS.ui);
      if (dead) return;
      if (savedState) setState(sanitiseState(savedState));
      setFresh(!savedState);
      const base = sanitiseState(savedState || {}).ui;
      const u = savedUi && typeof savedUi === "object" ? savedUi : base;
      setUi({
        mode: u.mode === "full" ? "full" : "simple",
        tab: TABS.some(function (t) { return t.id === u.tab; }) ? u.tab : "command",
        open: u.open && typeof u.open === "object" ? u.open : {},
        reveals: u.reveals && typeof u.reveals === "object" ? u.reveals : {}
      });
      setReady(true);
    })();
    return function () { dead = true; };
  }, []);
  /* The result of each write lands here, in the order the writes were made (store.set queues them), so the note a manager
     sees is always about the latest change. A failed write is named; a later good one clears it. */
  const noted = React.useCallback(function (key, r) {
    setSave(function (s) {
      const why = r.ok ? "" : r.reason;
      if (s.mode === r.mode && s.err[key] === why) return s;   // nothing changed: no render
      const err = { ui: s.err.ui, state: s.err.state };
      err[key] = why;
      return { mode: r.mode, err: err };
    });
  }, []);
  React.useEffect(function () { if (ready) store.set(STORE_KEYS.ui, ui).then(function (r) { noted("ui", r); }); }, [ready, ui, noted]);
  React.useEffect(function () { if (ready) store.set(STORE_KEYS.state, state).then(function (r) { noted("state", r); }); }, [ready, state, noted]);
  return { ready: ready, state: state, setState: setState, ui: ui, setUi: setUi, fresh: fresh, save: save };
}

/* ------------------------------------------------------------------ components */

class Boundary extends React.Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err: err }; }
  componentDidCatch(err) { try { if (typeof console !== "undefined") console.error(err); } catch (e) { /* noop */ } }
  render() {
    if (this.state.err) {
      const m = String(this.state.err && this.state.err.message ? this.state.err.message : this.state.err).slice(0, 140);
      return React.createElement("div", { className: "boundary" },
        React.createElement("b", null, "This panel could not draw."),
        React.createElement("div", { className: "dim", style: { marginTop: "6px" } }, m),
        React.createElement("div", { className: "dim", style: { marginTop: "6px" } }, "Everything else still works. Open another tab, then come back."));
    }
    return this.props.children;
  }
}

/* Audit F-02 / F-03: wherever the app's own quick model shows a fifteen, a captain or a chip verdict, and the solved
   plan stands on the landing card (same test, landingPlanView), one line says what the plan of record is and that the
   figures below are a second opinion. With the plan set aside, nothing is added: the app's own model is the plan. */
function solvedChipsText(mc) {
  try {
    const CHIP = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
    const ws = mc && mc.PLAN && mc.PLAN.plan && Array.isArray(mc.PLAN.plan.weeks) ? mc.PLAN.plan.weeks : [];
    const xs = ws.filter(function (w) { return w && CHIP[w.chip]; }).map(function (w) { return CHIP[w.chip] + " GW" + w.gw; });
    return xs.length ? xs.join(", ") : "no chip before the chip stop";
  } catch (e) { return ""; }
}
/* 11 Dec 2026 (page review finding 3): the Plan tab's quick-model sections (Transfers, Captain) in a chip week. When the plan of
   record's first week plays a chip for the app's next gameweek, they say so and that what follows is without it (the wildcard
   week's note, generalised); a transfer week has no note. Read from PLAN.plan.weeks[0].chip, the field the app reads (E-241).
   Total on junk: null. */
function chipWeekNote(mc, gw) {
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    if (!isO(mc) || !isO(mc.PLAN) || !isO(mc.PRE) || mc.PRE.hash !== mc.PLAN.hash || !isO(mc.PLAN.plan) || !Array.isArray(mc.PLAN.plan.weeks) || !isO(mc.PLAN.plan.weeks[0])) return null;
    const w = mc.PLAN.plan.weeks[0], NAME = { freehit: "the Free Hit", wildcard: "Wildcard " + (Number(w.gw) <= 19 ? "1" : "2"), bboost: "the Bench Boost", "3xc": "the Triple Captain" };
    if (typeof w.chip !== "string" || !NAME[w.chip] || !(Number(w.gw) === Number(gw))) return null;
    const whole = w.chip === "freehit" || w.chip === "wildcard";
    return { chip: w.chip, gw: Number(w.gw), whole: whole, tx: "The plan plays " + NAME[w.chip] + " this week. These are the moves without it.",
      cap: "The plan plays " + NAME[w.chip] + " this week" + (whole ? ", so its captain is picked from that fifteen (the solved panel above)" : "") + ". This table is the eleven you own today, without it." };
  } catch (e) { return null; }
}
function SolvedNote(props) {
  const lv = landingPlanView(props.mc, props.ctx, { locked: !!(props.reveals || {})["wc-lock"], overrides: overrideCount(props.ctx) });
  if (lv.state !== "solved") return null;
  return (
    <div className="note" data-testid={"solved-note-" + (props.where || "x")}>
      <span className="tag tag-s">Classic</span> {"The solved plan: " + solvedChipsText(props.mc) + "; GW" + lv.gw + " captain " + lv.cap + ", vice " + lv.vice + ". " + (props.text || "What follows is the app's own quick model, a second opinion; where it disagrees, the solved plan stands.")}
    </div>
  );
}

function Section(props) {
  const open = !!props.open;
  return (
    <div className="section" data-section={props.id} data-game={props.game ? String(props.game).toLowerCase() : undefined}>
      <button className="sec-h" data-testid={"sec-" + (props.id === undefined || props.id === null ? "?" : props.id)} aria-expanded={open ? "true" : "false"}
        onClick={function () { props.onToggle(props.id); }}>
        <span>{props.title}{props.game ? <span className="tag tag-s sec-game">{props.game}</span> : null}</span>
        <ChevronRight className="cv" aria-hidden="true" />
      </button>
      <div className="sec-b" hidden={!open}>{open ? props.children : null}</div>
    </div>
  );
}

function Reveal(props) {
  const open = !!props.open;
  return (
    <div className="reveal-w">
      <button className="reveal" data-testid={"rev-" + (props.id === undefined || props.id === null ? "?" : props.id)} aria-expanded={open ? "true" : "false"}
        onClick={function () { props.onToggle(props.id); }}>
        <span className="tri" aria-hidden="true">▸</span>
        <span>{props.label}</span>
      </button>
      <div className="reveal-b" hidden={!open}>{open ? props.children : null}</div>
    </div>
  );
}

function Tier(props) { return <span className="tier">{props.k}</span>; }

/* D3: while the entry's picks and the saved fifteen differ, every panel that would
   recommend something shows this instead. */
function BlockNote(props) {
  const ctx = props.ctx;
  const add = (ctx.block.added || []).map(function (id) { return nameOf(ctx, id); }).join(", ") || "none";
  const rem = (ctx.block.removed || []).map(function (id) { return nameOf(ctx, id); }).join(", ") || "none";
  return (
    <div className="block">
      <div className="panel-v">The entry's picks and the saved fifteen differ. In the API: {add}. Saved: {rem}.</div>
      {props.onConfirm ? <button className="btn btn-go" data-testid={"confirm-" + props.where} onClick={props.onConfirm}>Confirm the API squad</button> : null}
      <div className="dim">Nothing is recommended until they match. Matching is on element id, never on name.</div>
    </div>
  );
}

function Guard(props) {
  if (props.ctx.block && props.ctx.block.block) return <BlockNote ctx={props.ctx} onConfirm={props.onConfirm} where={props.where} />;
  return props.children;
}

function Row(props) {
  return <div className={"row" + (props.head ? " row-h" : "")} style={{ gridTemplateColumns: props.cols }}>{props.children}</div>;
}

function KV(props) {
  return (
    <div className="kv">
      <span className="k">{props.k}</span>
      <span className={"v" + (props.tone ? " " + props.tone : "")}>{props.v}</span>
    </div>
  );
}

function Meter(props) {
  const p = Math.max(0, Math.min(100, Number(props.pct) || 0));
  return <div className="meter" role="img" aria-label={props.label}><i style={{ width: p + "%" }} /></div>;
}

/* ------------------------------------------------------------------ v110 §5 D1 · Today: the landing card

   The landing card ports the kit's vToday instruction (the kit's ui.js 70–132). It reads the solved plan
   (PLAN, written by pipeline/plan.cjs) and the Draft claims sheet built with it (PRE.claims), and says what to do in
   under 100 words (v110 §1.6). Laws it holds (fpl/CLAUDE.md Part N, v110 §1, §6, §7):
   · the solved instruction replaces the app's own only when PLAN.plan exists and PLAN.hash equals PRE.hash, its first
     week is the snapshot's next gameweek and that deadline is still ahead; the wildcard lock or a match price typed on
     the Odds tab (settings the plan was not solved on) sets it aside, and one line says why;
   · a flagged player is never recommended (C1 rule 2): a flag in the latest snapshot on anyone the solved week buys,
     captains or vices sets the plan aside and the app's own search, which leaves him out, answers — the line saying
     why never names him;
   · free transfers, hits and bank are PLAN.replay's, never the solver's own week fields (§6, C3);
   · Classic and Draft sit in their own labelled panels, and no figure of one is added to, netted against or compared
     with the other (§1.1, N3);
   · every league-table figure is read from the table when the card draws, never written as prose (§1.7, §7.6, E-122).
   The helpers are total: junk in any slot gives an empty answer, never a throw. */

/* SAST (UTC+2 all year) with the day and the date written out, for a time that can be a week or more away. */
function sastDate(iso) {
  const t = typeof iso === "string" ? Date.parse(iso) : NaN;
  if (!isFinite(t)) return "";
  const d = new Date(t + 2 * 3600000);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return days[d.getUTCDay()] + " " + d.getUTCDate() + " " + mons[d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
}
function ordinalOf(n) {
  const v = Number(n);
  if (!isFinite(v) || v < 1 || v !== Math.trunc(v) || v > 1e6) return "";
  const m = v % 100;
  return v + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[v % 10] || "th");
}
/* How many match prices the manager has typed on the Odds tab (state.market, carried into ctx.state by buildCtx). */
function overrideCount(ctx) {
  try {
    const m = ctx && ctx.state && ctx.state.market && typeof ctx.state.market === "object" && !Array.isArray(ctx.state.market) ? ctx.state.market : {};
    return Object.keys(m).reduce(function (s, g) { return s + (m[g] && typeof m[g] === "object" ? Object.keys(m[g]).length : 0); }, 0);
  } catch (e) { return 0; }
}

/* The Draft league table as copy, read from MC.draft.standings when the card draws (E-122: "seven points off the lead"
   was once typed when the gap was eight). Gaps are in league points; the leader is the table's own rank 1. */
function draftTableView(MC) {
  const view = { rank: "", of: "", tail: "", key: "", row: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(MC) || !isO(MC.draft) || !Array.isArray(MC.draft.standings)) return view;
    const st = MC.draft.standings.filter(function (s) { return isO(s) && fin(s.rank) && fin(s.pts) && typeof s.name === "string"; });
    const me = st.filter(function (s) { return s.name === MC.draft.me; })[0];
    if (!me || !ordinalOf(me.rank)) return view;
    const byRank = st.slice().sort(function (a, b) { return a.rank - b.rank || b.pts - a.pts; });
    let tail;
    if (me.rank === 1) {
      const second = byRank.filter(function (s) { return s !== me; })[0], clear = second ? me.pts - second.pts : 0;
      tail = "top of the table" + (clear > 0 ? ", " + clear + " clear" : ", level on league points");
    } else {
      const behind = byRank[0].pts - me.pts;
      tail = behind <= 0 ? "level with the leader" : behind + " off the lead";
    }
    view.rank = ordinalOf(me.rank); view.of = String(st.length); view.tail = tail;
    view.key = view.rank + " of " + view.of + ", " + tail;
    view.row = view.rank + " of " + view.of + " on " + me.pts + " league point" + (me.pts === 1 ? "" : "s") + ", " + tail;
  } catch (e) { return { rank: "", of: "", tail: "", key: "", row: "" }; }
  return view;
}

/* The Draft half of the landing and of the checklist: the claims sheet's state (the Draft tab's own, draftTabView, so the
   two never disagree), its count, the first claim, the value if every first choice lands and under the stress test, and
   the settle time. now is ctx.now in ms; overrides is overrideCount(ctx). */
function draftClaimsView(mc, now, overrides) {
  const view = { state: "absent", count: 0, first: "", line: "", wv: "", wvDate: "", act: "", what: "", due: "", why: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const sgn = function (x) { return (x >= 0 ? "+" : "−") + (Math.round(Math.abs(x) * 10) / 10).toFixed(1); };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.MC.gw) || !isO(mc.MC.draft)) return view;
    const dv = draftTabView(mc, now, overrides);
    const next = Number(mc.MC.gw.next);
    const evs = isO(mc.MC.draft.events) ? mc.MC.draft.events : {}, ev = isO(evs[String(next)]) ? evs[String(next)] : {};
    view.wv = sastText(typeof ev.wv === "string" ? ev.wv : "");
    view.wvDate = sastDate(ev.wv);
    view.state = dv.claims.state;
    const C = isO(mc.PRE) && isO(mc.PRE.claims) ? mc.PRE.claims : {};
    const lines = Array.isArray(dv.claims.lines) ? dv.claims.lines : [];
    if (view.state === "signnow" || view.state === "nextonly") {
      // E-203: after the waiver run the landing counts the signings that can be made now, and the claims that wait; once the
      // deadline passes only the claims are left (the pre-ship review, 21 Nov 2026). The total is said to be a total.
      const sl = Array.isArray(dv.claims.signLines) ? dv.claims.signLines : [], nl = Array.isArray(dv.claims.nextLines) ? dv.claims.nextLines : [];
      const k = nl.length;
      view.count = view.state === "signnow" ? sl.length : 0;
      view.first = view.state === "signnow" && sl.length ? sl[0].add + " for " + sl[0].drop : "";
      view.nextCount = k;
      view.nextFirst = k ? nl[0].add + " for " + nl[0].drop : "";
      view.nextAt = dv.claims.nextAt || "";
      // first sight (30 Nov 2026): the instruction itself, in verbs, for the landing
      view.what = view.state === "signnow" && sl.length ? "Draft " + (sl.length === 1 ? "signing" : "signings") : k ? (k === 1 ? "Draft claim" : k + " Draft claims") : "";
      view.act = view.state === "signnow" && sl.length
        ? "Sign " + sl[0].add + ", drop " + sl[0].drop + (sl.length > 1 ? "; then " + (sl.length - 1) + " more on the Draft tab" : "") +
          (k ? "; then claim " + nl[0].add + " for " + nl[0].drop + (k > 1 ? " and " + (k - 1) + " more" : "") + " before the waiver run " + (dv.claims.nextAt || "") + " SAST" : "") + "."
        : k ? "Claim " + nl[0].add + ", drop " + nl[0].drop + (k > 1 ? "; then " + (k - 1) + " more on the Draft tab" : "") + ", before the waiver run " + (dv.claims.nextAt || "") + "." : "";
      // the review of 30 Nov (E-215 in the sign-now phase): the figures go to the Why reveal here too, and a claim for the next
      // waiver run carries that run's time as its due time
      view.why = view.state === "signnow" && sl.length && fin(dv.claims.gainAll) ? "Draft: " + (sl.length === 1 ? "the signing is" : "the " + sl.length + " signings are") + " worth " + sgn(dv.claims.gainAll) + " Draft points to " + (dv.toHz || "the re-draft") + "." : "";
      if (!(view.state === "signnow" && sl.length) && k && typeof dv.claims.nextIso === "string") view.due = dv.claims.nextIso;
      view.line = view.state === "nextonly"
        ? (k ? k + (k === 1 ? " Draft claim" : " Draft claims") + " to lodge before the waiver run " + dv.claims.nextAt + " SAST, first " + view.nextFirst + "." : "")
        : (sl.length
          ? sl.length + " to sign now, first " + view.first + " (" + sl[0].gain + ")" +
            (fin(dv.claims.gainAll) ? (sl.length > 1 ? "; together " : ": ") + sgn(dv.claims.gainAll) + " Draft points to " + (dv.toHz || "the re-draft") + "." : ".")
          : (dv.claims.signNone || "Nothing to sign now.")) +
          (k && dv.claims.nextAt ? " " + k + (k === 1 ? " claim waits" : " claims wait") + " for the waiver run " + dv.claims.nextAt + " SAST." : "");
    } else if (view.state === "sheet" && lines.length) {
      const all = fin(C.valueAll) ? C.valueAll : C.allFirst;
      view.count = lines.length;
      view.first = lines[0].add + " for " + lines[0].drop;
      const expd = fin(C.meanValue) && fin(C.valueNow) ? C.meanValue - C.valueNow : null, chance = lines[0].chance && lines[0].chance !== "—" ? lines[0].chance : "";
      view.what = lines.length === 1 ? "Draft claim" : lines.length + " Draft claims";
      view.act = "Claim " + lines[0].add + ", drop " + lines[0].drop + (lines.length > 1 ? "; then " + (lines.length - 1) + " more, in the Draft tab's order" : "") + ".";
      // the critics' fix (30 Nov 2026): the figures stay off the instruction and go to the Why reveal, as a Draft sentence of its own
      // E-225: a week-first sheet says what the claims do to this gameweek first, the line the Draft tab prints
      const wkL = typeof dv.claims.weekLine === "string" ? dv.claims.weekLine : "";
      view.why = "Draft: " + lines.length + (lines.length === 1 ? " claim" : " claims") + "; " + (lines.length === 1 ? "it" : "the first") + (!chance ? " has no landing chance in this build" : lines[0].chanceKind === "rule" ? " is certain by rule (you pick first and it is first on your list)" : lines[0].chanceKind === "model" ? " lands in " + chance + " of simulated waiver runs"
          : lines[0].chanceDen ? " lands about " + lines[0].chanceNum + " times in " + lines[0].chanceDen + " on the record of lodged claims" : " lands about " + chance + " of the time on the record of lodged claims") +
        (wkL ? ". " + wkL.replace(/\.$/, "") + (expd !== null ? "; to " + (dv.toHz || "the re-draft") + " the claims are worth " + sgn(expd) + " Draft points on average" : "")
          : (expd !== null ? ", and " + (lines.length === 1 ? "it is" : "the claims are") + " worth " + sgn(expd) + " Draft points on average" : "") +
        (fin(all) && fin(C.valueNow) ? " (" + sgn(all - C.valueNow) + " if every first choice lands" + (fin(C.valueStress) ? ", " + sgn(C.valueStress - C.valueNow) + " under the stress test" : "") + ")" : "")) + ".";
      view.due = typeof ev.wv === "string" ? ev.wv : "";
      view.line = lines.length + (lines.length === 1 ? " claim" : " claims") + ", first " + view.first +
        (wkL ? ": " + wkL
          : (fin(all) && fin(C.valueNow) ? ": " + sgn(all - C.valueNow) + " Draft points if every first choice lands" : "") +
        (fin(C.valueStress) && fin(C.valueNow) ? ", " + sgn(C.valueStress - C.valueNow) + " under the stress test." : ".")) +
        (view.wv ? " Waivers settle " + view.wv + " SAST." : "");
    } else if (view.state === "stale") {
      view.line = "Waivers " + (view.wv ? "settled " + view.wv + " SAST" : "have settled") + ": sign any free agent still worth it before the deadline.";
    } else if (view.state === "hidden") {
      view.line = "The claims sheet is hidden while a match price is overridden on the Odds tab.";
    } else if (view.state === "none") {
      // the fix of 30 Nov 2026: a week-first sheet with no line says so, in the Draft tab's words
      view.line = "No Draft claim to lodge: no fit player in the waiver pool raises GW" + next + "'s best eleven.";
    } else {
      view.state = "absent";
      view.line = "No claims sheet in this build; the Draft tab has the app's own search.";
    }
  } catch (e) { return { state: "absent", count: 0, first: "", line: "", wv: "", wvDate: "" }; }
  return view;
}

/* What the landing shows. state is "solved" (the plan's instruction), "aside" (a solved plan exists but something it was
   not solved on is in play: note says what, and the app's own card answers) or "none" (no solved plan at all, so the
   app's own card stands with nothing added). setting is { locked, overrides }. */
/* First sight (30 Nov 2026): a flag's status letter in words, for the landing's sales and the Flags reveal. */
function flagWord(st) {
  return ({ i: "injured", s: "suspended", d: "doubtful", u: "unavailable", n: "not available" })[st] || (typeof st === "string" && st ? st : "flagged");
}

/* First sight (30 Nov 2026): the standing line under the landing card. While the current gameweek is in play the history
   row and the game's average are partial, so the line says "so far" and reads the live entry's points; once the week is
   finished it reports the finished row against the final average. */
function standingText(ctx) {
  try {
    const live = ctx && ctx.live && typeof ctx.live === "object" ? ctx.live : {};
    const e = live.entry && typeof live.entry === "object" ? live.entry : null;
    const cur = Number(ctx.currentEvent);
    const ev = (Array.isArray(ctx.events) ? ctx.events : []).filter(function (x) { return x && Number(x.id) === cur; })[0] || null;
    const hist = live.history && Array.isArray(live.history.current) ? live.history.current : [];
    const row = hist.filter(function (r) { return r && Number(r.event) === cur; })[0] || null;
    const head = "Classic: rank " + grp(e ? e.summary_overall_rank : NaN) + ", " + (e && isFinite(Number(e.summary_overall_points)) ? Number(e.summary_overall_points) : "—") + " points.";
    if (!cur || !ev) return head;
    const avg = isFinite(Number(ev.average_entry_score)) ? Number(ev.average_entry_score) : null;
    if (ev.finished !== true) {
      const so = e && Number(e.current_event) === cur && isFinite(Number(e.summary_event_points)) ? Number(e.summary_event_points) : null;
      return head + " GW" + cur + " so far: " + (so === null ? "—" : so) + (avg === null ? "" : ", average so far " + avg) + " (in play, not final).";
    }
    const pts = row && isFinite(Number(row.points)) ? Number(row.points) : e && Number(e.current_event) === cur && isFinite(Number(e.summary_event_points)) ? Number(e.summary_event_points) : null;
    return head + " GW" + cur + " scored " + (pts === null ? "—" : pts) + (avg === null ? "." : " against an average of " + avg + ".");
  } catch (err) { return ""; }
}

/* First sight (30 Nov 2026): the December race (pipeline/december.cjs, folded into PRE by precompute.cjs). Each Classic
   league's December (GW13-18 points only) simulated on shared draws with the plan of record against every rival, held
   and with rival chips counted; the Draft's six head-to-heads apart (never added to Classic). Shown only when PRE was
   made on this plan (one hash). */
function decemberView(mc) {
  const out = { ok: false, month: "", span: "", whole: "", lead: "", played: "", draws: 0, mine: null, planEp: null, rows: [], draft: [], wins: null, chipsNote: "", levers: [], cal: false, calBasis: "", lever: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || typeof mc.PRE.hash !== "string" || mc.PRE.hash !== mc.PLAN.hash) return out;
    const D = mc.PRE.december;
    if (!isO(D) || D.ok !== true || !isO(D.month) || !Array.isArray(D.leagues)) return out;
    const pc = function (x) { return fin(x) ? Math.round(x * 100) : null; };
    const gws = Array.isArray(D.gws) && D.gws.length ? D.gws : [D.month.start, D.month.stop];
    out.month = String(D.month.name || "The month"); out.span = "GW" + gws[0] + "–" + gws[gws.length - 1]; out.draws = fin(D.draws) ? D.draws : 0;
    out.played = gws[0] > D.month.start ? "GW" + D.month.start + (gws[0] - 1 > D.month.start ? "–" + (gws[0] - 1) : "") : "";
    out.mine = isO(D.me) && fin(D.me.mean) ? Math.round(D.me.mean) : null;
    // E-239 (B): the chips the plan plays in the race's weeks (the block's own list, else the plan's weeks inside them), never a fixed pair
    const myChips = isO(D.me) && Array.isArray(D.me.chips) ? pathChipsOf(D.me.chips) : pathChipsOf((isO(mc.PLAN.plan) && Array.isArray(mc.PLAN.plan.weeks) ? mc.PLAN.plan.weeks : []).filter(function (w) { return w && gws.indexOf(w.gw) >= 0; }));
    out.lever = "The levers that are yours: the captain each week (a shared captain protects, a different one swings)" + (myChips.length
      ? ", owning the players few rivals own, and playing the " + andList(myChips.map(function (c) { return c.name; })) + " in the " + (myChips.length === 1 ? "week" : "weeks") + " the plan names."
      : " and owning the players few rivals own.");
    out.planEp = isO(D.me) && fin(D.me.planEp) ? Math.round(D.me.planEp) : null;
    /* E-239 (D, finding 29): pipeline/december.cjs adds the month's played weeks (D.banked) to every side, and D.me.mean carries
       them: the lead says so ("banked for every side, yours N"), names the simulated weeks apart, and the title spans the whole
       month counted. It said "Points in GW15-18 only ... GW13-14, already played, is not counted for anyone", the opposite. */
    const bankedW = Array.isArray(D.banked) ? D.banked.filter(fin) : [];
    const myBank = isO(D.me) && fin(D.me.banked) ? Math.round(D.me.banked) : null;
    out.whole = bankedW.length ? "GW" + Math.min.apply(null, bankedW) + "–" + gws[gws.length - 1] : out.span;
    out.lead = bankedW.length && myBank !== null
      ? out.month + " points, " + out.whole + ": " + (bankedW.length === 1 ? "GW" + bankedW[0] + " is" : "GW" + Math.min.apply(null, bankedW) + "–" + Math.max.apply(null, bankedW) + " are") + " banked for every side (yours " + myBank + "), " + out.span + " simulated, " + grp(out.draws) + " runs. Your plan: about " + out.mine + " points if it scores its full forecast."
      : "Points in " + out.span + " only, " + grp(out.draws) + " simulated runs of the month. Your plan: about " + out.mine + " points if it scores its full forecast.";
    /* E-229: a first-place chance as drawn assumes the plan scores its full forecast and that every side's simulated
       spread is right. On the record neither holds, so the pipeline writes a calibrated chance beside each (firstCal: the
       spread widened by the measured factor, the plan's level averaged over a stated judgment, with the range that judgment
       gives). That is the figure printed; the drawn one stays, named, behind the reveal. One table never mixes the two: the
       calibrated figures print only when every league carries a sound one. */
    const calOf = function (S) {
      const c = isO(S) ? S.firstCal : null;
      // no chance prints 0% or 100% (N5): each figure is held to 1..99
      const cl = function (x) { return Math.min(99, Math.max(1, Math.round(x * 100))); };
      return isO(c) && fin(c.p) && fin(c.lo) && fin(c.hi) && c.p >= 0 && c.p <= 1 && c.lo >= 0 && c.hi <= 1 && c.lo <= c.hi ? { p: cl(c.p), lo: cl(c.lo), hi: cl(c.hi) } : null;
    };
    D.leagues.forEach(function (L) {
      if (!isO(L) || !isO(L.held) || !isO(L.chips)) return;
      const tb = isO(L.chips.toBeat) ? L.chips.toBeat : isO(L.held.toBeat) ? L.held.toBeat : null;
      out.rows.push({ id: L.id, name: String(L.name || ""), held: pc(L.held.first), chips: pc(L.chips.first), heldCal: calOf(L.held), chipsCal: calOf(L.chips),
        per4: isO(L.held.firstCal) && fin(L.held.firstCal.per4) ? Math.abs(Math.round(L.held.firstCal.per4)) : null, rival: tb ? String(tb.name || "") : "—",
        rivalMean: tb && fin(tb.mean) ? Math.round(tb.mean) : null, rivals: fin(L.rivals) ? L.rivals : 0, unread: fin(L.missing) ? L.missing : 0,
        cap: isO(L.captain) ? L.captain.name + " (" + L.captain.sharedBy + " of " + L.captain.of + " rivals captain him too)" : "",
        diffs: Array.isArray(L.differentials) ? L.differentials.slice(0, 4).map(function (d) { return d.name + " " + d.own + "%"; }) : [] });
    });
    out.cal = out.rows.length > 0 && out.rows.every(function (r) { return r.held !== null && r.chips !== null && !!r.heldCal && !!r.chipsCal; });
    const L0 = out.cal ? D.leagues.filter(function (L) { return isO(L) && isO(L.held) && isO(L.chips); })[0] : null;
    // the basis, from the block's own numbers (the level judgment and the spread factor), never a figure written here
    const c0 = L0 ? L0.held.firstCal : null, pr = c0 && isO(c0.prior) ? c0.prior : null;
    out.calBasis = pr && fin(pr.mean) && fin(pr.sd) && pr.mean > 0 && pr.mean <= 1.5 && pr.sd > 0 && fin(c0.k) && c0.k >= 1
      ? "Your plan's level is a judgment, not a fit: taken as " + pr.mean + " of its forecast, give or take " + pr.sd + ", because its record so far is below forecast. Every side's spread is widened by " + c0.k +
        ", the measured factor. Rivals are kept at their full forecast." : "";
    const p4 = out.cal ? out.rows.map(function (r) { return r.per4; }).filter(function (x) { return x !== null; }) : [];
    out.per4 = p4.length === out.rows.length && p4.length ? { lo: Math.min.apply(null, p4), hi: Math.max.apply(null, p4) } : null;
    const A = isO(D.assumptions) ? D.assumptions : {};
    out.chipsNote = "Second column: each rival also plays his remaining Bench Boost and Triple Captain in his best weeks, makes " + (fin(A.transferPerWeek) ? A.transferPerWeek : 1) +
      " good transfer a week" + (fin(A.freeHitGain) ? ", and gains " + A.freeHitGain + " from a Free Hit" : "") + (fin(A.wildcardGainPerWeek) ? " and " + A.wildcardGainPerWeek + " a week from a Wildcard" : "") + ", the plan's own chip values.";
    if (isO(D.draft) && Array.isArray(D.draft.matches)) {
      D.draft.matches.forEach(function (m) { if (isO(m) && fin(m.gw)) out.draft.push({ gw: m.gw, opp: String(m.opp || ""), win: m.ok ? pc(m.win) : null, me: fin(m.me) ? Math.round(m.me) : null, them: fin(m.them) ? Math.round(m.them) : null }); });
      out.wins = fin(D.draft.expectedWins) ? D.draft.expectedWins : null;
    }
    out.ok = out.rows.length > 0;
  } catch (e) { out.ok = false; }
  return out;
}

/* First sight (30 Nov 2026): the full-season view of the first wildcard (pipeline/season_ep.cjs, then season.py: the
   rest of the season solved by solve.classic from where each path leaves the squad after GW19). Shown only when PRE
   carries it for this plan (precompute.cjs folds it only on a matching hash). */
/* E-222 (the audit of 30 Nov 2026, wf_ecaaa400-0b9, each finding confirmed by two skeptics). C1 rule 2 is a hard gate
   (master prompt, rule 4): the armband goes to the eleven's best attacker (MID or FWD) on expected points, never to a
   flagged player. The solver's armband is the eleven's highest expected points in any position (solve.classic, untouched),
   so in GW19 it named Gabriel, a defender, by 0.02. c1Arm applies the gate to one eleven. c1PlanArmbands puts every planned
   week of every path through it once, as the app loads, so every panel names the same armband. A week where the armband
   moves keeps c1 = { from, give }: the solver's pick, and the points the gate gives up on paper, said beside it. The
   solver's figures stay as solved. A week the manager fixed himself is his and is left alone. */
function c1Arm(xi, gw, E) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!Array.isArray(xi) || !isO(E) || !isO(E.P) || typeof E.ep !== "function") return { cap: null, vice: null, ep: function () { return 0; } };
  const ok = function (id) { return isO(E.P[id]) && E.P[id].st === "a"; };
  const ep = function (id) { try { const v = Number(E.ep(E.P[id], gw)); return isFinite(v) ? v : 0; } catch (e) { return 0; } };
  const by = function (a, b) { return ep(b) - ep(a); };
  const att = xi.filter(function (id) { return ok(id) && (E.P[id].p === 3 || E.P[id].p === 4); }).sort(by);
  const cap = att.length ? att[0] : (xi.filter(ok).sort(by)[0] || xi.slice().sort(by)[0]);
  const rest = xi.filter(function (id) { return id !== cap; });
  const vice = rest.filter(ok).sort(by)[0] || rest.slice().sort(by)[0];
  return { cap: cap, vice: vice, ep: ep };
}
function c1PlanArmbands(PLAN, E) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  try {
    if (!isO(PLAN)) return null;
    if (!isO(E) || !isO(E.P) || typeof E.ep !== "function") return PLAN;
    const out = JSON.parse(JSON.stringify(PLAN));
    const FX = isO(out.plan) && isO(out.plan.fixedWeek) && fin(out.plan.fixedWeek.gw) ? out.plan.fixedWeek : null;
    const gate = function (w) {
      if (!isO(w) || !fin(w.gw) || !Array.isArray(w.xi) || w.xi.length !== 11) return;
      if (FX && w.gw >= FX.gw && w.gw <= (fin(FX.lastGw) ? FX.lastGw : FX.gw)) return;
      if (!w.xi.every(function (id) { return isO(E.P[id]); })) return;
      const a = c1Arm(w.xi, w.gw, E);
      if (fin(w.cap) && a.cap !== w.cap) w.c1 = { from: w.cap, give: Math.round((a.ep(w.cap) - a.ep(a.cap)) * (w.chip === "3xc" ? 2 : 1) * 100) / 100 };
      w.cap = a.cap; w.vice = a.vice;
    };
    const path = function (p) { if (isO(p) && Array.isArray(p.weeks)) p.weeks.forEach(gate); };
    path(out.plan); path(out.noWildcard); path(out.undecayed);
    if (isO(out.timing)) {
      ["now", "later", "never", "latest", "nowFh", "bbNow"].forEach(function (k) { path(out.timing[k]); });
      if (isO(out.timing.freehit)) path(out.timing.freehit.best);
    }
    if (isO(out.horizons) && Array.isArray(out.horizons.candidates)) out.horizons.candidates.forEach(function (c) { if (isO(c)) gate(c.first); });
    if (Array.isArray(out.freeHit)) out.freeHit.forEach(gate);
    return out;
  } catch (e) { return isO(PLAN) ? PLAN : null; }
}
/* E-221/E-222: the lineup a planned week prints. As stored, except the Bench Boost week, whose eleven is the best legal
   eleven of its fifteen (E.bestXI), the one to set if the chip is not played; the armband through c1Arm. A week the manager
   fixed himself (FX, plan.fixedWeek) is printed as he set it. */
function weekLineup(x, E, FX) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const fin = function (v) { return typeof v === "number" && isFinite(v); };
  if (!isO(x)) return { xi: [], bench: [], gk2: [], cap: null, vice: null, fixed: false };
  const out = { xi: Array.isArray(x.xi) ? x.xi.slice() : [], bench: Array.isArray(x.bench) ? x.bench.slice() : [], gk2: fin(x.gk2) ? [x.gk2] : [], cap: x.cap, vice: x.vice, fixed: false };
  const g = Number(x.gw);
  if (isO(FX) && fin(FX.gw) && g >= FX.gw && g <= (fin(FX.lastGw) ? FX.lastGw : FX.gw)) { out.fixed = true; return out; }
  // E-236: the plan's first week after a Solio Analytics tie-break (solioPlanArmbands) prints the tie-broken lineup
  if (isO(x.tb) && Array.isArray(x.tb.xi) && x.tb.xi.length === 11) return { xi: x.tb.xi.slice(), bench: (x.tb.bench || []).slice(), gk2: (x.tb.gk2 || []).slice(), cap: x.tb.cap, vice: x.tb.vice, fixed: false, tb: true };
  if (out.xi.length !== 11 || !isO(E) || !isO(E.P) || typeof E.ep !== "function") return out;
  if (x.chip === "bboost" && typeof E.bestXI === "function") {
    try {
      const b = E.bestXI(out.xi.concat(out.bench, out.gk2).map(function (id) { return E.P[id]; }).filter(isO), g);
      if (isO(b) && Array.isArray(b.xi) && b.xi.length === 11) {
        out.xi = b.xi.map(function (p) { return p.id; }); out.bench = (b.bench || []).map(function (p) { return p.id; }); out.gk2 = isO(b.benchGk) ? [b.benchGk.id] : [];
      }
    } catch (e) { /* the stored split stands */ }
  }
  if (out.xi.every(function (id) { return isO(E.P[id]); })) { const a = c1Arm(out.xi, g, E); out.cap = a.cap; out.vice = a.vice; }
  return out;
}
/* E-222 (CLS-NOW-1): the as-is elevens rank on the plan's own expected points (the ported engine) when the block carries
   it, so the Squad and Plan tabs never start different keepers from the same two players; the bench is in expected-points
   order with the keeper last, and the Classic armband passes c1Arm. engine.js stays the fallback. */
function asIsMc(ids, mc, classic) {
  try {
    if (!mc || !mc.E || typeof mc.E.bestXI !== "function" || !mc.MC || !mc.MC.gw || !isFinite(mc.MC.gw.next)) return null;
    const objs = ids.map(function (id) { return mc.E.P[id]; });
    if (objs.length !== 15 || objs.some(function (p) { return !p; })) return null;
    const g = mc.MC.gw.next, b = mc.E.bestXI(objs, g);
    if (!b || !Array.isArray(b.xi) || b.xi.length !== 11) return null;
    const xi0 = b.xi.map(function (p) { return p.id; }), bench0 = (b.bench || []).map(function (p) { return p.id; }), gk20 = b.benchGk ? [b.benchGk.id] : [];
    const a = classic ? c1Arm(xi0, g, mc.E) : { cap: null, vice: null };
    // E-236: the as-is lineup after any Solio Analytics tie-break on this fifteen (looked up by solioKey; otherwise unchanged)
    const T = solioFieldLine(mc, classic ? "classic" : "draft", "asis", g, "-", ids, { xi: xi0, bench: bench0, gk2: gk20, cap: a.cap, vice: a.vice });
    const xi = T.xi, bench = T.bench, gk2 = T.gk2;
    const form = T.xi === xi0 ? String(b.form || "") : [2, 3, 4].map(function (k) { return xi.filter(function (id) { return mc.E.P[id] && mc.E.P[id].p === k; }).length; }).join("-");
    return { ok: true, formation: form, xi: xi, bench: classic ? bench : bench.concat(gk2), gk2: gk2, cap: T.cap, vice: T.vice, gw: g, model: "plan" };
  } catch (e) { return null; }
}

/* E-236 (5 Dec 2026, the manager's ask: "Incorporate to improve starting with GW15", Solio Analytics as a second view and a
   tie-break, public feed only). PRE.solio carries the copy, its record and the one result of pipeline/solio.cjs tieBreaks (made
   identically by weekly.cjs and precompute.cjs). Every printed coming-gameweek eleven and armband looks its lineup up by
   solioKey (a byte-equal copy of the pipeline's) and prints the tie-broken final only when it is the same fifteen; otherwise
   what it printed before. The plan's figures stay as solved and data/plan.json is never edited. */
function solioKey(game, src, gw, chip, ids) { var t = function (v) { return typeof v === "string" || (typeof v === "number" && isFinite(v)) ? String(v) : "?"; }; return t(game) + ":" + t(src) + ":" + t(gw) + ":" + (chip ? t(chip) : "-") + ":" + (Array.isArray(ids) ? ids : []).map(function (x) { return typeof x === "number" ? x : typeof x === "string" ? Number(x) : NaN; }).filter(Number.isFinite).sort(function (a, b) { return a - b; }).join(","); }
function solioOk(mc) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  try { return isO(mc) && isO(mc.PRE) && isO(mc.PLAN) && isO(mc.PRE.solio) && mc.PRE.solio.ok === true && typeof mc.PRE.hash === "string" && mc.PRE.hash === mc.PLAN.hash && isO(mc.PRE.solio.tieBreaks); } catch (e) { return false; }
}
function solioSamePerm(final, ids) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!isO(final) || !Array.isArray(final.xi) || final.xi.length !== 11 || !Array.isArray(ids)) return false;
  const s = function (a) { return a.map(Number).filter(Number.isFinite).sort(function (x, y) { return x - y; }); };
  const a = s([].concat(final.xi, Array.isArray(final.bench) ? final.bench : [], Array.isArray(final.gk2) ? final.gk2 : [])), b = s(ids);
  return a.length === b.length && a.every(function (x, i) { return x === b[i]; });
}
function solioFieldLine(mc, game, src, gw, chip, ids15, base) {
  try {
    if (!solioOk(mc)) return base;
    const TB = mc.PRE.solio.tieBreaks;
    if (TB.usable !== true || TB.gw !== gw || !TB[game] || !Array.isArray(TB[game].lineups)) return base;
    const k = solioKey(game, src, gw, chip, ids15), L = TB[game].lineups.filter(function (x) { return x && x.key === k; })[0];
    if (!L || !solioSamePerm(L.final, ids15)) return base;
    const F = L.final;
    return { xi: F.xi.slice(), bench: (F.bench || []).slice(), gk2: (F.gk2 || []).slice(), cap: F.cap === undefined ? null : F.cap, vice: F.vice === undefined ? null : F.vice };
  } catch (e) { return base; }
}
/* the plan's first week only (E-236 A3): never a timing, free-hit or horizon path */
function solioPlanArmbands(PLAN, PRE) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  try {
    /* E-249 (16 Dec 2026): no plan in, no plan out, as c1PlanArmbands answers. It used to hand back whatever it was given,
       so a bare NaN came back as NaN (the fuzz suite's P05). Its one caller passes c1PlanArmbands' result: a plan or null. */
    if (!isO(PLAN)) return null;
    if (!isO(PRE) || !isO(PRE.solio) || PRE.solio.ok !== true || PRE.hash !== PLAN.hash) return PLAN;
    const TB = PRE.solio.tieBreaks;
    if (!isO(TB) || TB.usable !== true || !isO(TB.classic) || !Array.isArray(TB.classic.lineups)) return PLAN;
    const w0 = isO(PLAN.plan) && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks[0] : null;
    if (!isO(w0) || w0.gw !== TB.gw || !Array.isArray(w0.xi) || w0.xi.length !== 11) return PLAN;
    const FX = isO(PLAN.plan.fixedWeek) && fin(PLAN.plan.fixedWeek.gw) ? PLAN.plan.fixedWeek : null;
    if (FX && w0.gw >= FX.gw && w0.gw <= (fin(FX.lastGw) ? FX.lastGw : FX.gw)) return PLAN;
    const ids = w0.xi.concat(Array.isArray(w0.bench) ? w0.bench : [], fin(w0.gk2) ? [w0.gk2] : []);
    const k = solioKey("classic", "plan", w0.gw, w0.chip || "-", ids), L = TB.classic.lineups.filter(function (x) { return x && x.key === k; })[0];
    if (!L || !solioSamePerm(L.final, ids)) return PLAN;
    const out = JSON.parse(JSON.stringify(PLAN)), w = out.plan.weeks[0], F = L.final;
    w.tb = { xi: F.xi.slice(), bench: (F.bench || []).slice(), gk2: (F.gk2 || []).slice(), cap: F.cap, vice: F.vice,
      taken: (L.decisions || []).filter(function (d) { return d && d.outcome === "taken"; }) };
    if (w0.chip !== "bboost") { w.xi = F.xi.slice(); w.bench = (F.bench || []).slice(); if ((F.gk2 || []).length && fin(F.gk2[0])) w.gk2 = F.gk2[0]; }
    w.cap = F.cap; w.vice = F.vice;
    return out;
  } catch (e) { return PLAN; }
}
const SOLIO_WHY = {
  "no-feed": "No second view this week: Solio Analytics' feed could not be read{why} and there is no earlier copy.",
  "other-block": "No second view in this build: Solio Analytics' copy was matched to other data of ours. The next refresh matches it again.",
  "other-gw": "No tie-breaks this week: Solio Analytics' copy is for GW{g}, and the coming gameweek is GW{n}. It is kept for the record and not set beside our GW{n} figures.",
  "before-first": "Tie-breaks start with GW15; this build is for GW{n}.",
  "deadline-mismatch": "No tie-breaks this week: Solio Analytics gives the GW{n} deadline as {a}; the game gives {b}. It is not used until the two agree.",
  "after-deadline": "No tie-breaks this week: Solio Analytics' copy was made after the GW{n} deadline.",
  "stale": "No tie-breaks this week: Solio Analytics' copy was made {t} and last read {h} before our data, more than the 12 hours allowed.",
  "no-level": "No tie-breaks this week: the solver's tolerance could not be read, so nothing is called level."
};
const SOLIO_SHORT = { "no-feed": "no copy from Solio Analytics", "other-gw": "its copy is for another gameweek", "before-first": "they start with GW15", "after-deadline": "its copy came after the deadline",
  "deadline-mismatch": "the deadlines differ", "stale": "its copy was last read over 12 hours before our data", "other-block": "matched to other data", "no-level": "no tolerance to call level" };
function solioShortItem(d, nm) {
  if (!d || typeof d !== "object" || typeof nm !== "function") return "";
  if (d.kind === "place") return nm(d.chosen) + " starts for " + nm(d.ours);
  if (d.kind === "bench") return "bench " + nm(d.chosen) + " before " + nm(d.ours);
  if (d.kind === "armband") return "captain " + nm(d.chosen) + " for " + nm(d.ours);
  if (d.kind === "vice") return "vice " + nm(d.chosen) + " for " + nm(d.ours);
  return "";
}
/* One decision as printed (E-236 §4.5): both options' figures, ours and Solio Analytics', the stake, the level and the minimum. */
function solioDecText(d, V) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  if (!isO(d) || !isO(V) || typeof V.nm !== "function") return "";
  const f2 = function (x) { return fin(x) ? (Math.round(x * 100) / 100).toFixed(2) : "—"; };
  const nm = V.nm, lev = f2(V.level), mg = f2(V.minGap), cut = f2(V.cutoff);
  const lab = d.kind === "place" ? "Starting place" : d.kind === "bench" ? "Bench order, places " + (Array.isArray(d.place) ? d.place[0] + " and " + d.place[1] : "") : d.kind === "armband" ? "Armband" : "Vice";
  const ep = Array.isArray(d.oursEp) ? d.oursEp : [null, null], S = isO(d.solio) ? d.solio : { a: null, b: null, gap: null, bound: false };
  const A = nm(d.ours), B = nm(d.other), ours = "(" + A + " " + f2(ep[0]) + ", " + B + " " + f2(ep[1]) + ")";
  const st = f2(fin(d.stake) ? Math.abs(d.stake) : null);
  const sv = function (who, v) { return nm(who) + " " + (fin(v) ? f2(v) : "not listed (at most " + cut + ")"); };
  switch (d.outcome) {
    case "taken": {
      const sc = d.chosen === d.ours ? S.a : S.b, so = d.chosen === d.ours ? S.b : S.a, notChosen = d.chosen === d.ours ? d.other : d.ours;
      const head = d.kind === "place" ? "Starting place: " + nm(d.chosen) + " starts instead of " + nm(notChosen) + "." : lab + ": " + nm(d.chosen) + " instead of " + nm(notChosen) + ".";
      const sol = S.bound ? " Solio Analytics: " + nm(d.chosen) + " " + f2(sc) + "; " + nm(notChosen) + " is not in its lists, so at most " + cut + " (at least " + f2(S.gap) + " apart)."
        : " Solio Analytics: " + nm(d.chosen) + " " + f2(sc) + ", " + nm(notChosen) + " " + f2(so) + " (" + f2(S.gap) + " apart, over its " + mg + " minimum).";
      return head + " Ours: " + A + " " + f2(ep[0]) + ", " + B + " " + f2(ep[1]) + ", level (" + st + " apart, inside " + lev + ")." + sol + " Gives up at most " + st + " on our figures.";
    }
    case "agrees": return lab + ": " + A + ", as ours. Level on ours " + ours + "; Solio Analytics agrees (" + sv(d.ours, S.a) + ", " + sv(d.other, S.b) + ").";
    case "small-gap": return lab + ": " + A + ", as ours. Level on ours " + ours + "; Solio Analytics has them " + f2(S.gap) + " apart, under its " + mg + " minimum.";
    case "undecidable": {
      const listed = fin(S.a) ? d.ours : d.other, unl = fin(S.a) ? d.other : d.ours, lv = fin(S.a) ? S.a : S.b;
      const r = d.why === "near-cutoff" ? nm(listed) + " is listed at " + f2(lv) + ", too close to its cutoff of " + cut + " to separate from " + nm(unl) + ", who is not listed"
        : d.why === "unknown-row" ? "a player Solio Analytics lists could not be matched and might be " + nm(unl)
        : d.why === "no-bound" ? "this copy's lists break the cutoff rule, so an unlisted player cannot be placed" : "neither is in Solio Analytics' lists";
      return lab + ": " + A + ", as ours. Level on ours " + ours + ", but " + r + ".";
    }
    case "not-level": return lab + ": " + A + ", as ours. Not level with " + B + ": " + st + " apart on ours, more than " + lev + ".";
    case "flagged": return lab + ": " + A + ", as ours. " + (d.why === "C1 rule 3" ? B + " is unlikely to start (C1 rule 3: under 0.5 against 0.75 or more), and a tie-break never promotes him." : B + " is flagged, and a tie-break never promotes a flagged player.");
    case "none": return d.kind === "armband" ? "Armband: " + A + ", as ours. Fewer than two unflagged attackers in the eleven, so there is nothing to break."
      : d.kind === "vice" ? "Vice: " + A + ", as ours. Fewer than two unflagged players beside the captain, so there is nothing to break." : "Starting place: no legal swap with the bench.";
    case "chip": return "Bench Boost week: all fifteen score, so only the armband and the vice can be tie-broken.";
    case "fixed": return "GW" + V.gw + " is your own week, fixed by your rule, so no tie-break touches it.";
    default: return "";
  }
}
/* A time span in plain words (review, 5 Dec: "0.05 hours" reads as a machine's): minutes under an hour and a half, hours under two days, else days. */
function solioSpan(h) {
  if (typeof h !== "number" || !isFinite(h)) return "";
  const a = Math.abs(h), m = Math.round(a * 60);
  return m < 90 ? "about " + Math.max(1, m) + " minute" + (Math.max(1, m) === 1 ? "" : "s") : a < 48 ? "about " + Math.round(a) + " hours" : "about " + Math.round(a / 24) + " days";
}
const SOLIO_ST = { d: "doubtful", i: "injured", s: "suspended", u: "unavailable", n: "not available" };
function solioView(mc, game) {
  const out = { ok: false, why: "", snap: "", tb: [], rule: "", xi: [], xiHead: "", cap: "", diffs: [], diffHead: "", fa: [], faText: "", record: [], sel: "", tbCount: "", verdict: "", limits: [], whyLine: "", weekLine: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f2 = function (x) { return fin(x) ? (Math.round(x * 100) / 100).toFixed(2) : "—"; };
    const draft = game === "draft", gname = draft ? "draft" : "classic";
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.MC.gw) || !isO(mc.E) || !isO(mc.E.P) || typeof mc.E.ep !== "function") return out;
    const S = isO(mc.PRE) && isO(mc.PRE.solio) ? mc.PRE.solio : null, n = Number(mc.MC.gw.next);
    const fill = function (t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined || o[k] === null ? "" : String(o[k]); }); };
    if (!solioOk(mc)) {
      const code = !S ? "no-feed" : (isO(mc.PRE) && isO(mc.PLAN) && mc.PRE.hash !== mc.PLAN.hash) || S.unusable === "other-block" ? "other-block" : "no-feed";
      out.why = fill(SOLIO_WHY[code], { why: S && typeof S.why === "string" && S.why && S.why !== "no copy" ? " (" + S.why.replace(/^no copy \(|\)$/g, "") + ")" : "" });
      out.whyLine = "Solio Analytics tie-breaks: not used this week (" + SOLIO_SHORT[code] + ").";
      return out;
    }
    const TB = S.tieBreaks, P = mc.E.P, nm = function (id) { return isO(P[id]) && typeof P[id].n === "string" ? P[id].n : "#" + id; };
    const ep = function (id) { try { const v = Number(mc.E.ep(P[id], n)); return isFinite(v) ? v : 0; } catch (e) { return 0; } };
    const sOf = function (id) { return isO(S.players) && isO(S.players[id]) && fin(S.players[id].s) ? S.players[id].s : null; };
    const unk = function (id) { return isO(P[id]) && Array.isArray(S.unknownKeys) && S.unknownKeys.indexOf(P[id].t + "|" + P[id].p) >= 0; };
    const level = draft ? TB.levelDraft : TB.level, V = { nm: nm, level: level, minGap: TB.minGap, cutoff: S.cutoff, gw: n };
    out.ok = true;
    out.snap = "Solio Analytics' GW" + S.gw + " figures, made " + sastText(S.generatedAt) + "; read " + sastText(S.fetchedAt) + ". Ours are from our data of " + sastText(S.blockAsOf) + "." +
      (isO(S.stale) ? " Its feed could not be read on the last refresh (" + String(S.stale.why) + "), so this is the last good copy." : "");
    if (!TB.usable) {
      const dl = (mc.MC.gw.events || []).filter(function (e) { return isO(e) && e.id === n; })[0];
      out.why = fill(SOLIO_WHY[TB.why] || SOLIO_WHY["no-feed"], { g: S.gw, n: n, a: sastText(S.deadlineIso), b: dl ? sastText(dl.dl) : "", t: sastText(S.generatedAt), h: fin(S.staleH) ? solioSpan(S.staleH) : "more than 12 hours", why: "" });
      out.whyLine = "Solio Analytics tie-breaks: not used this week (" + (SOLIO_SHORT[TB.why] || SOLIO_SHORT["no-feed"]) + ").";
    }
    const Ls = isO(TB[gname]) && Array.isArray(TB[gname].lineups) ? TB[gname].lineups.filter(isO) : [];
    const main = Ls.filter(function (x) { return x.source === (draft ? "field" : "plan"); })[0] || null;
    // the as-is eleven is printed in both games (asIsMc), so its tie-breaks are printed here too when its fifteen differs from the main one (review, 5 Dec)
    const extra = Ls.filter(function (x) { return x.source === "asis" && (!main || x.fifteen.join() !== main.fifteen.join()); })[0] || null;
    const lines = function (L, pre) { return (L ? L.decisions : []).map(function (d) { return { kind: String(d.kind), outcome: String(d.outcome), text: (pre || "") + solioDecText(d, V) }; }).filter(function (x) { return x.text; }); };
    if (TB.usable) {
      out.tb = lines(main, draft && main && main.hypothetical ? "On the roster the claims would leave (hypothetical until the waiver run): " : "").concat(lines(extra, "As is: "));
      const taken = (main ? main.decisions : []).filter(function (d) { return d.outcome === "taken"; });
      const items = taken.map(function (d) { return solioShortItem(d, nm); });
      const asItems = (extra ? extra.decisions : []).filter(function (d) { return d.outcome === "taken"; }).map(function (d) { return solioShortItem(d, nm); }).filter(function (t) { return items.indexOf(t) < 0; });
      if (!draft) {
        const all = items.concat(asItems.map(function (t) { return "as is: " + t; }));
        out.whyLine = all.length ? "Solio Analytics tie-breaks: it broke " + all.length + " " + (all.length === 1 ? "tie" : "ties") + " on our level calls this week (" + all.join("; ") + "). Both figures are on the Plan tab under Second view."
          : "Solio Analytics tie-breaks: none needed this week; ours stand.";
        const tot = taken.reduce(function (s, d) { return s + (fin(d.stake) ? Math.abs(d.stake) : 0); }, 0);
        out.weekLine = taken.length ? "Second view (Solio Analytics): " + items.join(", ") + ". Level on ours; both figures are in the Second view section. The week's expected points stay as solved; these calls give up at most " + f2(tot) + " between them on our figures."
          : "Second view (Solio Analytics): no tie needed breaking.";
      }
    }
    out.rule = draft ? "The rule: Solio Analytics decides only between two options that are level on our figures, no more than " + f2(level) + " apart (the manager's own margin; Draft has no solver proof), and only when its own figures separate them by " + f2(TB.minGap) + " or more. Draft has no armband, so it can only decide a starting place and the bench order."
      : "The rule: Solio Analytics decides only between two options that are level on our figures, no more than " + f2(level) + " apart (the solver's tolerance this week, never more than 0.4), and only when its own figures separate them by " + f2(TB.minGap) + " or more. The armband stays on an unflagged attacker of the eleven, and the solver's plan is not changed.";
    // the eleven beside Solio Analytics (the printed final when a tie-break was taken, else the lineup as printed); a copy for another
    // gameweek is never set beside ours, so the table, the captain line, the differences and the free agents are left out (review, 5 Dec)
    const cmp = S.gw === n;
    const F = cmp && main ? (TB.usable ? main.final : main.base) : null;
    const w0 = isO(mc.PLAN.plan) && Array.isArray(mc.PLAN.plan.weeks) ? mc.PLAN.plan.weeks[0] : null, buys = !draft && isO(w0) && Array.isArray(w0.in) ? w0.in : [];
    const ids = F ? [].concat(F.xi, F.bench || [], F.gk2 || []).filter(function (id) { return isO(P[id]); }) : [];
    // E-239 (G, finding 1): before the waiver run the Draft field lineup is the roster the claims would leave, hypothetical until the
    // run (the tie-break lines above already say so); the table's heading says it too, never "your eleven"
    out.xiHead = draft ? (main && main.hypothetical ? "GW" + n + ": the eleven and bench the claims would leave (hypothetical until the waiver run) beside Solio Analytics" : "GW" + n + ": your eleven and bench beside Solio Analytics")
      : "GW" + n + ": the plan's eleven, bench and buys beside Solio Analytics";
    out.xi = ids.map(function (id) { const s = sOf(id); return { id: id, name: nm(id) + (buys.indexOf(id) >= 0 ? " (buy)" : ""), ours: f2(ep(id)), solio: s !== null ? f2(s) : unk(id) ? "not readable" : "not listed (at most " + f2(S.cutoff) + ")", start: F.xi.indexOf(id) >= 0 }; });
    if (!draft && F) {
      const att = F.xi.filter(function (id) { return isO(P[id]) && P[id].st === "a" && (P[id].p === 3 || P[id].p === 4); }).sort(function (a, b) { return ep(b) - ep(a); });
      const lst = att.filter(function (id) { return sOf(id) !== null; }).sort(function (a, b) { return sOf(b) - sOf(a); });
      out.cap = !att.length || !lst.length ? "None of the eleven's unflagged attackers is in Solio Analytics' lists."
        : "Best captain among the eleven's unflagged attackers: ours " + nm(att[0]) + " " + f2(ep(att[0])) + "; Solio Analytics' " + nm(lst[0]) + " " + f2(sOf(lst[0])) + "." + (att[0] === lst[0] ? " They agree." : " This decides nothing unless the two are level on ours (see above).");
    }
    if (F) {
      out.diffHead = "Where the two differ by " + f2(S.disagree) + " or more (information only):";
      out.diffs = ids.filter(function (id) { const s = sOf(id); return s !== null && Math.abs(s - ep(id)) >= S.disagree; }).map(function (id) { return nm(id) + " ours " + f2(ep(id)) + ", Solio Analytics " + f2(sOf(id)); });
      if (!out.diffs.length) out.diffHead = "No player here is " + f2(S.disagree) + " or more apart between the two.";
    }
    if (draft && cmp) {
      const fa = Object.keys(isO(S.players) ? S.players : {}).map(Number).filter(function (id) { return isO(P[id]) && (P[id].ds === "a" || P[id].ds === "l"); })
        .sort(function (a, b) { return sOf(b) - sOf(a) || a - b; }).slice(0, 5);
      const flag = function (p) { if (p.st === "a") return ""; const w = SOLIO_ST[p.st] || "flagged"; return "; " + w + (p.st === "d" && fin(p.cop) ? ", " + p.cop + "% to play" : ""); };
      out.fa = fa.map(function (id) { return { id: id, ds: P[id].ds, text: nm(id) + " " + f2(sOf(id)) + " (" + (P[id].ds === "a" ? "free agent" : "locked until the next waiver run") + flag(P[id]) + ")" }; });
      out.faText = fa.length ? "Solio Analytics' highest figures among players nobody in the league owns: " + out.fa.map(function (x) { return x.text; }).join(", ") + ". Information only: the claims sheet does not change."
        : "None of the players Solio Analytics lists is unowned in the league.";
    }
    // the record
    const R = isO(S.record) ? S.record : { weeks: [], verdict: {}, tbTotals: {} }, RW = Array.isArray(R.weeks) ? R.weeks.filter(isO) : [];
    const sc = RW.filter(function (w) { return w.scored === true && isO(w.solio) && isO(w.ours); });
    const g1 = RW.length ? RW[0].gw : 14;
    out.record.push(sc.length ? "The record: " + RW.length + " gameweek" + (RW.length === 1 ? "" : "s") + " logged, " + sc.length + " scored."
      : "The record: no gameweek scored yet. GW" + g1 + " is the first; it is scored once GW" + g1 + " has finished and the next refresh has its points.");
    RW.forEach(function (w) {
      const hb = fin(w.hoursBefore) ? " Its copy was made " + solioSpan(w.hoursBefore) + " before the deadline." : "";
      if (!(w.scored === true && isO(w.solio) && isO(w.ours))) { out.record.push("GW" + w.gw + ": logged, not scored yet." + hb + (w.oursWhy ? " " + w.oursWhy : "")); return; }
      const hl = function (b) { return f2(Math.abs(b)) + " " + (b >= 0 ? "high" : "low"); };
      const end = w.lead === "solio" ? "Solio Analytics led." : w.lead === "ours" ? "Ours led." : w.lead === "few" ? "Too few players to count (" + w.n + "; at least 15 needed)." : w.lead === "no-ours" ? "Ours were not in hand before the deadline, so this week does not count." : "Level.";
      out.record.push("GW" + w.gw + ": on the " + w.n + " players Solio Analytics listed, rank correlation with what they scored: Solio Analytics " + f2(w.solio.rho) + ", ours " + f2(w.ours.rho) + ". Average miss " + f2(w.solio.mae) + " and " + f2(w.ours.mae) +
        " points. Solio Analytics ran " + hl(w.solio.bias) + ", ours " + hl(w.ours.bias) + ". " + end + hb);
    });
    if (sc.length) out.sel = "These are Solio Analytics' own top picks: on them its figures should run high, and its rank correlation is cut down more than ours, because the list was cut on its figures. The test is harder on it than on ours; read it with that in mind.";
    const T = isO(R.tbTotals) && isO(R.tbTotals[gname]) ? R.tbTotals[gname] : {}, num = function (k) { return fin(T[k]) ? T[k] : 0; };
    const nT = num("taken"), a = num("solio"), b = num("ours"), c = num("level"), dec = a + b + c;
    // this week's are logged at the deadline and counted in the record after it, so they are said apart (review, 5 Dec)
    const wk = TB.usable && isO(TB.taken) && fin(TB.taken[gname]) ? TB.taken[gname] : 0;
    out.tbCount = (draft ? "Draft: " : "Classic: ") + (!nT ? "Tie-breaks logged at past deadlines: none yet." : nT + " taken; when each week finished, " + a + " went Solio Analytics' way, " + b + " ours and " + c + " were level" +
      (num("moot") ? ", " + num("moot") + " did not come into play" : "") + (num("open") ? ", " + num("open") + " still to finish" : "") + "." +
      (nT < S.tbFew ? " Too few to say anything yet (fewer than " + S.tbFew + ")." : dec ? " That is " + Math.min(99, Math.max(1, Math.floor(100 * a / dec))) + "% its way, on " + dec + " calls." : "")) +
      (wk ? " This week: " + wk + " taken, logged at the deadline and scored once the gameweek has finished." : "");
    const VD = isO(R.verdict) ? R.verdict : {};
    out.verdict = VD.promotable === true ? "Verdict: eligible for promotion. It led on rank correlation in " + (fin(VD.winsBeforeHoldout) ? VD.winsBeforeHoldout : 0) + " scored gameweeks and then held the lead for " + (fin(VD.holdout) ? VD.holdout : 0) + " more. Nothing changes until you approve the change that lets it into the solver."
      : "Verdict: drives nothing beyond tie-breaks. It enters the solver only after leading on rank correlation in 3 scored gameweeks, with more leads than losses, and then 2 more in a row (Part J). So far: " + (fin(VD.countable) ? VD.countable : 0) + " scored, " + (fin(VD.leads) ? VD.leads : 0) + " led by Solio Analytics.";
    const C = isO(S.counts) ? S.counts : {};
    out.limits = [
      "Source: Solio Analytics' free public feed, the one it publishes for automated readers. It is read on every refresh; its figures are its own and are not changed here.",
      "One gameweek only, and only the players in its top lists (" + (fin(C.distinct) ? C.distinct : 0) + " in this copy). A player outside them is known only to be below its 30th-best figure, " + f2(S.cutoff) + ".",
      "Matched on name, club and position: " + (fin(C.matched) ? C.matched : 0) + " matched, " + (fin(C.unmatched) ? C.unmatched : 0) + " not found and " + (fin(C.ambiguous) ? C.ambiguous : 0) + " ambiguous. Those are left out, never guessed.",
      "Both models start from the betting market, as ours does, so they share inputs: when they agree, that is less independent than it looks.",
      // page review finding 14: two stamps that print the same minute are said to be within a minute, not "different times"
      sastText(S.blockAsOf) && sastText(S.blockAsOf) === sastText(S.generatedAt) ? "Ours and Solio Analytics' were made within a minute of each other (" + sastText(S.blockAsOf) + ")." :
      "Ours and Solio Analytics' were made at different times (ours " + sastText(S.blockAsOf) + ", its " + sastText(S.generatedAt) + "); late team news favours whichever came later.",
      draft ? "Its figures are expected points for one gameweek, not a plan: it never sees our claims, trades or the waiver order."
        : "Its figures are expected points for one gameweek, not a plan: it never sees our transfers, chips or the bank.",
      draft ? "Our own figures stay as they are; a tie-break gives up at most the gap it names, on our figures."
        : "The plan's own figures stay as solved; a tie-break gives up at most the gap it names, on our figures. The month and season views still simulate the armband before any tie-break.",
      "The record logs the tie-breaks every eleven printed in the build in the repository before each deadline; a build whose checks failed was never published, and the record cannot tell.",
      (draft ? "A bench call only counts when it came into play (a substitution reached that place)" : "A bench or vice call only counts when it came into play (a substitution reached that place, or the captain did not play)") +
        "; otherwise it is counted as not in play. A scored week can move until the game's points are checked."
    ];
    if (draft) out.limits.push("Solio Analytics projects Classic scoring. This league scores a goalkeeper's goal at " + (isO(mc.MC.draft) && isO(mc.MC.draft.scoring) && fin(mc.MC.draft.scoring.goals_scored_GKP) ? mc.MC.draft.scoring.goals_scored_GKP : "its own figure") + ", read from its own settings, so a keeper's figure can be a few hundredths out. Draft has no armband.");
    out.limits.push("Nothing here is certified: a lead on the record is measured, with its count, never promised.");
    return out;
  } catch (e) { return Object.assign(out, { ok: false, why: "No second view in this build: it could not be read." }); }
}
function SolioPanel(props) {
  if (!props || typeof props !== "object" || !props.view || typeof props.view !== "object") return null;
  const v = props.view, p = props.game === "draft" ? "df-solio" : "plan-solio", rev = props.rev && typeof props.rev === "object" ? props.rev : {};
  const str = function (x) { return typeof x === "string" ? x : ""; };
  const arr = function (x) { return Array.isArray(x) ? x : []; };
  return (
    <div data-testid={p}>
      {v.ok && str(v.snap) ? <div className="dim" data-testid={p + "-snap"}>{v.snap}</div> : null}
      {str(v.why) ? <div data-testid={p + "-why"}>{v.why}</div> : null}
      {arr(v.tb).length ? <div data-testid={p + "-tb"}>{arr(v.tb).map(function (x, i) { return <div key={p + "-tb" + i} className="dfln" data-testid={p + "-tb-item"} data-kind={str(x && x.kind)} data-outcome={str(x && x.outcome)}>{str(x && x.text)}</div>; })}</div> : null}
      {v.ok && str(v.rule) ? <div className="dim" data-testid={p + "-rule"}>{v.rule}</div> : null}
      {arr(v.xi).length ? (
        <div className="tbl" data-testid={p + "-xi"}>
          <div className="dim">{str(v.xiHead)}</div>
          <Row head cols="minmax(0,1fr) 46px minmax(0,96px)"><span>Player</span><span className="rt">Ours</span><span className="rt">Solio Analytics</span></Row>
          {arr(v.xi).map(function (r, i) { return <Row key={p + "-xr" + i} cols="minmax(0,1fr) 46px minmax(0,96px)"><span className={r && r.start ? undefined : "dim"}>{str(r && r.name)}</span><span className="rt">{str(r && r.ours)}</span><span className="rt">{str(r && r.solio)}</span></Row>; })}
        </div>) : null}
      {str(v.cap) ? <div data-testid={p + "-cap"}>{v.cap}</div> : null}
      {v.ok && str(v.diffHead) ? <div data-testid={p + "-diff"}><div className="dim">{str(v.diffHead)}</div>{arr(v.diffs).map(function (t, i) { return <div key={p + "-d" + i}>{str(t)}</div>; })}</div> : null}
      {props.game === "draft" && str(v.faText) ? <div data-testid={p + "-fa"}>{v.faText}</div> : null}
      {v.ok ? <div data-testid={p + "-record"}>{arr(v.record).map(function (t, i) { return <div key={p + "-r" + i}>{str(t)}</div>; })}</div> : null}
      {str(v.sel) ? <div className="dim" data-testid={p + "-sel"}>{v.sel}</div> : null}
      {v.ok && str(v.tbCount) ? <div data-testid={p + "-tbcount"}>{v.tbCount}</div> : null}
      {v.ok && str(v.verdict) ? <div data-testid={p + "-verdict"}>{v.verdict}</div> : null}
      {v.ok && arr(v.limits).length ? (
        <Reveal id={p + "-limits"} label="Source and limits" open={!!rev[p + "-limits"]} onToggle={typeof props.onRev === "function" ? props.onRev : function () {}}>
          <div data-testid={p + "-limits"}>{arr(v.limits).map(function (t, i) { return <div key={p + "-l" + i} className="dim">{str(t)}</div>; })}</div>
        </Reveal>) : null}
    </div>
  );
}

/* The next gameweek's plan (PRE.nextPlan, data/next_plan.json; 29 Dec 2026). The file holds the decisions only (player ids, the
   order of the claims, the position floors) and its words; every figure, eleven, armband, bench, warning and rank here is worked out
   by the engine on the block in the page, so a refresh moves them with no hand edit ("Make all builds as dynamic as possible", 29 Dec).
   nextPlanView(mc, part, now) answers ok false once a part's own deadline has passed, for an unknown player and for junk. Classic and
   Draft are separate parts and never share a figure (N3). Total: never throws. */
function nextPlanView(mc, part, now) {
  // Archived recommendations predate the price update and settled roster.
  if (part!=="redraft" && privateEnabled("fpl-weekly") && mc?.PRE?.nextPlan?.gw===19) return {ok:false};
  const blank = function () { return { ok: false, part: "", gw: 0, title: "", status: "", made: "", data: "", warn: [], rows: [], xi: "", bench: "", lead: "", claims: [], lines: [], rounds: [], board: [], foot: "" }; };
  const out = blank();
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); }, fin = function (v) { return typeof v === "number" && isFinite(v); };
    const N = isO(mc) && isO(mc.PRE) && isO(mc.PRE.nextPlan) ? mc.PRE.nextPlan : null, X = N && (part === "classic" || part === "draft" || part === "redraft") && isO(N[part]) ? N[part] : null;
    if (!X || !isO(mc.MC) || !Array.isArray(mc.MC.players) || !isO(mc.E) || !fin(now) || !(Date.parse(X.until) > now)) return out;
    const E = mc.E, MC = mc.MC, gw = N.gw, by = {}; MC.players.forEach(function (p) { if (isO(p) && p.id !== undefined) by[p.id] = p; });
    const P = function (id) { const p = by[id]; if (!p || typeof p.n !== "string") throw new Error("unknown player " + id); return p; };
    const sub = function (p) { return (["", "GKP", "DEF", "MID", "FWD"][p.p] || "") + " " + p.t; }, r1 = function (v) { if (!fin(v)) throw new Error("figure"); return v.toFixed(1); };
    const sg = function (v) { const t = r1(v); return (Number(t) > 0 ? "+" : "") + (Number(t) === 0 ? "0.0" : t); };
    const strs = function (a) { return (Array.isArray(a) ? a : []).filter(function (t) { return typeof t === "string" && !!t; }); };
    const line = function (ps) { return [1, 2, 3, 4].map(function (k) { return ps.filter(function (p) { return p.p === k; }).map(function (p) { return p.n; }).join(", "); }).filter(Boolean).join("; "); };
    const total = function (p, a, b) { let t = 0; for (let g = a; g <= b; g++) t += E.ep(p, g); return t; };
    const flagged = function (ps) { const f = ps.filter(function (p) { return p.st !== "a" || (fin(p.cop) && p.cop < 100); }).map(function (p) { return p.n + (fin(p.cop) ? " (" + p.cop + "% to play)" : " (out)"); }); return f.length ? ["Flagged by the game: " + f.join(", ") + "."] : []; };
    out.part = part; out.gw = gw; out.title = String(X.title || ""); out.status = String(X.status || ""); out.made = sastDate(N.made); out.data = sastDate(MC.asOf);
    if (part === "classic") {
      const sq = X.fifteen.map(P), own = E.classicSquad(), sell = {}; own.squad.forEach(function (p) { sell[p.id] = p.sell; });
      const price = function (p) { return fin(sell[p.id]) ? sell[p.id] : p.pr; }, cost = sq.reduce(function (s, p) { return s + price(p); }, 0);
      const left = own.squad.reduce(function (s, p) { return s + p.sell; }, 0) + own.bank - cost, x = E.bestXI(sq, gw);
      out.rows = sq.map(function (p) { return { id: p.id, name: p.n, sub: sub(p), a: r1(price(p)), b: r1(E.ep(p, gw)), c: r1(total(p, gw, X.to)) }; });
      out.projection = "GW" + gw + " " + r1(x.tot + x.capV) + " and January " + Math.round(E.squadValue(sq, gw, X.to, true)) + " expected points.";
      out.lead = "Cost \u00a3" + r1(cost) + "m " + (left < -0.05 ? "against \u00a3" + r1(cost + left) + "m to spend" : "with \u00a3" + r1(Math.abs(left)) + "m left") + ", players you own at their selling price. " + out.projection;
      out.xi = line(x.xi) + ". Captain " + x.cap.n + ", vice " + x.vice.n + ".";
      out.bench = x.bench.concat(x.benchGk ? [x.benchGk] : []).map(function (p) { return p.n; }).join(", ") + ".";
      if (left < -0.05) out.warn.push("Prices have moved: the fifteen is \u00a3" + r1(-left) + "m over what you can spend. Use the fallback below.");
      out.warn = out.warn.concat(flagged(sq));
      const y4 = sq.filter(function (p) { return p.yc === 4; }).map(function (p) { return p.n; }), nx = Number(MC.gw && MC.gw.next);
      if (y4.length && nx <= 19) out.warn.push("On four yellow cards: " + y4.join(", ") + ". A fifth in GW" + nx + " costs GW" + (nx + 1) + ".");
      const caps = []; for (let g = gw + 1; g <= X.to; g++) caps.push("GW" + g + " " + E.bestXI(sq, g).cap.n);
      out.lines = ["Later armbands on today's figures: " + caps.join(", ") + "."].concat(strs(X.lines));
      out.foot = "Expected points are a model and not a promise.";
    } else if (part === "draft") {
      const me = MC.draft.me, best = function (r, g) { return E.bestXI(r, g).tot; }, has = function (r, id) { return r.some(function (p) { return p.id === id; }); };
      const swap = function (r, c) { return r.filter(function (p) { return p.id !== c.out; }).concat([P(c["in"])]); };
      let r = E.draftRoster(); const todo = [];
      // E-315 (31 Dec 2026): a block pulled after the run holds the squads the run left, so the part reports what landed; only a block from
      // before the run, read after it, has to call its projection hypothetical
      out.ran = MC.draft.waiversProcessed === true && Number(MC.gw && MC.gw.next) === gw;
      if (!out.ran) X.first.forEach(function (c) { if (!has(r, c["in"]) && has(r, c.out) && !P(c["in"]).do) { r = swap(r, c); todo.push(P(c["in"]).n + " for " + P(c.out).n); } });
      const dates = isO(MC.draft.events) ? MC.draft.events : {};
      const prev = dates[gw - 1], event = dates[gw];
      const signedBy = prev && msOf(prev.dl), waiver = event && msOf(event.wv);
      out.settled = !out.ran && !!waiver && now >= waiver;
      if (todo.length) out.lead = signedBy && now < signedBy
        ? "Counts on " + todo.join(" and ") + ", still to be signed before GW" + (gw - 1) + "."
        : "These projections assume you signed " + todo.join(" and ") + " before GW" + (gw - 1) + ". Check your current squad first.";
      if (out.settled) {
        out.title = "GW" + gw + " Draft review";
        out.status = "Claims closed " + sastDate(event.wv) + " SAST. Check the results in Draft before setting your eleven. The projections below are hypothetical.";
      }
      const base = r, now0 = best(r, gw);
      out.claims = X.claims.map(function (c) {
        const i = P(c["in"]), o = P(c.out), row = { name: i.n, out: o.n, why: "", state: "claim" };
        if (has(r, i.id)) { row.state = "done"; row.why = out.ran ? "landed, yours now" : "already yours"; return row; }
        if (out.ran) { row.state = "gone"; row.why = i.do && i.do !== me ? "went to another team" : "did not land"; return row; }
        if (i.do && i.do !== me) { row.state = "gone"; row.why = "taken by another team, skip it"; return row; }
        if (!has(r, o.id)) { row.state = "gone"; row.why = o.n + " is no longer yours, skip it"; return row; }
        const n = swap(r, c); row.why = sg(best(n, gw) - best(r, gw)) + " in GW" + gw + ", " + sg(best(n, gw + 1) - best(r, gw + 1)) + " in GW" + (gw + 1) + (c.note ? "; " + c.note : ""); r = n; return row;
      });
      if (out.settled) out.claims.forEach(function (row) { if (row.state === "claim") row.state = "closed"; });
      out.warn = flagged(r);
      const sh = isO(mc.PRE.claims) && isO(mc.PRE.claims.next) && Array.isArray(mc.PRE.claims.next.claims) ? mc.PRE.claims.next.claims.filter(isO).filter(function (c) { return !X.claims.some(function (k) { return k["in"] === c.add && k.out === c.drop; }); })[0] : null;
      if (!out.settled && !out.ran && sh && has(base, sh.drop)) { const n = swap(base, { "in": sh.add, out: sh.drop }); out.lines.push("Follow this list, not the front card's claim (" + P(sh.add).n + " for " + P(sh.drop).n + "): that one is " + sg(best(n, gw) - now0) + " in GW" + gw + " and " + sg(best(n, gw + 1) - best(base, gw + 1)) + " in GW" + (gw + 1) + "."); }
      const x = E.bestXI(r, gw), m = MC.draft.matches.filter(function (k) { return isO(k) && k.gw === gw && (k.a === me || k.b === me); })[0], opp = m ? (m.a === me ? m.b : m.a) : "", or = opp ? E.bestXI(E.draftRoster(opp), gw) : null;
      out.xi = line(x.xi) + ".";
      out.lines.push((out.ran ? r1(x.tot) + " expected points" : r1(x.tot) + " expected points with every claim, " + r1(now0) + " with none") + (or ? ", against " + r1(or.tot) + " for " + opp : "") + ".");
    } else {
      const fl = X.floors, mine = MC.draft.standings.filter(function (s) { return s.name === MC.draft.me; })[0], n = MC.draft.standings.length, k = mine ? n + 1 - mine.rank : 0;
      if (!(fl.length === 4 && fl.every(fin))) throw new Error("floors");
      out.lead = String(X.rule || ""); out.rounds = strs(X.rounds);
      if (k >= 1 && k <= n) out.bench = [0, 1, 2, 3, 4, 5].map(function (r) { return r * n + (r % 2 ? n + 1 - k : k); }).join(", ");
      const held = [];
      out.board = MC.players.filter(function (p) { return isO(p) && p.st !== "u"; }).map(function (p) { const t = total(p, X.from, X.to), h = isO(X.hold) ? X.hold[p.id] : undefined, up = fin(h) && h > t; if (up) held.push(p.n); return { p: p, t: up ? h : t }; })
        .map(function (r) { return { id: r.p.id, name: r.p.n, sub: sub(r.p) + (r.p.st !== "a" ? ", flagged" : ""), t: r.t, e: r.t - fl[r.p.p - 1] }; })
        .sort(function (a, b) { return b.e - a.e || a.id - b.id; }).slice(0, X.size).map(function (r, i) { return { id: r.id, rank: i + 1, name: r.name, sub: r.sub, a: String(Math.round(r.t)), b: (Math.round(r.e) > 0 ? "+" : "") + Math.round(r.e) }; });
      if (held.length) out.warn.push("Ranked on a figure set by hand, as if fit by mid-January: " + held.join(", ") + ". Each is checked before the draft.");
      out.lines = strs(X.limits);
    }
    out.ok = !!out.title;
  } catch (e) { return blank(); }
  return out;
}
function NextPlanPanel(props) {
  if (!props || typeof props !== "object" || !props.view || typeof props.view !== "object" || props.view.ok !== true) return null;
  const v = props.view, id = v.part === "classic" ? "plan-next" : v.part === "draft" ? "df-next" : "df-redraft", rev = props.rev && typeof props.rev === "object" ? props.rev : {};
  const str = function (x) { return typeof x === "string" ? x : ""; }, arr = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y !== null && y !== undefined; }) : []; };
  const rows4 = "minmax(0,1fr) 44px 44px 58px", rows3 = "30px minmax(0,1fr) 58px 44px";
  return (
    <div className="npl" data-testid={id}>
      {v.part!=="redraft" && privateEnabled("fpl-weekly") ? <div className="note note-w">Earlier saved plan. Open the points planner for the latest squad and eligibility checks.</div> : null}
      {props.check ? <PlanCheck game={v.part} note={props.check} /> : null}
      <div className="note note-w" data-testid={id + "-status"}>{str(v.status) + (str(v.made) ? " Decided " + v.made + " SAST" : "") + (str(v.data) ? "; every figure recalculated on the data of " + v.data + " SAST." : ".")}</div>
      {arr(v.warn).length ? <div className="note note-a" data-testid={id + "-warn"}>{arr(v.warn).map(function (t, i) { return <div key={"nw" + i}>{str(t)}</div>; })}</div> : null}
      {str(v.lead) ? <div className="dfln" data-testid={id + "-lead"}>
        {props.check && v.part === "classic" && str(v.projection) ? "Saved forecast · " + v.projection
          : props.check && props.check.signed && v.part === "draft" ? "The locked squad matches the starting roster assumed for these claims." : str(v.lead)}
      </div> : null}
      {arr(v.rows).length ? (
        <div className="tbl" data-testid={id + "-fifteen"}>
          <Row head cols={rows4}><span>Player</span><span className="rt">Cost</span><span className="rt">{"GW" + v.gw}</span><span className="rt">January</span></Row>
          {arr(v.rows).map(function (r, i) { return <Row key={"nr" + i} cols={rows4}><span className="dfln">{str(r.name)} <span className="dim">{str(r.sub)}</span></span><span className="rt">{str(r.a)}</span><span className="rt">{str(r.b)}</span><span className="rt">{str(r.c)}</span></Row>; })}
        </div>) : null}
      {arr(v.claims).length ? (
        <div data-testid={id + "-claims"}>
          {arr(v.claims).map(function (c, i) { return <div key={"nc" + i} className="dfln" data-state={str(c.state)}>{(i + 1) + ". " + str(c.name) + " for " + str(c.out) + " "}<span className="dim">{str(c.why)}</span></div>; })}
        </div>) : null}
      {str(v.xi) ? <div className="dfln" data-testid={id + "-xi"}><b>{v.settled ? "If every claim succeeded." : "Eleven."}</b> {v.xi}</div> : null}
      {v.part === "classic" && str(v.bench) ? <div className="dfln" data-testid={id + "-bench"}><b>Bench.</b> {v.bench}</div> : null}
      {v.part === "redraft" && str(v.bench) ? <div className="dfln" data-testid={id + "-picks"}><b>Your first six picks.</b> {v.bench}.</div> : null}
      {arr(v.rounds).map(function (t, i) { return <div key={"nd" + i} className="dfln">{str(t)}</div>; })}
      {arr(v.lines).map(function (t, i) { return <div key={"nl" + i} className="dim">{str(t)}</div>; })}
      {arr(v.board).length ? (
        <Reveal id={id + "-board"} label={"The board, " + arr(v.board).length + " players in order"} open={!!rev[id + "-board"]} onToggle={typeof props.onRev === "function" ? props.onRev : function () {}}>
          <div className="tbl" data-testid={id + "-board"}>
            <Row head cols={rows3}><span>#</span><span>Player</span><span className="rt">Points</span><span className="rt">Edge</span></Row>
            {arr(v.board).map(function (r, i) { return <Row key={"nb" + i} cols={rows3}><span className="dim">{r.rank}</span><span className="dfln">{str(r.name)} <span className="dim">{str(r.sub)}</span></span><span className="rt">{str(r.a)}</span><span className="rt">{str(r.b)}</span></Row>; })}
          </div>
        </Reveal>) : null}
      {str(v.foot) ? <div className="dim">{v.foot} <Tier k="model" /></div> : null}
    </div>
  );
}

/* The finishing forecast (PRE.forecast, data/forecast.json): a checked, dated snapshot. forecastView(mc, game) returns the
   sections of one game (Classic or Draft, never mixed: N3), each a small table whose every cell is the snapshot's, plus its
   notes, the basis line and the snapshot's time. Absent or malformed: ok false and nothing is drawn. */
function cupNote(mc) {
  if (!privateReview()) return "";
  try {
    const note = JSON.parse(atob(document.querySelector('meta[name="fpl-cup-result"]').content));
    const week = mc.MC.gw.events.find(e => e.id === note.gw && e.fin === true && e.dl === note.deadline);
    if (!week || !Number.isSafeInteger(note.mine) || !Number.isSafeInteger(note.theirs) ||
        typeof note.won !== "boolean" || (note.mine !== note.theirs && (note.mine > note.theirs) !== note.won) ||
        !(msOf(note.checked) > msOf(week.dl)) || msOf(note.checked) > Date.now() + 60000 ||
        msOf(note.checked) < msOf(mc.PRE.forecast.dataAt)) return "";
    return "Overall Cup · GW" + note.gw + " · " + (note.won ? "Won " : "Lost ") + note.mine + "–" + note.theirs +
      (note.mine === note.theirs ? " on a tiebreak" : "") + (note.won ? ". " : ". You are out. ") +
      "Checked " + sastDate(note.checked) + " SAST.";
  } catch (e) { return ""; }
}

function forecastView(mc, game) {
  const out = { ok: false, at: "", dataAt: "", basis: "", sections: [], cup: "", since: [], undated: false };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const F = isO(mc) && isO(mc.PRE) && isO(mc.PRE.forecast) ? mc.PRE.forecast : null;
    const G = F && isO(F[game]) ? F[game] : null;
    if (!F || typeof F.at !== "string" || !G || !Array.isArray(G.sections)) return out;
    const str = function (v) { return typeof v === "string" ? v : typeof v === "number" && isFinite(v) ? String(v) : ""; };
    out.sections = G.sections.filter(function (x) { return isO(x) && typeof x.title === "string" && Array.isArray(x.cols) && Array.isArray(x.rows); }).map(function (x) {
      return { title: x.title, cols: x.cols.map(str), rows: x.rows.filter(isO).map(function (r) { return { k: str(r.k), cells: (Array.isArray(r.cells) ? r.cells : []).map(str), note: str(r.note) }; }),
        notes: (Array.isArray(x.notes) ? x.notes : []).map(str).filter(Boolean) };
    }).filter(function (x) { return x.rows.length > 0; });
    out.at = F.at; out.dataAt = str(F.dataAt); out.basis = str(G.basis || F.basis); out.cup = (game === "classic" && cupNote(mc)) || str(G.cup);
    /* (4 Dec 2026, ERRORS.md E-231) The forecast is a snapshot of one day's tables. Every gameweek the block marks finished
       with a deadline after the forecast's data is one it has not seen: the panel names them, so a Now column from before
       GW13 is never read as today's table. */
    const evs = isO(mc.MC) && isO(mc.MC.gw) && Array.isArray(mc.MC.gw.events) ? mc.MC.gw.events : [], t0 = Date.parse(out.dataAt || out.at);
    out.undated = !isFinite(t0);   // 4 Dec 2026: a date that cannot be read is said, never passed over in silence
    out.since = isFinite(t0) ? evs.filter(function (e) { return isO(e) && e.fin === true && isFinite(Date.parse(e.dl)) && Date.parse(e.dl) > t0 && Number.isInteger(e.id); }).map(function (e) { return e.id; }) : [];
    out.ok = out.sections.length > 0 || !!out.cup;
  } catch (e) { out.ok = false; }
  return out;
}
function ForecastBlock(props) {
  if (!props || !props.fv || typeof props.fv !== "object" || Array.isArray(props.fv) || !Array.isArray(props.fv.sections) || typeof props.fv.at !== "string") throw new TypeError("ForecastBlock: fv is not a forecast view");
  if (typeof props.testid !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(props.testid)) throw new TypeError("ForecastBlock: testid");
  const fv = props.fv, sast = function (iso) { const t = Date.parse(iso); if (!isFinite(t)) return iso; const d = new Date(t + 2 * 3600000);
    return d.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0") + " SAST"; };
  return (
    <div data-testid={props.testid}>
      <div className="dim">{"Forecast made " + sast(fv.at) + (fv.dataAt ? " on data from " + sast(fv.dataAt) : "") + ". " + fv.basis}</div>
      {fv.undated === true ? <div className="note" data-testid={props.testid + "-undated"}>The date of this forecast's data could not be read, so how old its Now column is cannot be told: read it as possibly out of date.</div> : null}
      {Array.isArray(fv.since) && fv.since.length ? <div className="note" data-testid={props.testid + "-since"}>{"GW" + fv.since.join(", GW") + (fv.since.length > 1 ? " have" : " has") + " been played since, so the Now column and every forecast here are as they stood then."}</div> : null}
      {fv.sections.map(function (x, i) {
        // each row's name on its own full-width line, so long league names are never cut at 390px (30 Nov screenshot)
        const cols = x.cols.map(function () { return "minmax(0,1fr)"; }).join(" ");
        return (
          <div key={"fs" + i} className="fcs" data-testid={props.testid + "-section"}>
            <div className="panel-k">{x.title}</div>
            <div className="tbl">
              <Row head cols={cols}>{x.cols.map(function (c, j) { return <span key={"c" + j} className="rt">{c}</span>; })}</Row>
              {x.rows.map(function (r, j) {
                return [<div key={"k" + j} className="fck">{r.k}</div>,
                  <Row key={"r" + j} cols={cols}>{r.cells.map(function (c, m) { return <span key={"v" + m} className="rt">{c}</span>; })}</Row>,
                  r.note ? <div key={"n" + j} className="pwx">{r.note}</div> : null];
              })}
            </div>
            {x.notes.map(function (n, j) { return <div key={"x" + j} className="dim">{n}</div>; })}
          </div>
        );
      })}
      {fv.cup ? <div className="note" data-testid={props.testid + "-cup"}><b>Cup.</b> {fv.cup}</div> : null}
    </div>
  );
}

/* E-239 (C): Wildcard 1 now with the Free Hit (PLAN.timing.nowFh) scored on the horizons' own terms: the first planned week, the
   planned weeks inside the month (banked weeks apart, as PLAN.horizons.plan.month is) and the total to the chip stop. Only when
   it is the path the Wildcard-now table prints: its weeks line up with the plan's and it plays the wildcard in another week. */
function nowFhHorizons(PLAN) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  try {
    const A = isO(PLAN) && isO(PLAN.plan) ? PLAN.plan : null, B = isO(PLAN) && isO(PLAN.timing) ? PLAN.timing.nowFh : null, M = isO(PLAN) && isO(PLAN.horizons) ? PLAN.horizons.month : null;
    if (!A || !isO(B) || !Array.isArray(A.weeks) || !Array.isArray(B.weeks) || A.weeks.length !== B.weeks.length || !A.weeks.length || !isO(M) || !fin(M.start) || !fin(M.stop)) return null;
    if (!A.weeks.every(function (w, i) { return isO(w) && isO(B.weeks[i]) && B.weeks[i].gw === w.gw && fin(B.weeks[i].epNet); })) return null;
    const wcA = A.weeks.filter(function (w) { return w.chip === "wildcard"; })[0], wcB = B.weeks.filter(function (w) { return w.chip === "wildcard"; })[0];
    if (!wcA || !wcB || wcA.gw === wcB.gw) return null;
    const month = B.weeks.filter(function (w) { return w.gw >= M.start && w.gw <= M.stop; }).reduce(function (a, w) { return a + w.epNet; }, 0);
    return { gameweek: B.weeks[0].epNet, month: month, season: B.weeks.reduce(function (a, w) { return a + w.epNet; }, 0), planWc: wcA.gw, nowWc: wcB.gw };
  } catch (e) { return null; }
}
/* 11 Dec 2026 (page review, finding 0): the horizons table's Best cell agrees with its own verdict and with the Wildcard-now table
   on the same tab. best is the candidates' best on a horizon (the plan's own where there is none), nf Wildcard 1 now with the Free
   Hit on the same weeks (nowFhHorizons, banked points added by the caller), tol PLAN.horizons.tol. "nowfh": that path beats the
   best by more than the tolerance, so the cell is that path; "level": it is ahead inside the tolerance, so the cell carries its
   figure and says level; "cand": the candidates' best, as before. Total on junk: anything not a number reads "cand". */
function hzBestCell(best, nf, tol) {
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  const t = fin(tol) && tol >= 0 ? tol : 0;
  if (!fin(best)) return { who: "cand", fig: null, d: null };   // never NaN (mc_full P05)
  if (!fin(nf)) return { who: "cand", fig: best, d: null };
  const d = nf - best;
  return d > t ? { who: "nowfh", fig: nf, d: d } : d > 0 ? { who: "level", fig: nf, d: d } : { who: "cand", fig: best, d: d };
}
/* E-239 (B, 11 Dec 2026): the chips a path actually plays, read from its own weeks, so no sentence about a path names a chip it
   does not play. The copy said "the Free Hit and Bench Boost" in five places after the Bench Boost was played in GW14 (no path
   plays one in GW15-19). skip lists chips left out (the wildcard, which each sentence names apart). */
function pathChipsOf(weeks, skip) {
  const NAME = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" }, out = [];
  try {
    (Array.isArray(weeks) ? weeks : []).forEach(function (w) {
      if (w && typeof w.chip === "string" && NAME[w.chip] && (Array.isArray(skip) ? skip : []).indexOf(w.chip) < 0 && isFinite(Number(w.gw))) out.push({ chip: w.chip, gw: Number(w.gw), name: NAME[w.chip] });
    });
  } catch (e) { return []; }
  return out;
}
/* "Free Hit in GW15", "Free Hit and Bench Boost in December" (several, all inside the month), or each with its week */
function pathChipPhrase(list, month) {
  // total: anything that is not a chip with a name and a gameweek is left out, so junk says nothing rather than throwing
  const L = (Array.isArray(list) ? list : []).filter(function (c) { return !!c && typeof c === "object" && typeof c.name === "string" && c.name.length > 0 && isFinite(Number(c.gw)); });
  if (!L.length) return "";
  if (L.length === 1) return L[0].name + " in GW" + L[0].gw;
  const inMonth = month && isFinite(Number(month.start)) && isFinite(Number(month.stop)) && L.every(function (c) { return c.gw >= Number(month.start) && c.gw <= Number(month.stop); });
  return inMonth ? andList(L.map(function (c) { return c.name; })) + " in " + String(month.name || "the month") : andList(L.map(function (c) { return c.name + " in GW" + c.gw; }));
}
/* the plan row's label and the season line's lead, from the plan of record's weeks */
function planChipCopy(PLAN) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const weeks = isO(PLAN) && isO(PLAN.plan) && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks : [];
  const month = isO(PLAN) && isO(PLAN.horizons) && isO(PLAN.horizons.month) ? PLAN.horizons.month : null;
  const other = pathChipsOf(weeks, ["wildcard"]), wc = pathChipsOf(weeks).filter(function (c) { return c.chip === "wildcard"; })[0] || null;
  const has = function (k) { return other.some(function (c) { return c.chip === k; }); };
  const label = "Your plan: " + [pathChipPhrase(other, month), wc ? "Wildcard 1 in GW" + wc.gw : ""].filter(Boolean).join(", ");
  const fhLead = has("freehit") ? "Your plan adds the Free Hit" + (has("bboost") ? " (the Bench Boost moves with it)" : "") : has("bboost") ? "Your plan moves the Bench Boost" : "Your plan";
  return { label: label === "Your plan: " ? "Your plan" : label, fhLead: fhLead, chips: other };
}
/* E-315 (31 Dec 2026): the wildcard fifteen decided for a gameweek and the weeks after it (data/next_plan.json, "pin": true, made the
   wildcard's own by pipeline/latest_wildcard.py). In the GW19 run the solver's window is GW19 alone, so its own best is a squad for one week,
   and the sentences written for two wildcard WEEKS ("Wildcard 1 in GW19 instead of GW19", "Waiting for GW19 costs", "a free choice") are false
   of two FIFTEENS for the same week. Answers null unless the plan of record is that fifteen, played in the window's only week. jan and rival
   are what the two fifteens are worth over the weeks it was picked for, each held with no transfer (the engine's own sum). */
function pinnedFifteen(mc) {
  try {
    const L = mc.PLAN.timing.latest, q = L.reshuffle.pinned, W = mc.PLAN.plan.weeks, w = W[0], S = (mc.PLAN.timing.now.weeks || [])[0], E = mc.E;
    const srt = function (a) { return a.slice().sort().join(","); };
    if (!(L.ok === true && q && q.to > q.from && typeof mc.PLAN.plan.managerChoice === "string" && W.length === 1 && w.chip === "wildcard" && w.gw === q.from && srt(w.squad) === srt(L.weeks[0].squad))) return null;
    const held = function (ids) { return E.squadValue(ids.map(function (i) { return E.P[i]; }), q.from, q.to, true); };
    const out = { from: q.from, to: q.to, mine: mc.PLAN.plan.total, best: mc.PLAN.timing.now.total, jan: held(w.squad), rival: held(S.squad) };
    return [out.mine, out.best, out.jan, out.rival].every(function (x) { return typeof x === "number" && isFinite(x); }) ? out : null;
  } catch (e) { return null; }
}
function seasonView(mc) {
  const out = { ok: false, to: 38, rows: [], solverGw: null, vsSolver: null, vsNever: null, wc: null, wcNone: null, fh: null, wcFh: null, fhNow: null, after: "", proven: false, fhLead: "Your plan", fhHeld: true, planIsLatest: false, line: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || typeof mc.PRE.hash !== "string" || mc.PRE.hash !== mc.PLAN.hash) return out;
    const S = mc.PRE.season;
    if (!isO(S) || !isO(S.paths) || !isO(S.delta)) return out;
    const sm = isO(S.paths.solver) && typeof S.paths.solver.label === "string" ? /Wildcard 1 GW(\d+)/.exec(S.paths.solver.label) : null;
    out.solverGw = sm ? Number(sm[1]) : null;
    // the review of 30 Nov 2026: the wildcard question is answered between paths that all hold the free hit; the plan's own
    // free hit and bench boost are said apart
    /* E-251 (16 Dec 2026): "Free Hit held" is said only while the chip is in hand (PRE.season.fhHeld; a block from before the
       field says nothing and reads as held). Once it is played the plan of record IS Wildcard 1 in GW19: the season stage
       solves the two once, the table carries that plan once (decided from the two paths themselves, E-252 below, not from
       PRE.season.same), and the line below no longer says what the plan adds "on Wildcard 1 GW19 alone". */
    const held = S.fhHeld !== false, heldS = held ? ", Free Hit held" : "";
    /* E-252 (16 Dec 2026, the second and third reviews). "The plan of record is the Wildcard 1 GW19 path" is read from the two
       paths themselves: the same chips in the same weeks with the same fifteens. Not from PRE.season.same, which says only
       that two paths END on one squad, bank and free transfers (a plan that plays the Free Hit on the way does too, and would
       be printed as "Your plan is Wildcard 1 in GW19"; with the field absent a plan was set against itself). And not from a
       week's eleven, bench or armbands: the app rewrites those in its own copy of the plan for a taken tie-break
       (solioPlanArmbands) and for the armband rule (c1PlanArmbands), and never in the timing paths, so a rule that read them
       called one plan two the day a tie-break was taken. */
    const samePath = function (a, b) {
      const srt = function (x) { return Array.isArray(x) ? x.slice().sort().join(",") : "?"; }, nn = function (x) { return x == null ? null : x; };
      return Array.isArray(a) && Array.isArray(b) && a.length > 0 && a.length === b.length && a.every(function (w, i) { const x = b[i];
        return isO(w) && isO(x) && w.gw === x.gw && nn(w.chip) === nn(x.chip) && Array.isArray(w.squad) && Array.isArray(x.squad) && srt(w.squad) === srt(x.squad); });
    };
    const TL = isO(mc.PLAN.timing) && isO(mc.PLAN.timing.latest) ? mc.PLAN.timing.latest.weeks : null;
    out.fhHeld = held; out.planIsLatest = isO(mc.PLAN.plan) && samePath(mc.PLAN.plan.weeks, TL);
    const PIN = pinnedFifteen(mc);
    const lab = { latest: "Wildcard 1 in GW19" + heldS, solver: "Wildcard 1 in GW" + (out.solverGw || "?") + " (the solver's week)" + heldS,
      never: "No first wildcard" + heldS, plan: planChipCopy(mc.PLAN).label,
      // page review finding 11: one label, from the path's own weeks ("Wildcard 1 now, Free Hit in GW17"), never the feed's label doubled
      nowfh: (function () { const NF = isO(mc.PLAN.timing) && isO(mc.PLAN.timing.nowFh) && Array.isArray(mc.PLAN.timing.nowFh.weeks) ? mc.PLAN.timing.nowFh.weeks : null;
        if (!NF) return "Wildcard 1 now: " + (isO(S.paths.nowfh) && typeof S.paths.nowfh.label === "string" ? S.paths.nowfh.label : "");
        const o = pathChipsOf(NF, ["wildcard"]); return "Wildcard 1 now" + (o.length ? ", " + o.map(function (c) { return c.name + " in GW" + c.gw; }).join(", ") : ""); })() };
    if (PIN) { lab.solver = "The solver's squad for GW" + PIN.from + " alone"; lab.plan = "Your plan: the fifteen for GW" + PIN.from + " to GW" + PIN.to; }
    ["latest", "solver", "never", "plan", "nowfh"].forEach(function (k) {
      const p = S.paths[k];
      if (k === "latest" && out.planIsLatest) return;   // the plan of record's own row carries it
      if (!isO(p) || !fin(p.window) || !fin(p.rest) || !fin(p.season)) return;
      out.rows.push({ k: k, label: lab[k], window: p.window, rest: p.rest, season: p.season, tol: fin(p.tol) ? p.tol : 0,
        windows: Array.isArray(p.windows) ? p.windows.map(function (w) { return { from: w.from, to: w.to, total: w.total, chips: Array.isArray(w.chips) ? w.chips : [] }; }) : [] });
    });
    out.to = fin(S.to) ? S.to : 38;
    const dl = function (k) { return isO(S.delta[k]) && fin(S.delta[k].season) ? S.delta[k] : null; };
    out.vsSolver = dl("plan_vs_solver"); out.vsNever = dl("plan_vs_never"); out.wc = dl("wc_timing"); out.wcNone = dl("wc_vs_none"); out.fh = dl("freehit");
    if (out.wc) {
      const tolOf = function (k) { return isO(S.paths[k]) && fin(S.paths[k].tol) ? S.paths[k].tol : 0; };
      const tl = tolOf("latest") + tolOf("solver");   // from the paths themselves: the latest row is not drawn where it is the plan's
      out.after = Math.abs(out.wc.rest) <= tl ? "level after GW19 within the solves' proofs" : (out.wc.rest >= 0 ? "+" : "−") + Math.abs(out.wc.rest).toFixed(1) + " after GW19";
    }
    out.wcFh = dl("wc_timing_fh"); out.fhNow = dl("freehit_now");
    out.proven = S.proven === true;
    out.fhLead = planChipCopy(mc.PLAN).fhLead;
    out.ok = !!out.wc && !!out.wcNone && !!out.fh && out.rows.length >= (out.planIsLatest ? 3 : 4);
    if (out.ok) {
      const sg1 = function (x) { return (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1); }, pr = out.rows.filter(function (r) { return r.k === "plan"; })[0];
      out.line = "Full season, to GW" + out.to + " (model). Wildcard 1 in GW19 instead of GW" + (out.solverGw || "?") + (held ? ", both holding the Free Hit" : "") + ": " + sg1(out.wc.season) +
        " over the season (" + sg1(out.wc.window) + " to GW19, " + out.after + "). Against no first wildcard: " + sg1(out.wcNone.season) + ". " +
        (out.planIsLatest ? "Your plan is Wildcard 1 in GW19: " : out.fhLead + ": " + sg1(out.fh.season) + " more, ") + (pr ? Math.round(pr.season) : "—") + " for the season.";
      if (PIN && pr) out.line = "Full season, to GW" + out.to + " (model). Your fifteen for GW" + PIN.from + " to GW" + PIN.to + ": " + Math.round(pr.season) + ", " + sg1(out.wc.season) + " against the solver's squad for GW" + PIN.from +
        " alone (" + sg1(out.wc.window) + " in GW" + PIN.from + ", " + out.after + "). Against no first wildcard: " + sg1(out.wcNone.season) + ".";
    }
  } catch (e) { out.ok = false; }
  return out;
}

/* E-228 (30 Nov 2026, the manager's asks: "include a statistically grounded measure of certainty and state the assumptions or
   limitations behind it"; "make sure everything is appropriately calibrated"). PRE.certainty carries, for each decision the app
   prints, the chance that option a is the better choice (calibrated on the record, stored unclamped), the 80% range of the
   margin and the basis; PRE.calibration is the app's own scorecard, re-fitted walk-forward at every refresh. The views below read
   them for the plan they were built on (the hash guard seasonView uses). Absent, from another plan, or malformed: nothing, so
   nothing is drawn. What is printed is clamped to 1%..99%: no call is ever certified. Classic entries ("c-") and Draft entries
   ("d-") are never mixed (N3): an entry whose game is not its id's is refused. */
/* The five words and the default scale (the certainty design, section 5): the word is read off the favoured side's chance. */
const CERT_WORDS = ["coin flip", "leaning", "likely", "very likely", "near certain"];
const CERT_SCALE = [0.60, 0.75, 0.90, 0.97];
function certScale(sc) {
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  return Array.isArray(sc) && sc.length === 4 && sc.every(function (x, i) { return fin(x) && x > 0.5 && x <= 1 && (i === 0 || x > sc[i - 1]); }) ? sc : CERT_SCALE;
}
function certaintyBlock(mc) {
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || typeof mc.PLAN.hash !== "string" || !mc.PLAN.hash) return null;
    const C = mc.PRE.certainty;
    if (!isO(C) || typeof C.hash !== "string" || C.hash !== mc.PLAN.hash || !isO(C.entries) || !isO(C.cal)) return null;
    return C;
  } catch (e) { return null; }
}
function certaintyValid(e, id) {
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const str = function (v, max) { return typeof v === "string" && v.trim().length > 0 && v.length <= max && !/undefined|NaN|\[object Object\]/.test(v); };
    if (!isO(e) || e.ok !== true || (e.game !== "classic" && e.game !== "draft")) return false;
    if (typeof id === "string" && (id.charAt(0) === "c" ? "classic" : "draft") !== e.game) return false;
    if (!str(e.a, 80) || !str(e.b, 80) || (e.favours !== "a" && e.favours !== "b") || CERT_WORDS.indexOf(e.word) < 0) return false;
    if (!fin(e.p) || e.p < 0 || e.p > 1 || !fin(e.p10) || !fin(e.p90) || e.p10 > e.p90) return false;
    // p is the chance that a is the better choice, so the favoured side holds at least half (at exactly a half either side may be named)
    if (e.p !== 0.5 && (e.favours === "a") !== (e.p > 0.5)) return false;
    return isO(e.basis) && Array.isArray(e.basis.approx);
  } catch (err) { return false; }
}
function certaintyEntry(mc, id) {
  try {
    if (typeof id !== "string" || !/^[cd]-[a-z0-9-]{1,80}$/.test(id)) return null;
    const C = certaintyBlock(mc);
    if (!C || !Object.prototype.hasOwnProperty.call(C.entries, id)) return null;
    const e = C.entries[id];
    return certaintyValid(e, id) ? e : null;
  } catch (e) { return null; }
}
/* The printed parts of one entry: the chance of the option it favours as a whole percent, rounded down (as the pipeline's own
   formatter does, so a printed figure never overstates and never crosses a word's threshold) and clamped to 1..99; the word,
   read off that chance with the block's scale (under 60% a coin flip, and always a coin flip at 55% or under); and the 80% range
   of that option's margin in whole points with signs (the entry stores the margin of a over b, so a range for b is the same
   range turned round). scale is PRE.certainty.scale; without a valid one the design's default is used. */
function certaintyText(entry, scale) {
  const none = function () { return { ok: false, pct: 0, option: "", other: "", word: "", lo: 0, hi: 0, approx: false, beyond: false, line: "" }; };
  const out = none();
  try {
    if (!certaintyValid(entry, null)) return out;
    const fa = entry.favours === "a", q = fa ? entry.p : 1 - entry.p;
    const pct = Math.min(99, Math.max(1, Math.floor(q * 100 + 1e-9)));
    const sc = certScale(scale);
    let wi = 0; while (wi < sc.length && q >= sc[wi]) wi++;
    const lo = Math.round(fa ? entry.p10 : -entry.p90), hi = Math.round(fa ? entry.p90 : -entry.p10);
    const sg = function (x) { return x > 0 ? "+" + x : x < 0 ? "−" + Math.abs(x) : "0"; };
    out.pct = pct; out.option = fa ? entry.a : entry.b; out.other = fa ? entry.b : entry.a;
    out.word = pct <= 55 || wi === 0 ? "a coin flip" : CERT_WORDS[wi];
    out.lo = lo === 0 ? 0 : lo; out.hi = hi === 0 ? 0 : hi;
    out.approx = entry.basis.approx.length > 0; out.beyond = entry.beyondRecord === true;
    const h2h = entry.game === "draft" && /^h2h/.test(String(entry.kind || ""));
    out.line = "How sure: " + pct + "% that " + (h2h ? out.option + " comes out ahead" : "the better call is " + out.option) + " (" + out.word + "). 80% range " + sg(out.lo) + " to " + sg(out.hi) + " points" +
      (out.approx ? " (part approximated)" : "") + (out.beyond ? "; beyond what the record can test" : "") + ".";
    out.ok = true;
  } catch (e) { return none(); }
  return out;
}
/* The calibration scorecard (PRE.calibration), for the plan it was built on. Each row is copied field by field and checked; a
   row that fails a check is left out and counted (left), so the card can say so; with no row left the card is not drawn. */
function calibrationView(mc) {
  const none = function () { return { ok: false, at: "", window: null, rows: [], left: 0, ledger: null, limits: [] }; };
  const out = none();
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const str = function (v, max) { return typeof v === "string" && v.trim().length > 0 && v.length <= max && !/undefined|NaN|\[object Object\]/.test(v); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || typeof mc.PLAN.hash !== "string" || !mc.PLAN.hash) return out;
    const K = mc.PRE.calibration;
    if (!isO(K) || typeof K.hash !== "string" || K.hash !== mc.PLAN.hash || typeof K.at !== "string" || !isFinite(Date.parse(K.at)) || !Array.isArray(K.rows)) return out;
    const W = K.window;
    out.window = isO(W) && fin(W.from) && fin(W.to) && fin(W.weeks) && W.from <= W.to ? { from: W.from, to: W.to, weeks: W.weeks } : null;
    const iv = function (x) { return isO(x) && fin(x.v) && fin(x.lo) && fin(x.hi) && x.lo <= x.hi ? { v: x.v, lo: x.lo, hi: x.hi } : null; };
    const METHODS = ["identity", "linear", "isotonic", "beta", "spread", "conformal", "none"];
    const VERDICTS = ["within error", "corrected", "off", "cannot be scored yet"];
    K.rows.forEach(function (r) {
      const left = function () { out.left++; };
      if (out.rows.length >= 40 || !isO(r) || !str(r.id, 60) || ["both", "classic", "draft"].indexOf(r.game) < 0 || !str(r.what, 120) || !str(r.metric, 120)) return left();
      if (!(r.target === null || r.target === undefined || fin(r.target))) return left();
      const hasCal = r.cal !== null && r.cal !== undefined, raw = iv(r.raw), cal = hasCal ? iv(r.cal) : null;
      if (!raw || (hasCal && !cal) || !isO(r.n) || !fin(r.n.weeks) || !fin(r.n.obs)) return left();
      if (METHODS.indexOf(r.method) < 0 || VERDICTS.indexOf(r.verdict) < 0) return left();
      out.rows.push({ id: r.id, game: r.game, what: r.what, metric: r.metric, target: fin(r.target) ? r.target : null, raw: raw, cal: cal,
        n: { weeks: r.n.weeks, obs: r.n.obs }, method: r.method, verdict: r.verdict, note: str(r.note, 400) ? r.note : "" });
    });
    const L = K.ledger;
    out.ledger = isO(L) && fin(L.rows) && fin(L.resolved) ? { rows: L.rows, resolved: L.resolved, brier: fin(L.brier) ? L.brier : null,
      coverage80: fin(L.coverage80) ? L.coverage80 : null, note: str(L.note, 400) ? L.note : "" } : null;
    out.limits = (Array.isArray(K.limits) ? K.limits : []).filter(function (s) { return str(s, 400); }).slice(0, 12);
    out.at = K.at;
    out.ok = out.rows.length > 0;
  } catch (e) { return none(); }
  return out;
}
/* E-229: the claims model's land odds are not printed where the scorecard carries the record. On the lodged claims that were
   not certain by rule the model's odds scored worse than a flat rate (PRE.calibration.maps["land-odds"]: flat, its interval and
   n; the claims the model itself put at 100% did not all land either). So a claim that is certain by rule, which means the
   manager picks first and it is the first line on his list, says "by rule"; every other first choice prints the flat rate as
   the simplest fraction within two points; a backup prints none (it is reached only when its first choice is taken). Nothing
   prints 100%. Without the map (an older block, another plan's) the model's own figure prints, capped at 99%. */
/* E-229: a simulated share never prints 0% or 100% (N5): under 1% and over 99% say so. */
function racePc(x) { const v = Math.round(Number(x) * 100); return !isFinite(v) ? "—" : v < 1 ? "under 1%" : v > 99 ? "over 99%" : v + "%"; }
function landOddsView(mc) {
  const none = function () { return { ok: false, flat: null, lo: null, hi: null, n: 0, landed: 0, mcN: 0, mcOf: 0, bModel: null, bFlat: null }; };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || typeof mc.PLAN.hash !== "string" || !mc.PLAN.hash) return none();
    const K = mc.PRE.calibration;
    if (!isO(K) || K.hash !== mc.PLAN.hash || !isO(K.maps) || !isO(K.maps["land-odds"])) return none();
    const p = K.maps["land-odds"].params;
    if (!isO(p) || !fin(p.flat) || !(p.flat > 0 && p.flat < 1) || !fin(p.lo) || !fin(p.hi) || p.lo < 0 || p.hi > 1 || !(p.lo <= p.flat && p.flat <= p.hi) || !fin(p.n) || !(p.n >= 1) || p.n !== Math.round(p.n)) return none();
    const out = none();
    out.ok = true; out.flat = p.flat; out.lo = p.lo; out.hi = p.hi; out.n = p.n; out.landed = Math.round(p.flat * p.n);
    const c = p.certain, b = p.brier;
    if (isO(c) && fin(c.landed) && fin(c.of) && c.of >= 1 && c.landed >= 0 && c.landed <= c.of) { out.mcN = c.landed; out.mcOf = c.of; }
    if (isO(b) && fin(b.model) && fin(b.flat) && b.model >= 0 && b.flat >= 0) { out.bModel = b.model; out.bFlat = b.flat; }
    return out;
  } catch (e) { return none(); }
}
/* One Lands cell. x is the model's own odds for the line (0..1, anything else prints a dash); o.backup marks a backup line and
   o.byRule a claim that is certain by rule. kind says which figure was printed: "rule", "flat", "backup", "model" or "none". */
function landOddsText(lv, x, o) {
  const out = function (text, kind, num, den) { return { text: text, kind: kind, num: num || 0, den: den || 0 }; };
  if (typeof x !== "number" || !isFinite(x) || x < 0 || x > 1) return out("—", "none");
  const cap = function (q) { return Math.min(99, Math.round(q * 100)) + "%"; };
  if (!lv || lv.ok !== true) return out(cap(x), "model");
  if (o && o.backup === true) return out("—", "backup");
  if (o && o.byRule === true) return out("by rule", "rule");
  for (let d = 2; d <= 10; d++) { const n = Math.round(lv.flat * d); if (n > 0 && n < d && Math.abs(n / d - lv.flat) <= 0.02) return out(n + "/" + d, "flat", n, d); }
  return out(cap(lv.flat), "flat");
}
function CertaintyLine(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("CertaintyLine: props must be an object");
  if (typeof props.testid !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(props.testid)) throw new TypeError("CertaintyLine: testid");
  if (props.lead !== undefined && (typeof props.lead !== "string" || !/^[A-Za-z0-9 ]{1,40}:$/.test(props.lead))) throw new TypeError("CertaintyLine: lead");
  if (props.scale !== undefined && !Array.isArray(props.scale)) throw new TypeError("CertaintyLine: scale");
  const t = certaintyText(props.entry, props.scale);
  if (!t.ok) throw new TypeError("CertaintyLine: entry is not a certainty entry");
  /* the line is text and nothing else (the suites read it as the text of its div); the bar is its sibling, directly beneath */
  return [
    <div key="line" className="cert" data-testid={props.testid} data-pct={String(t.pct)}>{(props.lead ? props.lead + " " : "") + t.line}</div>,
    <SureBar key="bar" entry={props.entry} scale={props.scale} />
  ];
}
/* 4D (4 Dec 2026, the manager's asks for a pitch view, a season runway and certainty range bars): three drawn views.
   Each draws numbers the app already holds and prints beside it; none computes a figure of its own. Classic and Draft are
   never drawn on one chart or summed (N3): a pitch belongs to one game and says which; the runway is Classic only. Every
   one has a text equivalent in aria-label. Helpers are total (junk in, nothing out); the components refuse a junk props
   object with a TypeError, as every component here does, except SureBar, which draws nothing for an entry that is not one. */
const PV_ROWS = [{ k: 1, y: 0.95 }, { k: 2, y: 0.73 }, { k: 3, y: 0.51 }, { k: 4, y: 0.29 }];
const PV_H = 288, PV_D = 720, PV_TILT = 20;   // the plane's height in px, the CSS perspective in px, and its rotateX in degrees (the same three numbers as .pv-3d and .pv-plane)
const PV_LINE_WORD = { 1: "Goalkeeper", 2: "Defenders", 3: "Midfielders", 4: "Forwards" };
const PV_STATUS_WORD = { d: "doubtful", i: "injured", s: "suspended", u: "unavailable", n: "not in the squad" };
const PV_JUNK = /undefined|NaN|\[object|Infinity/;
const RW_CHIPS = ["", "WC", "FH", "BB", "TC"];
const RW_CHIP_NAME = { WC: "Wildcard", FH: "Free Hit", BB: "Bench Boost", TC: "Triple Captain" };
const RW_W = 288, RW_H = 124, RW_BASE = 98, RW_TOP = 74, RW_PAD = 8;
const SB_W = 160, SB_H = 28, SB_BAR = 14, SB_PAD = 8, SB_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
/* the bar's scale: the smallest step at or above the larger end of the printed range, so a narrow call and a wide one look
   different and the three labels under the bar (−S, 0, +S) say what the width means (the v46 review) */
function sbScale(big) {
  const b = typeof big === "number" && isFinite(big) ? Math.max(1, Math.abs(big)) : 1;   // total: junk reads as the smallest scale
  for (let i = 0; i < SB_STEPS.length; i++) if (b <= SB_STEPS[i]) return SB_STEPS[i];
  return Math.min(1e9, Math.ceil(b / 1000) * 1000);
}
function rnd2(v) { const n = Number(v); return isFinite(n) && Math.abs(n) < 1e9 ? Math.round(n * 100) / 100 : 0; }
/* One player as the pitch draws him: the app's own name for him, his line (1 to 4), C or V, and his flag by the same rule as
   everywhere (status not "a", or a chance of playing under 100). flagEl is an element-shaped object { status, chance }. */
function pitchPerson(id, name, full, team, pos, tag, flagEl) {
  try {
    const n = Number(id), p = Number(pos);
    const nm = typeof name === "string" ? name.trim().slice(0, 40) : "";
    if (!isFinite(n) || [1, 2, 3, 4].indexOf(p) < 0 || !nm || PV_JUNK.test(nm)) return null;
    const fl = flagInfo(flagEl);
    let flag = null;
    if (fl.flagged) {
      const gone = fl.chance === 0 || ["i", "s", "u", "n"].indexOf(fl.status) >= 0;
      flag = { sev: gone ? "pnk" : "amb", text: (PV_STATUS_WORD[fl.status] || (gone ? "out" : "doubtful")) + (fl.chance !== null ? " " + Math.round(fl.chance) + "%" : "") };
    }
    const fn = typeof full === "string" && full.trim() && !PV_JUNK.test(full) ? full.trim().slice(0, 60) : nm;
    const tm = typeof team === "string" && team && !PV_JUNK.test(team) ? team.slice(0, 5) : "";
    return { id: n, name: nm, full: fn, team: tm, pos: p, tag: tag === "C" || tag === "V" ? tag : "", flag: flag };
  } catch (e) { return null; }
}
/* Where a point of the pitch lands on the screen under the plane's own transform (rotateX about the bottom edge, seen through
   perspective from the middle of the box): fx across and fy down, each 0 to 1, as a left in percent and a top in px. The
   players stand in a flat layer on these spots, so the CSS 3D context holds the field alone. Total. */
function pitchSpot(fx, fy) {
  const a = Number(fx), b = Number(fy);
  if (!isFinite(a) || !isFinite(b)) return { left: 50, top: 0 };
  const x = Math.max(0, Math.min(1, a)), y = Math.max(0, Math.min(1, b)), th = (PV_TILT * Math.PI) / 180;
  const d = PV_H * (1 - y), f = PV_D / (PV_D + d * Math.sin(th)), cy = PV_H / 2;
  return { left: rnd2(50 + (x * 100 - 50) * f), top: rnd2(cy + (PV_H - d * Math.cos(th) - cy) * f) };
}
/* v46 re-check: a long single-word surname wraps at a syllable, not at the last letter that fits ("Verbrugg/en"). A soft hyphen goes
   before the consonant nearest the middle that starts a syllable (a consonant before a vowel, or before r, l or h and a vowel), never
   inside an onset such as "br", with at least three letters each side; names under nine letters, or with a space or a hyphen, are
   left alone. The browser shows the hyphen only when it breaks there. */
const PV_VOW = /[aeiouyàáâäãåæèéêëìíîïòóôöõøùúûüýÿ]/i, PV_LET = /[a-zà-ÿćčđšž]/i;
function pvBreak(name) {
  if (typeof name !== "string") return "";   // total: only a name is broken; anything else draws nothing
  const s = name;
  if (s.length < 9 || s.length > 40 || /[\s\-\u00AD]/.test(s)) return s;
  const cons = function (c) { return !!c && PV_LET.test(c) && !PV_VOW.test(c); }, mid = s.length / 2;
  let best = -1;
  for (let i = 3; i <= s.length - 3; i++) {
    const c = s[i], n1 = s[i + 1], n2 = s[i + 2];
    if (!cons(c) || (/[rlh]/i.test(c) && cons(s[i - 1]))) continue;
    if (!(PV_VOW.test(n1 || "") || (/[rlh]/i.test(n1 || "") && PV_VOW.test(n2 || "")))) continue;
    if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  }
  return best < 0 ? s : s.slice(0, best) + "\u00AD" + s.slice(best);
}
function pitchPersonOk(p) {
  return !!p && typeof p === "object" && !Array.isArray(p) && typeof p.id === "number" && isFinite(p.id) &&
    typeof p.name === "string" && p.name.length >= 1 && p.name.length <= 40 && !PV_JUNK.test(p.name) &&
    typeof p.full === "string" && p.full.length >= 1 && p.full.length <= 60 && !PV_JUNK.test(p.full) &&
    typeof p.team === "string" && p.team.length <= 5 && !PV_JUNK.test(p.team) &&
    [1, 2, 3, 4].indexOf(p.pos) >= 0 && (p.tag === "" || p.tag === "C" || p.tag === "V") &&
    (p.flag === null || (!!p.flag && typeof p.flag === "object" && (p.flag.sev === "amb" || p.flag.sev === "pnk") && typeof p.flag.text === "string" && p.flag.text.length <= 40 && !PV_JUNK.test(p.flag.text)));
}
/* The Draft pitch's people: the as-is eleven and bench exactly as the df-asis panel prints them (asIsDraft), named from the same
   elements. A player the snapshot does not hold leaves the pitch undrawn (the panel's own lines still print). */
function draftPitchPeople(v, ctx) {
  try {
    if (!v || v.ok !== true || !Array.isArray(v.xi) || v.xi.length !== 11 || !Array.isArray(v.bench) || !ctx || !ctx.els) return null;
    const one = function (id) { const el = ctx.els[id]; return el ? pitchPerson(id, el.web_name, el.web_name, teamOf(ctx, id), el.element_type, "", el) : null; };
    const xi = v.xi.map(one), subs = v.bench.map(one);
    return xi.every(Boolean) && subs.every(Boolean) ? { xi: xi, subs: subs } : null;
  } catch (e) { return null; }
}
/* The pitch. xi is the eleven (one keeper, 3-5 defenders, 2-5 midfielders, 1-3 forwards), subs the bench strip in the order the
   app prints it (outfield in order, the keeper last). tag is "C" or "V" in Classic only: Draft has no captain. The 3D tilt is
   CSS perspective and rotateX on the field, static; the players stand in a flat layer on the spots pitchSpot projects. */
function PitchView(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("PitchView: props must be an object");
  if (props.game !== "Classic" && props.game !== "Draft") throw new TypeError("PitchView: game");
  if (typeof props.caption !== "string" || props.caption.length < 1 || props.caption.length > 220 || PV_JUNK.test(props.caption)) throw new TypeError("PitchView: caption");
  if (!Array.isArray(props.xi) || props.xi.length !== 11 || !props.xi.every(pitchPersonOk)) throw new TypeError("PitchView: xi must be eleven players");
  if (!Array.isArray(props.subs) || props.subs.length > 7 || !props.subs.every(pitchPersonOk)) throw new TypeError("PitchView: subs");
  const xi = props.xi, subs = props.subs, all = xi.concat(subs);
  const by = function (k) { return xi.filter(function (p) { return p.pos === k; }); };
  const caps = all.filter(function (p) { return p.tag === "C"; }), vices = all.filter(function (p) { return p.tag === "V"; });
  const ids = all.map(function (p) { return p.id; });
  if (by(1).length !== 1 || by(2).length < 3 || by(2).length > 5 || by(3).length < 2 || by(3).length > 5 || by(4).length < 1 || by(4).length > 3) throw new TypeError("PitchView: xi is not a legal eleven");
  if (ids.some(function (id, i) { return ids.indexOf(id) !== i; })) throw new TypeError("PitchView: a player twice");
  if (props.game === "Draft" ? caps.length + vices.length > 0 : caps.length > 1 || vices.length > 1 || subs.some(function (p) { return p.tag !== ""; })) throw new TypeError("PitchView: armband");
  let outN = 0;
  const shirt = subs.map(function (p) { return p.pos === 1 ? "GK" : String(++outN); });   // outfield places 1, 2, 3 in the printed order; the keeper is marked GK wherever he stands
  const title = function (p) { return p.full + " · " + (POS_NAME[p.pos] || "") + (p.team ? " " + p.team : "") + (p.flag ? " · " + p.flag.text : ""); };
  const flagged = all.filter(function (p) { return p.flag; });
  const label = props.caption + ". " + [1, 2, 3, 4].map(function (k) { return PV_LINE_WORD[k] + " " + by(k).map(function (p) { return p.name; }).join(", "); }).join(". ") + "." +
    (caps.length ? " Captain " + caps[0].name + (vices.length ? ", vice " + vices[0].name : "") + "." : "") +
    (flagged.length ? " Flagged: " + flagged.map(function (p) { return p.name + " (" + p.flag.text + ")"; }).join(", ") + "." : "") +
    (subs.length ? " Bench in order: " + subs.map(function (p, i) { return p.pos === 1 ? "goalkeeper " + p.name : shirt[i] + " " + p.name; }).join(", ") + "." : "");
  const badge = function (p) {
    return [p.tag ? <b key="t" className="pv-t">{p.tag}</b> : null, p.flag ? <i key="f" className={"pv-f pv-f-" + p.flag.sev}>!</i> : null];
  };
  return (
    <div className="pv" data-testid={props.game === "Draft" ? "pitch-draft" : "pitch-classic"} data-game={props.game.toLowerCase()} role="img" aria-label={label}>
      <div className="pv-cap">{props.caption}</div>
      <div className="pv-3d">
        <div className="pv-plane">
          <svg className="pv-field" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <rect className="pv-g" x="0" y="0" width="100" height="100" rx="3" />
            <rect className="pv-s" x="0" y="14.3" width="100" height="14.3" />
            <rect className="pv-s" x="0" y="42.9" width="100" height="14.3" />
            <rect className="pv-s" x="0" y="71.5" width="100" height="14.3" />
            <rect className="pv-l" x="3" y="3" width="94" height="94" />
            <line className="pv-l" x1="3" y1="50" x2="97" y2="50" />
            <circle className="pv-l" cx="50" cy="50" r="9" />
            <rect className="pv-l" x="26" y="3" width="48" height="15" />
            <rect className="pv-l" x="26" y="82" width="48" height="15" />
            <rect className="pv-l" x="38" y="3" width="24" height="6" />
            <rect className="pv-l" x="38" y="91" width="24" height="6" />
          </svg>
        </div>
        <div className="pv-over">
          {PV_ROWS.map(function (row) {
            const line = by(row.k);
            const span = line.length > 1 ? rnd2((pitchSpot(1, row.y).left - pitchSpot(0, row.y).left) / line.length) : null;
            const wide = span === null ? "88px" : "min(88px, calc(" + span + "cqw - 2px))";
            return line.map(function (p, i) {
              const at = pitchSpot((i + 0.5) / line.length, row.y);
              return (
                <div key={p.id} className="pv-p" data-pid={p.id} data-line={row.k} data-rn={line.length} data-tag={p.tag || undefined} data-flag={p.flag ? p.flag.sev : undefined}
                  title={title(p)} style={{ left: at.left + "%", top: at.top + "px", width: wide }}>
                  <span className="pv-sh" aria-hidden="true">{badge(p)}</span>
                  <span className="pv-n">{pvBreak(p.name)}</span>
                </div>
              );
            });
          })}
        </div>
      </div>
      {subs.length ? (
        <div className="pv-bn" data-bench="true">
          <span className="pv-bl">Bench</span>
          {subs.map(function (p, i) {
            return (
              <div key={p.id} className="pv-p pv-pb" data-pid={p.id} data-line={p.pos} data-bn={i + 1} data-flag={p.flag ? p.flag.sev : undefined} title={title(p)}>
                <span className="pv-sh" aria-hidden="true">{shirt[i]}{p.flag ? <i className={"pv-f pv-f-" + p.flag.sev}>!</i> : null}</span>
                <span className="pv-n">{pvBreak(p.name)}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
/* The runway's bars: one per planned week, in the plan's own order (the current week first), the height proportional to the
   week's expected points (the figure the week table prints), from the baseline at zero. Each bar is an extruded box drawn in
   three faces. weeks: [{ gw, ep, chip ("" | WC | FH | BB | TC), cap }]. Not a legal list: ok false. */
/* The week table's figure and the runway's are one formatter's (N2c, E-238): expected points to one decimal, "62.0" and
   never "62". Total: anything that is not a finite number reads as a dash. */
function xpFig(x) { return typeof x === "number" && isFinite(x) ? (Math.round(x * 10) / 10).toFixed(1) : "—"; }
function runwayGeom(weeks) {
  const none = { ok: false, w: RW_W, h: RW_H, base: RW_BASE, stride: 1, bars: [] };
  try {
    if (!Array.isArray(weeks) || weeks.length < 1 || weeks.length > 40) return none;
    const bad = weeks.some(function (x) {
      return !x || typeof x !== "object" || Array.isArray(x) || !Number.isInteger(x.gw) || x.gw < 1 || x.gw > 60 || typeof x.ep !== "number" || !isFinite(x.ep) || Math.abs(x.ep) > 1000 ||
        RW_CHIPS.indexOf(x.chip) < 0 || typeof x.cap !== "string" || x.cap.length > 40 || PV_JUNK.test(x.cap);
    });
    if (bad) return none;
    const n = weeks.length, top = Math.max.apply(null, weeks.map(function (x) { return x.ep; })), slot = (RW_W - 2 * RW_PAD) / n;
    const bw = Math.max(6, Math.min(26, slot * 0.58)), dx = Math.min(7, bw * 0.3), dy = dx * 0.6;
    const bars = weeks.map(function (x, i) {
      const hh = top > 0 && x.ep > 0 ? (x.ep / top) * RW_TOP : 0, bx = RW_PAD + slot * i + (slot - bw - dx) / 2;
      return { gw: x.gw, ep: x.ep, chip: x.chip, cap: x.cap, hh: rnd2(hh), bx: rnd2(bx), bw: rnd2(bw), dx: rnd2(dx), dy: rnd2(dy), cx: rnd2(bx + (bw + dx) / 2) };
    });
    return { ok: true, w: RW_W, h: RW_H, base: RW_BASE, stride: slot >= 18 ? 1 : Math.ceil(18 / slot), bars: bars };
  } catch (e) { return none; }
}
/* Whether the person has asked for less motion. force (true or false) overrides the query, for a render that has no window. */
function usePrefersReducedMotion(force) {
  const q = function () {
    try { return typeof window !== "undefined" && !!window && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches === true; } catch (e) { return false; }
  };
  const [r, setR] = React.useState(q);
  React.useEffect(function () {
    try {
      const m = typeof window !== "undefined" && window && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
      if (!m) return undefined;
      const f = function () { setR(m.matches === true); };
      if (typeof m.addEventListener === "function") { m.addEventListener("change", f); return function () { m.removeEventListener("change", f); }; }
      if (typeof m.addListener === "function") { m.addListener(f); return function () { m.removeListener(f); }; }
    } catch (e) { /* the query is a courtesy */ }
    return undefined;
  }, []);
  return typeof force === "boolean" ? force : r;
}
/* The season runway: the plan of record's weeks as extruded bars, chip weeks labelled and coloured. Play steps a highlight
   through the weeks once, about 600 ms a week, and says that week's figure, captain and chip in one short line; Pause stops
   it. A plan of one week has nothing to play through, so Play is not drawn there (E-313).
   Time is the fourth dimension, never the only way to read a figure: under reduced motion Play is not drawn and the
   bars are static and unhighlighted. The timer is one timeout at a time, cleared on pause, on the end and on unmount. */
function SeasonRunway(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("SeasonRunway: props must be an object");
  if (props.reduced !== undefined && typeof props.reduced !== "boolean") throw new TypeError("SeasonRunway: reduced");
  const g = runwayGeom(props.weeks);
  if (!g.ok) throw new TypeError("SeasonRunway: weeks");
  const asked = usePrefersReducedMotion(props.reduced);
  const [at, setAt] = React.useState(-1);
  const [playing, setPlaying] = React.useState(false);
  const n = g.bars.length;
  React.useEffect(function () {
    if (!playing) return undefined;
    if (asked) { setPlaying(false); setAt(-1); return undefined; }
    const t = setTimeout(function () { if (at < n - 1) setAt(at + 1); else { setPlaying(false); setAt(-1); } }, 600);
    return function () { clearTimeout(t); };
  }, [playing, at, n, asked]);
  const toggle = function () {
    if (playing) { setPlaying(false); return; }
    if (at < 0 || at >= n - 1) setAt(0);
    setPlaying(true);
  };
  const one1 = xpFig;
  const label = "Season runway, Classic: expected points for each planned gameweek, the current week first. " +
    g.bars.map(function (b) { return "GW" + b.gw + " " + one1(b.ep) + (b.chip ? " " + RW_CHIP_NAME[b.chip] : "") + ", captain " + b.cap; }).join("; ") + ".";
  const cur = at >= 0 && at < n ? g.bars[at] : null;
  const pts = function (a) { return a.map(function (q) { return rnd2(q[0]) + "," + rnd2(q[1]); }).join(" "); };
  return (
    <div className="rw" data-testid="plan-runway" data-game="classic">
      {asked || n < 2 ? null : (
        <div className="rw-top">
          <button className="btn-sm btn-ic rw-play" data-testid="plan-runway-play" aria-label="Play the runway week by week" aria-pressed={playing ? "true" : "false"} onClick={toggle}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
          <div className="rw-now" data-testid="plan-runway-now">{cur ? "GW" + cur.gw + " · " + one1(cur.ep) + " xP · captain " + cur.cap + (cur.chip ? " · " + cur.chip : "") : ""}</div>
        </div>
      )}
      <svg className="rw-svg" width={g.w} height={g.h} viewBox={"0 0 " + g.w + " " + g.h} role="img" aria-label={label} focusable="false">
        <line className="rw-base" x1={RW_PAD} x2={g.w - RW_PAD} y1={g.base} y2={g.base} />
        {g.bars.map(function (b, i) {
          const yt = rnd2(g.base - b.hh), xr = rnd2(b.bx + b.bw);
          return (
            <g key={b.gw + "-" + i} className={"rw-bar rw-c-" + (b.chip || "no") + (i === 0 ? " rw-first" : "") + (cur ? (i === at ? " rw-on" : " rw-off") : "")}
              data-gw={b.gw} data-ep={xpFig(b.ep)} data-h={b.hh} data-chip={b.chip || undefined}>
              <polygon className="rw-s" points={pts([[xr, yt], [xr + b.dx, yt - b.dy], [xr + b.dx, g.base - b.dy], [xr, g.base]])} />
              <rect className="rw-f" x={b.bx} y={yt} width={b.bw} height={b.hh} />
              <polygon className="rw-t" points={pts([[b.bx, yt], [xr, yt], [xr + b.dx, yt - b.dy], [b.bx + b.dx, yt - b.dy]])} />
              {b.chip ? <text className="rw-ch" x={b.cx} y={rnd2(yt - b.dy - 3)}>{b.chip}</text> : null}
              {i % g.stride === 0 ? <text className="rw-gw" x={b.cx} y={g.base + 14}>{b.gw}</text> : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
/* The certainty bar beside a "How sure" line: the 80% range of the named option's margin (p10 to p90, the numbers the line
   prints, turned round when the entry favours its second option), a zero line, and the mean as a dot. The scale is the bar's
   own, symmetric about zero: the larger of |p10| and |p90| reaches SB_PAD short of the edge. Right of zero is where the named
   option is the better call, tinted green, the other side pink at low opacity; a coin flip (the line's own word) is drawn
   neutral with the zero line inside a band. An entry that is not an entry draws nothing. */
function sureBarGeom(entry, scale) {
  const none = { ok: false };
  try {
    const t = certaintyText(entry, scale);
    if (!t.ok) return none;
    const flip = entry.favours === "b", sg = flip ? -1 : 1;
    // the printed figures, as the line rounds them (certaintyText), so the bar and the words beside it are the same numbers
    const lo = t.lo, hi = t.hi;
    const mean = typeof entry.mean === "number" && isFinite(entry.mean) ? (Math.round(sg * entry.mean) || 0) : null;
    const span = sbScale(Math.max(Math.abs(lo), Math.abs(hi), 1)), half = SB_W / 2 - SB_PAD, zero = SB_W / 2;
    const at = function (v) { return rnd2(zero + (Math.max(-span, Math.min(span, v)) / span) * half); };
    const sgn = function (v) { return v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0"; };
    const label = "Margin of " + t.option + " over " + t.other + ": 80% range " + sgn(t.lo) + " to " + sgn(t.hi) + " points" +
      (mean === null ? "" : ", mean " + sgn(Math.round(mean) === 0 ? 0 : Math.round(mean))) + (t.word === "a coin flip" ? ", a coin flip, zero inside the band" : ", right of zero favours " + t.option) + "; the scale runs from −" + span + " to +" + span + ".";
    return { ok: true, w: SB_W, h: SB_H, flip: flip, coin: t.word === "a coin flip", span: rnd2(span), zero: zero, pxLo: at(lo), pxHi: at(hi), pxMean: mean === null ? null : at(mean), label: label };
  } catch (e) { return none; }
}
function SureBar(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("SureBar: props must be an object");
  const g = sureBarGeom(props.entry, props.scale);
  if (!g.ok) return null;
  return (
    <svg className={"sb" + (g.coin ? " sb-coin" : "")} data-testid="sure-bar" width={g.w} height={g.h} viewBox={"0 0 " + g.w + " " + g.h} role="img" aria-label={g.label} focusable="false"
      data-favours={props.entry.favours} data-kind={g.coin ? "coin" : "call"} data-span={g.span} data-zero={g.zero} data-lo={g.pxLo} data-hi={g.pxHi} data-mean={g.pxMean === null ? undefined : g.pxMean}>
      <rect className={g.coin ? "sb-n" : "sb-o"} x="0" y="0" width={g.zero} height={SB_BAR} />
      <rect className={g.coin ? "sb-n" : "sb-f"} x={g.zero} y="0" width={g.w - g.zero} height={SB_BAR} />
      {g.coin ? <rect className="sb-band" x={g.zero - 12} y="0" width="24" height={SB_BAR} /> : null}
      <rect className="sb-r" x={g.pxHi - g.pxLo < 2 ? rnd2((g.pxLo + g.pxHi) / 2 - 1) : g.pxLo} y="3" width={g.pxHi - g.pxLo < 2 ? 2 : rnd2(g.pxHi - g.pxLo)} height="8" />
      {!g.coin && g.pxLo < g.zero ? <rect className="sb-rl" x={g.pxLo} y="3" width={rnd2(Math.min(g.pxHi, g.zero) - g.pxLo)} height="8" /> : null}
      {!g.coin && g.pxHi > g.zero ? <rect className="sb-rr" x={rnd2(Math.max(g.pxLo, g.zero))} y="3" width={rnd2(g.pxHi - Math.max(g.pxLo, g.zero))} height="8" /> : null}
      <line className="sb-z" x1={g.zero} x2={g.zero} y1="0" y2={SB_BAR} />
      {g.pxMean === null ? null : <circle className="sb-m" cx={g.pxMean} cy="7" r="3" />}
      <text className="sb-l" x={SB_PAD} y={g.h - 2} textAnchor="start">{"−" + g.span}</text>
      <text className="sb-l" x={g.zero} y={g.h - 2} textAnchor="middle">0</text>
      <text className="sb-l" x={g.w - SB_PAD} y={g.h - 2} textAnchor="end">{"+" + g.span}</text>
    </svg>
  );
}
/* 4D — END */
/* How the chances are made, the evidence for them, and their limits. ids names the entries the panel prints: only their limits
   are listed, every one of them (no cap), a limit two or more of them share once, and each entry's own under its label (labels
   maps an id to the panel's own name for it, else "a or b"). game ("classic" or "draft") keeps the entries to that game (N3);
   without ids every entry of the game is listed. */
function CertaintyNote(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("CertaintyNote: props must be an object");
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  const cert = props.cert;
  if (!isO(cert) || !isO(cert.cal) || !isO(cert.entries)) throw new TypeError("CertaintyNote: cert is not a certainty block");
  if (typeof props.testid !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(props.testid)) throw new TypeError("CertaintyNote: testid");
  if (props.game !== undefined && props.game !== "classic" && props.game !== "draft") throw new TypeError("CertaintyNote: game");
  if (props.ids !== undefined && (!Array.isArray(props.ids) || !props.ids.every(function (x) { return typeof x === "string"; }))) throw new TypeError("CertaintyNote: ids");
  if (props.labels !== undefined && !isO(props.labels)) throw new TypeError("CertaintyNote: labels");
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  const okS = function (v, max) { return typeof v === "string" && v.trim().length > 0 && v.length <= max && !/undefined|NaN|\[object Object\]/.test(v); };
  const K = cert.cal, cov = isO(K.coverage80) ? K.coverage80 : {};
  const pc = function (x) { return Math.round(x * 100) + "%"; };
  const win = okS(K.window, 40) ? K.window : "";
  const method = [
    "Each call is played out " + (fin(cert.n) && cert.n > 0 ? grp(cert.n) + " times" : "many times") + " on the same simulated matches for both options, so the luck they share cancels out.",
    "The model's own error is then added once, sized from how far its forecasts missed " + (win ? "in " + win : "on the record") + ", and each expected margin is pulled towards zero as far as that record says it should be.",
    "The chance printed is how often the named option comes out ahead, never shown below 1% or above 99%; the 80% range holds that option's margin in eight cases out of ten."
  ];
  const ev = [];
  if (fin(cov.raw1) && fin(cov.w1) && fin(cov.raw3) && fin(cov.w3)) {
    ev.push("On the record the 80% ranges covered " + pc(cov.raw1) + " of outcomes one week ahead before calibration and " + pc(cov.w1) + " after; three weeks ahead, " + pc(cov.raw3) + " before and " + pc(cov.w3) + " after.");
  }
  if (fin(K.rmse) && fin(K.benchRmse)) ev.push("Player error: " + K.rmse.toFixed(2) + " points a player a week, against about " + K.benchRmse.toFixed(2) + " for an outside benchmark whose player pool is not known (indicative only).");
  if (fin(K.origins) && fin(K.playerWeeks)) ev.push("Fitted on " + grp(K.origins) + " deadlines" + (win ? " (" + win + ")" : "") + (fin(K.originsRebuilt) && K.originsRebuilt > 0 && K.originsRebuilt < K.origins ? ", " + K.originsRebuilt + " of them rebuilt as the engine would have made them before any forecast was issued," : "") + " and " + grp(K.playerWeeks) + " player-weeks.");
  if (fin(K.calSd) && fin(K.maxTested)) ev.push("A printed chance is itself uncertain by about " + Math.round(K.calSd * 100) + " points either way, and nothing above " + pc(K.maxTested) + " has been tested yet: a call beyond it says so.");
  // the entries printed: the ids given (each refused unless it is a sound entry of its own game), else every entry of the game
  const pick = (props.ids || Object.keys(cert.entries)).filter(function (id, i, a) {
    const e = cert.entries[id];
    return a.indexOf(id) === i && Object.prototype.hasOwnProperty.call(cert.entries, id) && certaintyValid(e, id) && (!props.game || e.game === props.game) && Array.isArray(e.basis.limits);
  });
  const limsOf = function (id) { const out = []; cert.entries[id].basis.limits.forEach(function (s) { if (okS(s, 400) && out.indexOf(s) < 0) out.push(s); }); return out; };
  const seen = {};
  pick.forEach(function (id) { limsOf(id).forEach(function (s) { seen[s] = (seen[s] || 0) + 1; }); });
  const shared = pick.length > 1 ? Object.keys(seen).filter(function (s) { return seen[s] > 1; }) : [];
  const own = pick.map(function (id) {
    const e = cert.entries[id], lb = props.labels && okS(props.labels[id], 80) ? props.labels[id] : e.a + " or " + e.b;
    return { id: id, label: lb, lims: limsOf(id).filter(function (s) { return shared.indexOf(s) < 0; }) };
  }).filter(function (g) { return g.lims.length > 0; });
  const ul = function (arr, k) { return <ul>{arr.map(function (s, i) { return <li key={k + i}>{s}</li>; })}</ul>; };
  return (
    <div className="cert-n" data-testid={props.testid}>
      <div data-testid={props.testid + "-method"}>{method.join(" ")}</div>
      {ev.length ? <div className="dim" data-testid={props.testid + "-evidence"}>{ev.join(" ")}</div> : null}
      {shared.length || own.length ? (
        <div data-testid={props.testid + "-limits"}>
          <div className="panel-k">Limits</div>
          {shared.length ? <div data-testid={props.testid + "-limits-shared"}><div className="dim">Every call here:</div>{ul(shared, "s")}</div> : null}
          {own.map(function (g) { return <div key={"o-" + g.id} data-testid={props.testid + "-limits-own"} data-id={g.id}><div className="dim">{g.label + ":"}</div>{ul(g.lims, "o" + g.id)}</div>; })}
        </div>
      ) : null}
    </div>
  );
}
/* The calibration scorecard: one row per measure, its raw value and its calibrated value each with a 90% range from resampling
   whole weeks, the weeks and observations behind it, and the verdict. A Classic-only or Draft-only row carries its game's tag and
   stands alone (N3). */
function CalibrationCard(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("CalibrationCard: props must be an object");
  const v = props.view;
  if (!v || typeof v !== "object" || Array.isArray(v) || v.ok !== true || !Array.isArray(v.rows) || typeof v.at !== "string" || !Array.isArray(v.limits)) throw new TypeError("CalibrationCard: view is not a calibration view");
  if (typeof props.testid !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(props.testid)) throw new TypeError("CalibrationCard: testid");
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  const okS = function (v2, max) { return typeof v2 === "string" && v2.trim().length > 0 && v2.length <= max && !/undefined|NaN|\[object Object\]/.test(v2); };
  // a value that rounds to zero prints without a sign (never "−0.00")
  const num = function (x) { if (!fin(x)) return "—"; const a = Math.abs(x), s = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2); return Number(s) === 0 ? s.replace("-", "") : s.charAt(0) === "-" ? "−" + s.slice(1) : s; };
  const ivOk = function (x) { return !!x && typeof x === "object" && fin(x.v) && fin(x.lo) && fin(x.hi); };
  const iv = function (x) { return ivOk(x) ? num(x.v) + " (" + num(x.lo) + " to " + num(x.hi) + ")" : "—"; };
  const HOW = { identity: "no fix needed", linear: "a straight-line fix", isotonic: "an order-keeping fit", beta: "a curve fitted to the misses", spread: "the spread rescaled", conformal: "ranges from past misses", none: "no fix" };
  const sast = function (iso) { const t = Date.parse(iso); if (!isFinite(t)) return ""; const d = new Date(t + 2 * 3600000);
    return d.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0") + " SAST"; };
  const W = v.window && typeof v.window === "object" && fin(v.window.from) && fin(v.window.to) ? v.window : null;
  const L = v.ledger && typeof v.ledger === "object" && fin(v.ledger.rows) && fin(v.ledger.resolved) ? v.ledger : null;
  const made = sast(v.at);
  const rows = v.rows.filter(function (r) { return !!r && typeof r === "object" && okS(r.what, 120) && okS(r.metric, 120) && ivOk(r.raw) && okS(r.verdict, 40); });
  const left = (fin(v.left) && v.left > 0 ? Math.round(v.left) : 0) + v.rows.length - rows.length;
  // the forecast ledger in counts: none resolved, too few to say (under eight), else the Brier score and how often the 80% ranges
  // held; never 100% and never a perfect score, so a range that has always held says so in words
  const ledgerText = function (L2) {
    const head = "Forecast ledger: " + grp(L2.rows) + " forecasts published, ";
    const note = okS(L2.note, 400) ? " " + L2.note : "";
    if (L2.resolved <= 0) return head + "none resolved yet." + note;
    if (L2.resolved < 8) return head + grp(L2.resolved) + " resolved: too few to say yet." + note;
    const br = fin(L2.brier) ? " Brier score " + (L2.brier < 0.0005 ? "below 0.001" : L2.brier.toFixed(3)) + " (a coin flip scores 0.250; lower is better)." : " No Brier score yet.";
    const cv = fin(L2.coverage80) ? (Math.round(L2.coverage80 * 100) >= 100 ? " Every settled 80% range has held so far." : " The 80% ranges held " + Math.round(L2.coverage80 * 100) + "% of the time.") : " No 80% range settled yet.";
    return head + grp(L2.resolved) + " resolved." + br + cv + note;
  };
  const cols = "minmax(0,1fr) minmax(0,1fr) 76px";
  return (
    <div className="cert-n" data-testid={props.testid}>
      <div className="dim">{"Forecasts made before each deadline, scored" + (W ? " on GW" + W.from + "–" + W.to + (fin(W.weeks) ? " (" + W.weeks + " weeks)" : "") : " on the record") + "; each range is 90%, from resampling whole weeks." + (made ? " Made " + made + "." : "") + " Nothing here is certified: every figure carries its error."}</div>
      <div className="tbl" data-testid={props.testid + "-rows"}>
        <Row head cols={cols}><span>Raw</span><span>Calibrated</span><span className="rt">Weeks · obs</span></Row>
        {rows.map(function (r, i) {
          const tagged = r.game === "classic" || r.game === "draft";
          return [
            <div key={"k" + i} className="fck" data-testid={props.testid + "-row"} data-game={tagged ? r.game : "both"}>{r.game === "classic" ? <span className="tag tag-s">Classic</span> : r.game === "draft" ? <span className="tag tag-d">Draft</span> : null}{(tagged ? " " : "") + r.what}</div>,
            <div key={"m" + i} className="pwx cal-m">{r.metric + (fin(r.target) ? ", target " + num(r.target) : "")}</div>,
            <Row key={"r" + i} cols={cols}><span className="cal-v">{iv(r.raw)}</span><span className="cal-v">{iv(r.cal)}</span><span className="rt cal-v">{(r.n && fin(r.n.weeks) ? String(r.n.weeks) : "—") + " · " + (r.n && fin(r.n.obs) ? grp(r.n.obs) : "—")}</span></Row>,
            <div key={"v" + i} className="pwx cal-m"><b>{r.verdict}</b>{" (" + (HOW[r.method] || "no fix") + ")" + (okS(r.note, 400) ? ". " + r.note : ".")}</div>
          ];
        })}
      </div>
      {left ? <div className="dim" data-testid={props.testid + "-left"}>{left + (left === 1 ? " measure" : " measures") + " left out: not in the agreed shape."}</div> : null}
      {L ? <div className="note" data-testid={props.testid + "-ledger"}>{ledgerText(L)}</div> : null}
      {v.limits.length ? <div data-testid={props.testid + "-limits"}><div className="panel-k">Limits</div><ul>{v.limits.filter(function (s) { return okS(s, 400); }).map(function (s, i) { return <li key={"l" + i}>{s}</li>; })}</ul></div> : null}
    </div>
  );
}
/* The Review tab's calibration section (E-228): closed at first paint, drawn only when the build carries a scorecard for its plan. */
function CalibrationSection(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("CalibrationSection: props must be an object");
  const ui = props.ui, on = props.on;
  if (!ui || typeof ui !== "object" || Array.isArray(ui)) throw new TypeError("CalibrationSection: props.ui must be the { mode, tab, open, reveals } object");
  if (!on || typeof on !== "object" || typeof on.sec !== "function") throw new TypeError("CalibrationSection: props.on must carry the sec toggle");
  const cv = calibrationView(props.mc);
  if (!cv.ok) return null;
  return (
    <Section id="rw-calib" title="How well calibrated is this app?" open={openOf(ui, "review", "rw-calib")} onToggle={on.sec}>
      <CalibrationCard view={cv} testid="rw-calib" />
    </Section>
  );
}

/* E-220 (30 Nov 2026, the manager's ask: "a clear comparison between taking the WC 1 now or before GW19 deadline", the
   objective being the most points by GW38, every week, every month and the season). Two columns, like for like (the free
   hit and bench boost in their best December pair in both): the plan of record, Wildcard 1 in GW19 (PLAN.plan), and
   Wildcard 1 now (PLAN.timing.nowFh, built by free_hit.py on the solver's own wildcard week). Each gameweek to GW19 with
   its chip, the month, to GW19, GW20 to GW38 (pipeline/season.py, from where each leaves the squad) and the season; this
   week's action under each; one verdict against the two solves' proofs. The choice is the manager's (E-179). It reads "now"
   only when the wildcard week is the app's next deadline. */
function wcNowView(mc, ctx) {
  const out = { ok: false, note: "", wcGw: null, fhGw: null, bbGw: null, rows: [], month: null, toGw: null, cols: [], verdict: "", tol: 0, d: null, actions: [], due: "", chipsTail: "", pairNote: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PLAN) || !isO(mc.PRE) || !isO(mc.MC) || mc.PRE.hash !== mc.PLAN.hash) return out;
    const PL = mc.PLAN, T = isO(PL.timing) ? PL.timing : {}, A = PL.plan, B = T.nowFh;
    if (!isO(A) || !Array.isArray(A.weeks) || !isO(B) || !Array.isArray(B.weeks) || A.weeks.length !== B.weeks.length || !A.weeks.every(function (w, i) { return B.weeks[i] && B.weeks[i].gw === w.gw; })) return out;
    const next = Number(mc.MC.gw && mc.MC.gw.next);
    if (!fin(B.wcGw) || B.wcGw !== next) { out.note = "Wildcard 1 now is worked out for GW" + B.wcGw + " and the app's next deadline is GW" + next + ", so it is not shown."; return out; }
    const S = isO(mc.PRE.season) && isO(mc.PRE.season.paths) ? mc.PRE.season : null, sa = S ? S.paths.plan : null, sb = S ? S.paths.nowfh : null;
    const ch = function (w) { return ({ wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" })[w.chip] || ""; };
    out.wcGw = B.wcGw; out.fhGw = B.fhGw; out.bbGw = B.bbGw;
    out.rows = A.weeks.map(function (w, i) { const v = B.weeks[i]; return { gw: w.gw, a: w.epNet, b: v.epNet, ca: ch(w), cb: ch(v) }; });
    const mo = isO(B.month) && fin(B.month.start) && fin(B.month.stop) ? B.month : null;
    const sum = function (ws, lo, hi) { return ws.filter(function (w) { return w.gw >= lo && w.gw <= hi; }).reduce(function (s0, w) { return s0 + (fin(w.epNet) ? w.epNet : 0); }, 0); };
    // E-239 (C, finding 28): the row sums only the planned weeks, so its label starts at the first week it sums (GW15-18), never
    // at the month's start (GW13), whose banked weeks the horizons table adds and this row does not
    const inMo = mo ? A.weeks.filter(function (w) { return w.gw >= mo.start && w.gw <= mo.stop; }) : [];
    if (mo && inMo.length) out.month = { name: String(mo.name || "the month"), a: sum(A.weeks, mo.start, mo.stop), b: sum(B.weeks, mo.start, mo.stop), from: inMo[0].gw, to: inMo[inMo.length - 1].gw };
    out.toGw = A.weeks[A.weeks.length - 1].gw;
    // E-239 (B): the chips each column actually plays besides the wildcard, from its own weeks
    const ca = pathChipsOf(A.weeks, ["wildcard"]).map(function (c) { return c.name; }), cb = pathChipsOf(B.weeks, ["wildcard"]).map(function (c) { return c.name; });
    const same = ca.slice().sort().join() === cb.slice().sort().join(), the = function (a) { return andList(a.map(function (n) { return "the " + n; })); };
    const mName = out.month ? out.month.name : "the month's";
    out.chipsTail = !ca.length && !cb.length ? "" : same ? " Both with the " + andList(ca) + "." : " Your plan with " + (ca.length ? the(ca) : "no other chip") + ", Wildcard 1 now with " + (cb.length ? the(cb) : "no other chip") + ".";
    out.pairNote = !ca.length && !cb.length ? "Neither column plays another chip before GW" + out.toGw + "; "
      : same ? "Both columns play " + the(ca) + (ca.length === 1 ? " in its best " + mName + " week; " : ca.length === 2 ? " in their best " + mName + " pair, searched as a pair; " : " in their best " + mName + " weeks, searched together; ")
      : "Your plan plays " + (ca.length ? the(ca) : "no other chip") + " and Wildcard 1 now " + (cb.length ? the(cb) : "no other chip") + ", each in its best " + mName + " weeks; ";
    const seasonOk = isO(sa) && isO(sb) && fin(sa.rest) && fin(sb.rest) && fin(sa.season) && fin(sb.season);
    out.cols = [
      { k: "nowfh", title: "Wildcard 1 GW" + B.wcGw + " (now)", window: B.total, rest: seasonOk ? sb.rest : null, season: seasonOk ? sb.season : null },
      { k: "plan", title: "Wildcard 1 GW" + ((A.weeks.filter(function (w) { return w.chip === "wildcard"; })[0] || {}).gw || "?") + " (your plan)", window: A.total, rest: seasonOk ? sa.rest : null, season: seasonOk ? sa.season : null }];
    out.tol = seasonOk ? (fin(sa.tol) ? sa.tol : 0) + (fin(sb.tol) ? sb.tol : 0) : 0;
    const sg = function (x) { return (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1); };
    // this week's action under each: the fifteen rebuilt, or the transfers
    const nm = function (id) { return nameOf(ctx, id); };
    const FXw = mc.PLAN.plan && mc.PLAN.plan.fixedWeek ? mc.PLAN.plan.fixedWeek : null;
    const act = function (w, wc) {
      const ins = Array.isArray(w.in) ? w.in : [], outs = Array.isArray(w.out) ? w.out : [];
      const head = wc ? "Play Wildcard 1: " + ins.length + " new of the fifteen" : ins.length ? ins.length + (ins.length === 1 ? " transfer" : " transfers") : "No transfer";
      // the best eleven and the bench in order (the manager's rule of 30 Nov: hyper-focus on the eleven and the bench order)
      const L = weekLineup(w, mc.E, FXw), xi = L.xi, bn = L.bench, gk = L.gk2;
      return head + (ins.length ? " (in " + ins.map(nm).join(", ") + "; out " + outs.map(nm).join(", ") + ")" : "") + ". Captain " + nm(L.cap) + ", vice " + nm(L.vice) + "." +
        (xi.length === 11 ? " Eleven: " + xi.map(nm).join(", ") + ". Bench in order: " + bn.map(nm).join(", ") + (gk.length ? "; keeper " + nm(gk[0]) : "") + "." : "");
    };
    // every planned week's eleven and bench order under each, for the reveal
    out.xiWeeks = A.weeks.map(function (w, i) { const v = B.weeks[i], line = function (x) { const L = weekLineup(x, mc.E, FXw); return L.xi.length === 11 ? "eleven " + L.xi.map(nm).join(", ") + "; C " + nm(L.cap) + ", V " + nm(L.vice) + "; bench in order " + L.bench.map(nm).join(", ") + (L.gk2.length ? ", keeper " + nm(L.gk2[0]) : "") : ""; };
      return { gw: w.gw, b: line(v), a: line(w) }; });
    out.actions = [act(B.weeks[0], B.weeks[0].chip === "wildcard"), act(A.weeks[0], A.weeks[0].chip === "wildcard")];
    const dl = (mc.MC.gw.events || []).filter(function (e) { return isO(e) && Number(e.id) === next; })[0];
    out.due = dl && typeof dl.dl === "string" ? sastDate(dl.dl) + " SAST" : "the GW" + next + " deadline";
    if (seasonOk) {
      out.d = sb.season - sa.season;
      const w19 = B.total - A.total, after = sb.rest - sa.rest;
      out.verdict = Math.abs(out.d) <= out.tol
        ? "Level over the season within the solves' proofs (" + sg(out.d) + ", proofs about ±" + (Math.ceil(out.tol * 10 - 1e-9) / 10) + "): Wildcard 1 now gives " + sg(w19) + " to GW" + out.toGw + " and " + sg(after) + " after."
        : "Over the season Wildcard 1 now scores " + sg(out.d) + " against your plan.";   // the split by period is the table's own rows, just above (E-231: the Plan tab's first paint)
      out.verdict += out.chipsTail + " Your call before " + out.due + ".";
    } else out.verdict = "Wildcard 1 now gives " + sg(B.total - A.total) + " to GW" + out.toGw + "; the rest of the season is not solved in this build. Your call before " + out.due + ".";
    out.ok = true;
  } catch (e) { out.ok = false; }
  return out;
}

/* First sight (30 Nov 2026): the plan of record's chips as dated steps (deadline in SAST), for the Chips tab. */
function chipTimelineView(mc, ctx) {
  const rows = [];
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    if (!isO(mc) || !isO(mc.PLAN) || !isO(mc.PRE) || mc.PRE.hash !== mc.PLAN.hash || !isO(mc.PLAN.plan) || !Array.isArray(mc.PLAN.plan.weeks)) return rows;
    const CHIP = { wildcard: "Wildcard 1", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
    const evs = Array.isArray(ctx && ctx.events) ? ctx.events : [];
    mc.PLAN.plan.weeks.forEach(function (w) {
      if (!isO(w) || typeof w.chip !== "string" || !CHIP[w.chip]) return;
      const ev = evs.filter(function (e) { return e && Number(e.id) === Number(w.gw); })[0];
      rows.push({ chip: CHIP[w.chip], gw: Number(w.gw), when: ev && ev.deadline_time ? sastDate(ev.deadline_time) : "" });
    });
  } catch (e) { return []; }
  return rows;
}

/* 4 Dec 2026 (E-233): the Bench Boost's gain counted with the game's substitutions, read from the precompute block
   (PRE.bbSubs, never recomputed here). Returns { sim, ep } to one decimal for the week of that path and gameweek, or null
   when the block, the path, the gameweek or either figure is missing: the interface then prints what it printed before. */
function bbSubsFig(mc, path, gw, tableGain) {
  try {
    // same hash only, as Part M and every other precomputed block: a re-solved plan with an old pre.json prints nothing extra
    if (!mc || !mc.PRE || !mc.PLAN || typeof mc.PRE.hash !== "string" || mc.PRE.hash !== mc.PLAN.hash) return null;
    const B = mc.PRE.bbSubs;
    if (!B || !Array.isArray(B.weeks)) return null;
    const w = B.weeks.filter(function (x) { return x && x.path === path && x.gw === gw; })[0];
    if (!w || typeof w.simGain !== "number" || !isFinite(w.simGain) || typeof w.epGain !== "number" || !isFinite(w.epGain)) return null;
    const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
    // E is the table's own gain when the caller has it (the engine's figure can differ from it by a rounding edge)
    return { sim: f1(w.simGain), ep: typeof tableGain === "number" && isFinite(tableGain) ? f1(tableGain) : f1(w.epGain) };
  } catch (e) { return null; }
}
/* 4 Dec 2026: Bench Boost now against the plan of record, in one sentence for the landing's Why (closed reveal). From
   PLAN.timing.bbNow (the best plan of the pair search that plays the Bench Boost in the first planned week) and the plan's
   own first week and total; the tolerance is the horizons block's. Absent path or plan: ok false, nothing is said. */
function bbNowWhy(mc) {
  const none = { ok: false, text: "", gw: null };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PLAN) || !isO(mc.PLAN.plan) || !isO(mc.PLAN.timing)) return none;
    const pl = mc.PLAN.plan, B = mc.PLAN.timing.bbNow;
    if (pl.ok !== true || !fin(pl.total) || !Array.isArray(pl.weeks) || !isO(pl.weeks[0]) || !fin(pl.weeks[0].gw) || !fin(pl.weeks[0].epNet)) return none;
    if (!isO(B) || B.ok !== true || !fin(B.total) || !Array.isArray(B.weeks) || !isO(B.weeks[0]) || B.weeks[0].gw !== pl.weeks[0].gw || B.weeks[0].chip !== "bboost" || !fin(B.weeks[0].epNet)) return none;
    const last = pl.weeks[pl.weeks.length - 1], lastGw = isO(last) && fin(last.gw) ? last.gw : null;
    if (lastGw === null) return none;
    const H = mc.PLAN.horizons, tol = isO(H) && fin(H.tol) && H.tol >= 0 ? H.tol : null;
    const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
    const gw = pl.weeks[0].gw, gain = B.weeks[0].epNet - pl.weeks[0].epNet, cost = pl.total - B.total;
    const costTxt = cost > 0.05 ? "gives up " + f1(cost) : "gives up nothing";
    const tail = tol === null ? ", and it is your call." : cost <= tol ? ", inside the solver's tolerance of about " + f1(tol) + ", so the two are level and it is your call."
      : ", more than the solver's tolerance of about " + f1(tol) + ", so the plan's own week is ahead; it is still your call.";
    const sf = gain >= 0 ? bbSubsFig(mc, "bbNow", gw, gain) : null;
    return { ok: true, gw: gw, text: "Bench Boost now " + (sf ? "adds about " + sf.sim + " in GW" + gw + " with substitutions counted (" + sf.ep + " on expected points)" : (gain >= 0 ? "adds " + f1(gain) : "loses " + f1(-gain)) + " expected points in GW" + gw) + " and " + costTxt + " to GW" + lastGw + tail };
  } catch (e) { return none; }
}
function landingPlanView(mc, ctx, setting) {
  const empty = function () {
    return { state: "none", note: "", gw: 0, kind: "", lead: "", dlText: "", deadline: "", hours: null, fifteen: [], steps: [], squadIds: [],
      cap: "", vice: "", capId: null, viceId: null, flagged: [], whyText: "", costText: "", draftKey: "", draftLine: "", todo: "",
      pairs: [], chips: [], dlDate: "", draftAct: "", draftWhat: "", draftDue: "", draftDueText: "", draftFirst: false, draftWhy: "", draftWhen: "" };
  };
  const view = empty();
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f0 = function (x) { const v = Number(x); return isFinite(v) ? String(Math.round(v)) : "—"; };
    const f1 = function (x) { const v = Number(x); return isFinite(v) ? (Math.round(v * 10) / 10).toFixed(1) : "—"; };
    const sgn = function (x) { const v = Number(x); return isFinite(v) ? (v >= 0 ? "+" : "−") + f1(Math.abs(v)) : "—"; };
    const cash = function (x) { const v = Number(x); return isFinite(v) ? "£" + v.toFixed(1) + "m" : "—"; };
    const plural = function (n, one, many) { return n === 1 ? one : many; };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.PLAN) || !isO(mc.E) || !isO(ctx) || ctx.ok !== true || !isO(ctx.els)) return view;
    const MC = mc.MC, PLAN = mc.PLAN, PRE = isO(mc.PRE) ? mc.PRE : null;
    const pl = PLAN.plan;
    if (!isO(pl) || pl.ok !== true || !Array.isArray(pl.weeks) || !pl.weeks.length || !isO(pl.weeks[0]) || !fin(pl.total)) return view;
    const w = pl.weeks[0], gw = Number(w.gw);
    if (!fin(gw)) return view;
    const aside = function (why) { view.state = "aside"; view.note = "Solved plan set aside: " + why; return view; };

    // what the plan was solved on: this build's data (one content hash), the next gameweek, a deadline still ahead
    if (!PRE || typeof PRE.hash !== "string" || typeof PLAN.hash !== "string" || PRE.hash !== PLAN.hash) return aside("it does not match this build's precomputed results.");
    if (gw !== Number(ctx.nextEvent)) return aside("it starts at GW" + gw + ", and the next deadline is GW" + f0(ctx.nextEvent) + ".");
    const ev = isO(MC.gw) && Array.isArray(MC.gw.events) ? MC.gw.events.filter(function (e) { return isO(e) && Number(e.id) === gw; })[0] : null;
    const dlIso = ev && typeof ev.dl === "string" ? ev.dl : (typeof ctx.deadline === "string" ? ctx.deadline : "");
    const dl = Date.parse(dlIso), t = Number(ctx.now);
    if (isFinite(dl) && isFinite(t) && t >= dl) return aside("its GW" + gw + " deadline has passed.");
    // the settings the plan was not solved on
    const s = isO(setting) ? setting : {};
    if (s.locked === true && (w.chip === "wildcard" || w.chip === "freehit")) return aside("the premiums are locked in on the Plan tab.");   // E-180: the lock is a wildcard setting; a transfer week is not solved on it
    if (fin(s.overrides) && s.overrides > 0) return aside(s.overrides + plural(s.overrides, " match price is", " match prices are") + " overridden on the Odds tab.");
    // the players it names: all in this snapshot, and nobody it recommends flagged since it was solved (C1 rule 2)
    const ids = function (v) { return Array.isArray(v) ? v.filter(fin) : []; };
    const squad = ids(w.squad), ins = ids(w.in), outs = ids(w.out), xi = ids(w.xi);
    if (squad.length !== 15 || !fin(w.cap) || !fin(w.vice) || squad.some(function (id) { return !ctx.els[id]; })) return aside("it names players this snapshot does not carry.");
    const whole = w.chip === "wildcard" || w.chip === "freehit";
    const rec = (whole ? squad : ins).concat([w.cap, w.vice]).filter(function (v, i, a) { return a.indexOf(v) === i; });
    const flaggedNow = rec.filter(function (id) { return isO(ctx.flags) && isO(ctx.flags[id]) && ctx.flags[id].flagged === true; });
    if (flaggedNow.length) return aside((flaggedNow.length === 1 ? "a player it picks is" : flaggedNow.length + " players it picks are") + " flagged in the latest snapshot.");

    // the instruction
    const CHIP = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
    const chip = typeof w.chip === "string" && CHIP[w.chip] ? w.chip : "";
    const kind = w.chip === "wildcard" ? "wildcard" : w.chip === "freehit" ? "freehit" : ins.length ? "transfers" : "roll";
    const nm = function (id) { return nameOf(ctx, id); };
    view.state = "solved"; view.gw = gw; view.kind = kind; view.squadIds = squad;
    view.lead = kind === "wildcard" ? "Play the Wildcard" : kind === "freehit" ? "Play the Free Hit"
      : kind === "transfers" ? "Make " + ins.length + plural(ins.length, " transfer", " transfers") + (fin(w.hits) && w.hits > 0 ? " (−" + 4 * w.hits + ")" : "") + (chip ? " and play the " + CHIP[chip] : "")
        : (chip ? "Play the " + CHIP[chip] : "Roll the free transfer");
    view.deadline = dlIso; view.dlText = sastText(dlIso); view.dlDate = sastDate(dlIso);
    view.hours = isFinite(dl) && isFinite(t) ? (dl - t) / 3600000 : null;
    view.capId = w.cap; view.viceId = w.vice; view.cap = nm(w.cap); view.vice = nm(w.vice);
    if (whole) { const bp = byPos(ctx, squad); view.fifteen = [1, 2, 3, 4].map(function (k) { return bp[k].map(nm); }); }
    if (kind === "transfers") {
      planPairUp(isO(mc.E.P) ? mc.E.P : {}, outs, ins).forEach(function (pr) { view.steps.push("Sell " + pr.out); view.steps.push("Buy " + pr.inn); view.pairs.push({ out: pr.out, inn: pr.inn, outId: pr.outId, why: isO(ctx.flags) && isO(ctx.flags[pr.outId]) && ctx.flags[pr.outId].flagged === true ? flagWord(ctx.flags[pr.outId].status) : "" }); });
    }
    view.flagged = flagList(ctx, squad);
    const pairs = kind === "transfers" ? planPairUp(isO(mc.E.P) ? mc.E.P : {}, outs, ins).map(function (pr) { return pr.out + " to " + pr.inn; }).join(", ") : "";
    view.todo = (kind === "wildcard" ? "Play the Wildcard and build the planned fifteen" : kind === "freehit" ? "Play the Free Hit with the planned fifteen"
      : kind === "transfers" ? "Make the planned transfers (" + pairs + ")" + (chip ? " and play the " + CHIP[chip] : "")
        : (chip ? "Play the " + CHIP[chip] : "Roll the free transfer")) + "; captain " + view.cap + ", vice " + view.vice;

    // why: the plan, from PLAN (Classic only)
    const T = isO(PLAN.timing) ? PLAN.timing : null;
    const ok = function (r) { return isO(r) && r.ok === true && fin(r.total); };
    const nw = (T && ok(T.never) ? T.never : null) || (ok(PLAN.noWildcard) ? PLAN.noWildcard : null);
    const lastW = pl.weeks[pl.weeks.length - 1], lastGw = isO(lastW) && fin(lastW.gw) ? lastW.gw : gw;
    // E-180/E-181: every chip after this week is named, the wildcard included (the manager's GW19 wildcard)
    const later = pl.weeks.filter(function (x) { return isO(x) && fin(x.gw) && x.gw > gw && typeof x.chip === "string" && CHIP[x.chip]; })
      .map(function (x) { return CHIP[x.chip] + " in GW" + x.gw + (x.chip === "3xc" && fin(x.cap) ? " on " + nm(x.cap) : ""); });
    const choice = typeof pl.managerChoice === "string" && T && ok(T.now) ? T.now : null;
    const planWc = pl.weeks.find(function (x) { return isO(x) && x.chip === "wildcard" && fin(x.gw); });
    const solverWc = choice && Array.isArray(choice.weeks) ? (choice.weeks.filter(function (x) { return isO(x) && x.chip === "wildcard"; })[0] || {}).gw : null;
    const PIN = pinnedFifteen(mc);
    view.whyText = PIN ? "Classic: the wildcard fifteen is picked for GW" + PIN.from + " to GW" + PIN.to + ". It is worth " + f0(PIN.mine) + " expected points in GW" + PIN.from + ", " + Math.abs(PIN.best - PIN.mine).toFixed(1) + (PIN.best >= PIN.mine ? " under" : " over") +
      " the best squad for that week alone, and " + f0(PIN.jan) + " over those weeks against " + f0(PIN.rival) + " for that squad, both held with no transfer. The Plan tab has the eleven, the timing and every week."
      : "Classic: the plan is worth " + f0(pl.total) + " expected points to GW" + lastGw +
      (choice ? " with chips considered from GW" + MANAGER_CHIPS.chipsFrom + (planWc ? " and Wildcard 1 planned for GW" + planWc.gw : "") + ". The solver's own best, wildcard GW" + (solverWc || "—") + ", is " + f0(choice.total) + " (" + sgn(pl.total - choice.total) + (fin(pl.freeHitGw) ? "; it holds the free hit, yours plays it in GW" + pl.freeHitGw : "") + ")"
        : nw ? ", " + sgn(pl.total - nw.total) + " on the best plan that keeps the wildcard unplayed" : "") + ". " +
      (later.length ? "Then " + later.join(", ") + ". " : "") +
      "It is solved week by week with every transfer, hit and chip, and the Plan tab has the eleven, the timing verdict and every week.";

    // what it costs: from the replay, never the solver's own fields (§6)
    const rw = isO(PLAN.replay) && Array.isArray(PLAN.replay.weeks) ? PLAN.replay.weeks.filter(isO) : [];
    const r0 = rw.filter(function (r) { return Number(r.gw) === gw; })[0] || null;
    if (r0 && fin(r0.bank)) {
      const hits = fin(r0.hits) && r0.hits > 0 ? r0.hits : 0;
      // page review finding 12 (11 Dec 2026): a Free Hit fifteen's bank is what it leaves unspent; the squad and the bank go back
      // after it, so the bank in the next week is the one he holds now (ctx.bank), read from the data, not typed
      const fhBack = w.chip === "freehit" && fin(Number(ctx.bank)) ? Number(ctx.bank) / 10 : null;
      const bankLine = (fhBack !== null ? "the Free Hit fifteen leaves " + cash(r0.bank) + " unspent; the bank is back to " + cash(fhBack) + " in GW" + (gw + 1)
        : "the bank after " + (whole ? "the " + CHIP[w.chip] : kind === "transfers" ? "the transfers" : "the week") + " is " + cash(r0.bank)) +
        (r0.bank < 0.35 ? ", under the £0.35m budget line, so a price rise on a planned buy before the deadline can break the fifteen" : "");
      const ft = fin(r0.ftBefore) ? r0.ftBefore : null, fa = fin(r0.ftAfter) ? r0.ftAfter : null;
      view.costText = "Classic: " + (whole
        ? bankLine + ". " + (ft !== null && fa === ft && ft > 0 ? "Your " + ft + plural(ft, " free transfer is", " free transfers are") + " kept for GW" + (gw + 1) + ". " : "")
        : (kind === "transfers" ? ins.length + plural(ins.length, " transfer", " transfers") + ", " + (hits ? "a hit of " + hits + " points" : "no hit") + "; " : "no transfer; ") + bankLine + ". " +
          (fa !== null ? fa + plural(fa, " free transfer carries", " free transfers carry") + " into GW" + (gw + 1) + ". " : "")) +
        (hits ? "" : "No hits.");
    } else view.costText = "Classic: the replay of this week is not in the plan block, so the bank after it is not shown.";

    // the Draft half: the table (E-122) and the claims line
    const tv = draftTableView(MC);
    view.draftKey = "Draft" + (tv.key ? " · " + tv.key : "");
    const dcv = draftClaimsView(mc, t, fin(s.overrides) ? s.overrides : 0);
    view.draftLine = dcv.line; view.draftAct = dcv.act || ""; view.draftWhat = dcv.what || ""; view.draftWhy = dcv.why || "";
    view.draftDue = dcv.due || ""; view.draftDueText = sastDate(dcv.due);
    /* page review finding 6 (11 Dec 2026): after the run with nothing to sign, the week's Draft job is the eleven, due at this
       gameweek's Draft deadline; the next run's claim follows it, with that run's time said once */
    const dEv = isO(MC.draft) && isO(MC.draft.events) && isO(MC.draft.events[String(gw)]) ? MC.draft.events[String(gw)] : {};
    const dDl = typeof dEv.dl === "string" ? Date.parse(dEv.dl) : NaN;
    if ((dcv.state === "signnow" || dcv.state === "nextonly") && !(dcv.state === "signnow" && dcv.count > 0) && isFinite(dDl) && dDl > t) {
      view.draftAct = "Set the Draft eleven; nothing to sign." + (dcv.nextCount ? " Then claim " + dcv.nextFirst + (dcv.nextCount > 1 ? " and " + (dcv.nextCount - 1) + " more" : "") + " before the " + dcv.nextAt + " run." : "");
      view.draftDue = dEv.dl; view.draftDueText = sastDate(dEv.dl); view.draftWhat = "Draft eleven";
    }
    // the Draft goes first when its claims close before the Classic deadline (the waiver run, a day earlier)
    view.draftFirst = !!view.draftAct && !!view.draftDue && isFinite(Date.parse(view.draftDue)) && isFinite(dl) && Date.parse(view.draftDue) < dl && Date.parse(view.draftDue) > t;
    view.draftWhen = view.draftDue && isFinite(Date.parse(view.draftDue)) && Date.parse(view.draftDue) > t ? view.draftDueText : view.dlDate;
    view.chips = pl.weeks.filter(function (x) { return isO(x) && fin(x.gw) && x.gw > gw && typeof x.chip === "string" && CHIP[x.chip]; }).map(function (x) { return CHIP[x.chip] + " GW" + x.gw; });
  } catch (e) { return empty(); }
  return view;
}

/* The app's own answer (buildPlan: the five-gameweek search in src/engine.js), kept on the landing behind a labelled
   reveal when the solved plan shows (§1.4: the proven answer shows, the other stays reachable). */
function appSearchText(plan, ctx) {
  try {
    if (!plan || typeof plan !== "object") return "";
    const cap = plan.capId ? nameOf(ctx, plan.capId) : "—", vice = plan.viceId ? nameOf(ctx, plan.viceId) : "—";
    const what = plan.kind === "wildcard" ? "play Wildcard 1 with a fifteen of its own"
      : plan.kind === "transfers" && plan.tp && Array.isArray(plan.tp.moves) ? "make " + plan.tp.moves.length + (plan.tp.moves.length === 1 ? " transfer" : " transfers")
        : "hold";
    return "The app's own search, on its five-gameweek model: " + what + ", captain " + cap + ", vice " + vice + "." +
      (Array.isArray(plan.why) && plan.why.length ? " " + plan.why.filter(function (x) { return typeof x === "string"; }).join(" ") : "");
  } catch (e) { return ""; }
}

/* Optional, read-only match information for the private preview. It cannot
   replace LIVE, reprice a player, mark a saved plan ready or open a deadline.
   The standalone page, public site and artifact do not request this endpoint. */
function matchPreview() {
  try {
    return hostIsDist() && /^https?:$/.test(window.location.protocol) &&
      !!document.querySelector('meta[name="fpl-match-status"][content="enabled"]');
  } catch (e) { return false; }
}

// The owner-only static site embeds a dated check and a worksheet but
// has no live routes. A saved note never opts the page into network reads.
function privateReview() {
  if (matchPreview()) return true;
  try {
    return hostIsDist() && /^https?:$/.test(window.location.protocol) &&
      !!document.querySelector('meta[name="fpl-budget-worksheet"][content="enabled"]') &&
      !!document.querySelector('meta[name="fpl-locked-check"][content]');
  } catch (e) { return false; }
}

// Only a private server with a verified, fixed manager configuration opts
// into this feed. A refresh never changes the solver, export or saved team.
function privateEnabled(feature) {
  try {
    const localLink = feature === "fpl-budget-worksheet" || feature === "fpl-forward-comparison";
    return (localLink ? privateReview() : matchPreview()) &&
      !!document.querySelector('meta[name="' + feature + '"][content="enabled"]');
  } catch (e) { return false; }
}

// Display-only. The official check, transfer budget and saved model never
// consume this value. Use the oldest mutable input as the freshness bound.
function provisionalPoints(row, week, next, now) {
  if (!row || !week || !next || row.gw !== week.id || next.id !== week.id + 1 ||
      row.deadline !== week.dl || row.nextDeadline !== next.dl ||
      typeof row.checked !== "string" || !/Z$/.test(row.checked)) return null;
  const {gross, cost, net, checked} = row, at = msOf(checked);
  if (!(at >= msOf(week.dl) && at <= now && now - at < 300000 && now < msOf(next.dl)) ||
      ![gross, cost, net].every(Number.isSafeInteger) || gross < -100 || gross > 500 ||
      cost < 0 || cost > 100 || cost % 4 || net !== gross - cost) return null;
  return {gross, cost, net, checked, gw: week.id, deadline: week.dl, nextDeadline: next.dl};
}

function PointsEstimate({ value }) {
  if (!value || ![value.gross, value.cost, value.net].every(Number.isSafeInteger) ||
      value.gross - value.cost !== value.net || !sastDate(value.checked)) return null;
  return (
    <div className="points-estimate" role="status" data-testid="points-estimate">
      <div className="estimate-label">Provisional Classic estimate</div>
      <div className="estimate-total"><strong>{value.net + " pts"}</strong>
        <span>{value.cost ? value.gross + " points − " + value.cost + " transfer points" : "No transfer cost"}</span>
      </div>
      <div>Player points match the FPL entry. The gameweek history still differs.</div>
      <time dateTime={value.checked}>{sastDate(value.checked) + " SAST · Official FPL data"}</time>
    </div>
  );
}

function useSquadCheck(input, now) {
  // Reject an invalid model without changing hook order or copying a valid plan.
  const record = v => !!v && typeof v === "object" && !Array.isArray(v);
  const base = record(input) && record(input.MC) ? input : null;
  const [reading, setReading] = React.useState(null);
  const [estimate, setEstimate] = React.useState(null);
  const [status, setStatus] = React.useState("");
  const refresh = React.useRef(null);
  const gw = base && base.MC.gw;
  const enabled = record(gw) && Number.isInteger(gw.next) && Array.isArray(gw.events) &&
    privateEnabled("fpl-squad-updates");
  const week = enabled && gw.events.find(e => record(e) && e.id === gw.next);
  const next = week && gw.events.find(e => record(e) && e.id === week.id + 1);
  const active = !!(next && Number.isFinite(now) && typeof week.dl === "string" &&
    typeof next.dl === "string" && msOf(week.dl) > 0 && now >= msOf(week.dl) && now < msOf(next.dl));
  React.useEffect(function () {
    if (!active) return undefined;
    let alive = true, controller = null, last = 0, paused = false, recovery = null, expiry = null;
    const pause = function () {
      paused = true;
      if (controller) controller.abort();
      controller = null;
      clearTimeout(expiry);
      setEstimate(null);
      setStatus("Offline. Scores will refresh when you reconnect.");
      if (navigator.onLine === false && recovery === null) recovery = setInterval(resume, 5000);
    };
    async function check(force) {
      if (!alive || document.hidden || controller) return;
      if (navigator.onLine === false) { pause(); return; }
      const t = Date.now();
      if (t >= msOf(next.dl) || t < msOf(week.dl)) return;
      if (!force && !paused && t >= last && t - last < 300000) return;
      paused = false;
      clearInterval(recovery);
      recovery = null;
      last = t;
      const request = new AbortController();
      controller = request;
      const timer = setTimeout(function () { request.abort(); }, 22000);
      clearTimeout(expiry);
      setEstimate(null);
      if (force) setStatus("Checking both squads…");
      try {
        const r = await fetch("/fpl/current.json", {
          headers: { "X-FPL-Preview": "squads" }, cache: "no-store", mode: "same-origin",
          credentials: "same-origin", referrerPolicy: "no-referrer", redirect: "error", signal: request.signal
        });
        // A 204 means no verified replacement. It has no JSON body and
        // cannot supersede the last check or change its expiry time.
        if (r.status === 204) {
          if (!alive || controller !== request) return;
          if (privateEnabled("fpl-points-estimate") && !document.hidden) {
            const response = await fetch("/fpl/estimate.json", {
              headers: { "X-FPL-Preview": "estimate" }, cache: "no-store", mode: "same-origin",
              credentials: "same-origin", referrerPolicy: "no-referrer", redirect: "error", signal: request.signal
            });
            const raw = response.status === 200 ? await response.json() : null;
            if (!alive || controller !== request) return;
            const value = provisionalPoints(raw, week, next, Date.now());
            if (value) {
              last = Math.min(last, msOf(value.checked));
              setEstimate(value);
              const stop = Math.min(msOf(next.dl), msOf(value.checked) + 300000);
              expiry = setTimeout(function () { if (alive) setEstimate(null); }, Math.max(0, stop - Date.now()));
            }
          }
          setStatus("unconfirmed");
          return;
        }
        if (!r.ok) throw new Error("Unavailable");
        const data = await r.json();
        if (!alive || controller !== request) return;
        const sample = Object.assign({}, base, { checkedSquads: data });
        const when = Date.now();
        const classic = lockedCheck(sample, "classic", when);
        const draft = lockedCheck(sample, "draft", when);
        // Only an explicit null means the server verified Classic independently.
        // Missing fields or an invalid Draft object are still a failed check.
        if (!data || !classic || (data.draft !== null && !draft) || !classic.budget ||
            when - msOf(data.classic.checked) > 900000 || when - msOf(data.budget.checked) > 900000) {
          throw new Error("Unconfirmed");
        }
        setReading(prev => {
          if (!prev) return data;
          // Separately cached Draft results can predate an earlier response.
          if (msOf(data.classic.checked) < msOf(prev.classic.checked) ||
              msOf(data.budget.checked) < msOf(prev.budget.checked)) return prev;
          if (data.draft && prev.draft && msOf(data.draft.checked) < msOf(prev.draft.checked)) {
            return Object.assign({}, data, { draft: prev.draft });
          }
          return data;
        });
        setStatus("");
      } catch (e) {
        if (alive && controller === request) setStatus("unconfirmed");
      } finally {
        clearTimeout(timer);
        if (controller === request) controller = null;
      }
    }
    function resume() { check(false); }
    refresh.current = function () { check(true); };
    const timer = setInterval(resume, 60000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", pause);
    resume();
    return function () {
      alive = false;
      refresh.current = null;
      clearTimeout(expiry);
      clearInterval(timer);
      clearInterval(recovery);
      if (controller) controller.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", pause);
    };
  }, [active, base, week, next]);
  return React.useMemo(function () {
    return active ? Object.assign({}, base, {
      checkedSquads: reading, checkStatus: status,
      pointsEstimate: status === "unconfirmed" ? provisionalPoints(estimate, week, next, Date.now()) : null,
      refreshSquads: function () { if (refresh.current) refresh.current(); }
    }) : base;
  }, [base, active, reading, status, estimate, week, next]);
}

function budgetControl() {
  if (!privateEnabled("fpl-budget-worksheet")) return null;
  return <>
    <button type="button" className="btn btn-go budget-check" onClick={function () {
      window.location.assign("/fpl/budget/");
    }}>Check selling prices</button>
    {privateEnabled("fpl-forward-comparison") ? <button type="button" className="btn budget-check forward-check"
      onClick={function () { window.location.assign("/fpl/brief/#forwards"); }}>Compare forwards</button> : null}
  </>;
}

// The private host can attach a dated public picks check. Keep it separate
// from the saved squad, the solver's prices and the minute-by-minute fixtures.
function lockedCheck(mc, game, now) {
  if (!privateReview()) return null;
  try {
    const meta = document.querySelector('meta[name="fpl-locked-check"]');
    if (!mc.checkedSquads && !meta) return null;
    const source = mc.checkedSquads || JSON.parse(atob(meta.content)), n = source[game], M = mc.MC;
    const gw = M.gw.next, t = Math.max(Date.now(), Number(now));
    const validDate = function (at) {
      return typeof at === "string" && msOf(at) >= msOf(n.deadline) && msOf(at) >= msOf(M.asOf) &&
        msOf(at) <= t + 60000 && msOf(at) < msOf(n.nextDeadline);
    };
    const integer = function (v, min, max) { return Number.isSafeInteger(v) && v >= min && v <= max; };
    if (!n || n.gw !== gw || !M.gw.events.some(e => e.id === gw && !e.fin && e.dl === n.deadline) ||
        !M.gw.events.some(e => e.id === gw + 1 && e.dl === n.nextDeadline) ||
        !validDate(n.checked) || !(t >= msOf(n.deadline) && t < msOf(n.nextDeadline))) return null;
    const classic = game === "classic";
    const prev = classic ? Object.keys(M.classic.sell).map(Number) : M.draft.rosters[M.draft.me];
    const by = new Map(M.players.map(p => [p.id, p]));
    const players = function (ids) {
      return Array.isArray(ids) && ids.length <= 15 && new Set(ids).size === ids.length &&
        ids.every(id => Number.isSafeInteger(id) && by.has(id));
    };
    if (!players(prev) || prev.length !== 15 || !players(n.ins) || !players(n.outs) ||
        n.ins.length !== n.outs.length || n.ins.some(id => prev.includes(id)) ||
        n.outs.some(id => !prev.includes(id))) return null;
    const roles = ids => ids.map(id => by.get(id).p).sort().join(",");
    if (roles(n.ins) !== roles(n.outs)) return null;
    if (classic) {
      if (!integer(n.gross, -100, 500) || !integer(n.cost, 0, 100) || n.cost % 4 ||
          !integer(n.bank, 0, 1500) || !integer(n.transfers, n.ins.length, 100) || n.cost > n.transfers * 4 ||
          n.total !== M.classic.total + n.gross - n.cost) return null;
    } else if (!integer(n.mine, -100, 500) || !integer(n.theirs, -100, 500)) return null;
    const names = ids => ids.map(id => by.get(id).n).join(", ");
    const change = n.ins.length ? names(n.ins) + " in. " + names(n.outs) + " out." : "";
    const view = { gw, bank: n.bank, change, checked: sastDate(n.checked) + " SAST",
      score: t - msOf(n.checked) >= 12 * 3600000 ? "" : classic ? (n.gross - n.cost) + " pts" : n.mine + " – " + n.theirs,
      detail: classic ? money(n.bank) + " bank · " + (n.cost ? n.cost + " pt hit" : "no hit") : "Head to head" };
    const b = source.budget, plan = mc.PRE.nextPlan;
    // Some Draft plans already simulate the pending signings. Confirm that
    // starting roster only when every projected move matches the locked picks.
    if (!classic && plan && plan.gw === gw + 1 && plan.draft && Array.isArray(plan.draft.first)) {
      const first = plan.draft.first;
      const same = (rows, ids) => players(rows) && rows.length === ids.length && rows.every(id => ids.includes(id));
      view.signed = first.length > 0 && same(first.map(c => c.in), n.ins) && same(first.map(c => c.out), n.outs);
    }
    if (classic && b && plan && plan.classic && b.gw === gw + 1 && b.gw === plan.gw &&
        b.bank === n.bank && validDate(b.checked) && t - msOf(b.checked) < 86400000 &&
        players(b.fifteen) && b.fifteen.length === 15 && players(plan.classic.fifteen) &&
        plan.classic.fifteen.length === 15 && b.fifteen.every(id => plan.classic.fifteen.includes(id)) &&
        integer(b.sales, 0, 1800) && integer(b.purchases, 0, 1800) &&
        b.count === b.fifteen.filter(id => n.outs.includes(id) || (!prev.includes(id) && !n.ins.includes(id))).length &&
        [b.sales, b.purchases].every(v => v >= b.count * 20 && v <= b.count * 200)) {
      const spare = b.bank + b.sales - b.purchases;
      view.budget = money(Math.abs(spare)) + (spare < 0 ? " short" : " left");
      view.math = money(b.bank) + " bank + " + money(b.sales) + " sales − " + money(b.purchases) +
        " buys. Checked " + sastDate(b.checked) + " SAST. Assumes saved purchase prices and no further moves.";
    }
    return view;
  } catch (e) { return null; }
}

function LockedScores({ classic, draft, showMissing }) {
  const valid = v => v && typeof v === "object" && typeof v.score === "string" &&
    typeof v.detail === "string" && typeof v.checked === "string";
  if (!valid(classic) && !valid(draft)) return null;
  return (
    <div className="locked-read" data-testid="locked-check">
      {[classic, draft].map(function (v, i) {
        if (!valid(v)) return i === 1 && valid(classic) && showMissing ?
          <div key={i} role="status" data-testid="draft-unavailable">
            <div className="panel-k">Draft</div>
            <b>Unavailable</b>
            <div>Check current picks in Draft.</div>
          </div> : null;
        return <div key={i}>
          <div className="panel-k">{i ? "Draft" : "Classic"}</div>
          <b>{v.score || "Locked"}</b>
          <div>{v.detail}</div>
          <time>{v.checked}</time>
        </div>;
      })}
    </div>
  );
}

function PlanCheck({ note, game }) {
  if (!note || !Number.isInteger(note.gw) || (game !== "classic" && game !== "draft") ||
      (game === "classic" && !Number.isInteger(note.bank))) return null;
  return (
    <div className="note note-w squad-check" data-testid={game + "-check"}>
      <b>{"GW" + note.gw + " at lock" + (game === "classic" ? " · " + money(note.bank) + " bank" : "")}</b>
      {note.change ? <div>{note.change}</div> : null}
      {note.budget ? <div><b>{"Wildcard estimate · " + note.budget + ". "}</b>{note.math}</div> : null}
      <div>{note.change && !note.signed ? "The saved squad differs. " : ""}Check {game === "classic" ? "selling prices in FPL" : "current ownership"} before acting.</div>
      {note.budget && game === "classic" ? budgetControl() : null}
    </div>
  );
}

function matchStatusValid(s, gw, now) {
  function utc(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(iso)) return NaN;
    const t = Date.parse(iso);
    return isFinite(t) && new Date(t).toISOString() === iso.replace(/(\d\d:\d\d:\d\d)Z$/, "$1.000Z") ? t : NaN;
  }
  if (!s || !Number.isInteger(s.gw) || s.gw !== gw || s.gw < 1 || s.gw >= 38 ||
      !Number.isInteger(s.finished) || !Number.isInteger(s.started) || !Number.isInteger(s.total) ||
      s.finished < 0 || s.finished > s.started || s.started > s.total || s.total < 1 || s.total > 40 ||
      typeof s.settled !== "boolean" || (s.settled && s.finished !== s.total)) return false;
  // Older preview servers sent counts alone. If they include a fixture board,
  // its scores, states and cutoff dates must agree with the same reading.
  if (s.trades != null && !(utc(s.trades) <= utc(s.waivers))) return false;
  if (s.nextKickoff != null && !(utc(s.nextKickoff) > utc(s.asOf) && s.started < s.total)) return false;
  if (s.provisional != null && (!Number.isInteger(s.provisional) || s.provisional < 0 ||
      s.provisional > s.finished || (s.settled && s.provisional !== 0))) return false;
  if (s.fixtures != null) {
    if (!Array.isArray(s.fixtures) || s.fixtures.length !== s.total) return false;
    let started = 0, finished = 0, provisional = 0, prior = 0;
    const club = function (x) { return typeof x === "string" && /^[A-Z]{3}$/.test(x); };
    const goal = function (v) { return Number.isInteger(v) && v >= 0 && v <= 99; };
    const pairs = new Set();
    for (const f of s.fixtures) {
      if (!f || !club(f.home) || !club(f.away) || f.home === f.away || pairs.has(f.home + f.away)) return false;
      pairs.add(f.home + f.away);
      const kickoff = f.kickoff === null ? Infinity : utc(f.kickoff);
      if (!(kickoff >= prior)) return false;
      prior = kickoff;
      const noScore = f.homeGoals === null && f.awayGoals === null;
      if (f.state === "scheduled") {
        if (!noScore) return false;
        continue;
      }
      if (!["live", "provisional", "finished"].includes(f.state) ||
          !(noScore || (goal(f.homeGoals) && goal(f.awayGoals)))) return false;
      started++;
      if (f.state !== "live") finished++;
      if (f.state === "provisional") provisional++;
    }
    if (started !== s.started || finished !== s.finished || provisional !== s.provisional) return false;
    if (s.nextKickoff && !s.fixtures.some(f => f.state === "scheduled" && f.kickoff === s.nextKickoff)) return false;
  }
  const age = now - utc(s.asOf);
  return age >= -60000 && age < 600000 && utc(s.classicDeadline) > now &&
    utc(s.draftDeadline) > now && utc(s.waivers) <= utc(s.draftDeadline);
}

function MatchStatus(props) {
  const [sample, setSample] = React.useState(null);
  const [busy, setBusy] = React.useState(true);
  const [offline, setOffline] = React.useState(false);
  const check = React.useRef(null);
  const gw = props && Number.isInteger(props.gw) && props.gw > 0 && props.gw <= 38 ? props.gw : null;
  React.useEffect(function () {
    if (gw === null) return undefined;
    let controller = null, paused = false, last = 0, recovery = null;
    function cancel() {
      if (controller) controller.abort();
      controller = null;
    }
    function disconnect() {
      paused = true;
      cancel();
      setSample(null);
      setBusy(false);
      setOffline(true);
      // A service-worker reload while offline can miss the next online
      // event in Firefox. Only watch a real offline state, without fetching.
      if (navigator.onLine === false && recovery === null) recovery = setInterval(recover, 5000);
    }
    function recover() {
      if (paused && recovery !== null && !document.hidden && navigator.onLine === true) reconnect();
    }
    function reconnect() {
      clearInterval(recovery);
      recovery = null;
      paused = false;
      last = 0; // If hidden, refresh on return even after a short outage.
      setOffline(false);
      read();
    }
    async function read() {
      if (paused || controller || document.hidden) return;
      last = Date.now();
      const request = new AbortController();
      controller = request;
      const timer = setTimeout(function () { request.abort(); }, 12000);
      setBusy(true);
      try {
        const response = await fetch("/fpl/status.json", { cache: "no-store", credentials: "same-origin",
          referrerPolicy: "no-referrer", mode: "same-origin", redirect: "error", signal: request.signal });
        const result = response.ok && await response.json();
        if (controller === request) setSample(matchStatusValid(result, gw, Date.now()) ? result : null);
      } catch (e) { if (controller === request) setSample(null); }
      finally {
        clearTimeout(timer);
        // An aborted fetch can finish after the reconnect request has started.
        if (controller === request) { controller = null; setBusy(false); }
      }
    }
    const resume = function () {
      if (paused) recover();
      else if (Date.now() < last || Date.now() - last >= 60000) read();
    };
    const online = function () { if (paused) reconnect(); };
    check.current = reconnect;
    const interval = setInterval(read, 60000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("offline", disconnect);
    window.addEventListener("online", online);
    window.addEventListener("focus", resume);
    if (navigator.onLine === false) disconnect(); else read();
    return function () {
      clearInterval(interval);
      clearInterval(recovery);
      recovery = null;
      cancel();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("online", online);
      window.removeEventListener("focus", resume);
    };
  }, [gw]);
  if (gw === null) return null;
  const t = Number.isFinite(props.now) ? Math.max(props.now, Date.now()) : Date.now();
  const s = matchStatusValid(sample, gw, t) ? sample : null;
  const complete = s && s.finished === s.total;
  const same = s && s.classicDeadline === s.draftDeadline;
  const rows = s ? [
    [msOf(s.waivers) <= t ? "Waivers closed" : "Draft waivers", s.waivers],
    [same ? "Both deadlines" : "Classic deadline", s.classicDeadline]
  ] : [];
  if (s && s.trades) rows.push([msOf(s.trades) <= t ? "Trades closed" : "Draft trades", s.trades]);
  if (s && !same) rows.push(["Draft deadline", s.draftDeadline]);
  rows.sort(function (a, b) { return msOf(a[1]) - msOf(b[1]); });
  return (
    <div className="panel match-panel" data-testid="match-status" aria-busy={busy}>
      <div className="match-head">
        <div role="status">
          <div className="panel-k">{"GW" + gw + " · Official fixtures"}</div>
          {s ? <b>{s.finished + " of " + s.total + " finished" + (complete ? "" : " · " + (s.started - s.finished) + " in play")}</b>
            : offline ? "Offline. Matches will refresh when you reconnect."
              : busy ? "Checking matches…" : "Match status unavailable."}
        </div>
        <button className="btn-sm" data-testid="check-matches" disabled={busy}
          onClick={function () {
            if (check.current) check.current();
            if (typeof props.onCheck === "function") props.onCheck();
          }}>{busy ? "Checking…" : s ? "Refresh" : "Retry"}</button>
      </div>
      {s ? (
        <div>
          <div className="match-track" aria-hidden="true">{Array.from({ length: s.total }, function (_, i) {
            return <i key={i} className={i < s.finished ? "done" : i < s.started ? "playing" : undefined} />;
          })}</div>
          {complete ? <div className="match-result">{s.settled
            ? "Fixture results confirmed. Check for a new plan before making changes."
            : "Waiting for Classic and Draft to confirm the results."}</div> : null}
          {s.nextKickoff && msOf(s.nextKickoff) > t ? (
            <div className="match-kick"><span>Next kick-off</span><time dateTime={s.nextKickoff}>{sastDate(s.nextKickoff) + " SAST"}</time></div>
          ) : null}
          {s.fixtures ? (
            <details className="fixture-board">
              <summary>Scores &amp; fixtures{s.provisional > 0 ?
                <span className="fixture-note">{s.provisional + " provisional"}</span> : null}</summary>
              {s.fixtures.map(function (f, i) {
                const when = sastDate(f.kickoff);
                const day = when ? when.slice(0, -6) + " · SAST" : "Date to be confirmed";
                const prev = i && sastDate(s.fixtures[i - 1].kickoff);
                const showDay = i === 0 || (prev || "").slice(0, -6) !== when.slice(0, -6);
                const label = f.state === "live" ? "Live" : f.state === "finished" ? "Full time"
                  : f.state === "provisional" ? "Provisional" : !when ? "Pending"
                    : msOf(f.kickoff) <= t ? "Awaiting start" : "Kick-off";
                const score = f.state === "scheduled" ? (when ? when.slice(-5) : "TBC")
                  : f.homeGoals === null ? "–" : f.homeGoals + " – " + f.awayGoals;
                return (
                  <React.Fragment key={f.home + f.away}>
                    {showDay ? <div className="fixture-day">{day}</div> : null}
                    <div className="fixture-row" data-state={f.state}>
                      <span>{f.home}</span><b>{score}</b><span>{f.away}</span>
                      <span className="fixture-state">{label}</span>
                    </div>
                  </React.Fragment>
                );
              })}
            </details>
          ) : null}
          <div className="panel-k">{"GW" + (s.gw + 1) + " deadlines · SAST"}</div>
          <ul className="match-deadlines">
            {rows.map(function (r) {
              const mins = Math.ceil((msOf(r[1]) - t) / 60000);
              const urgent = mins > 0 && mins <= 1440;
              const left = mins < 60 ? mins + "m" : Math.floor(mins / 60) + "h " + (mins % 60) + "m";
              return <li key={r[0]} className="match-date" data-closed={mins <= 0 ? "true" : undefined}>
                <span>{r[0]}{urgent ? <span className="match-urgent">{" · " + left + " left"}</span> : null}</span>
                <time dateTime={r[1]}>{sastDate(r[1])}</time>
              </li>;
            })}
          </ul>
          <div className="dim">{"Premier League · " + sastDate(s.asOf) + " SAST"}</div>
        </div>
      ) : !busy ? <div className="dim">Check the official game for deadlines. Your saved plan is unchanged.</div> : null}
    </div>
  );
}

function GwActionCard(props) {
  const ctx = props.ctx, plan = props.plan, mode = props.mode;
  const rev = props.reveals || {}, onRev = props.onReveal;
  const gw = "GW" + plan.gw;
  const currentReport = ownerWildcard(props.mc,Number(ctx.now));
  if (currentReport && currentReport.gw===19) return (
    <div className="landing card" data-testid="current-gw19">
      <div className="lead">GW19 · {sastDate(currentReport.deadline)} SAST</div>
      <p>Wildcard 1 active. You reported {currentReport.moves} confirmed transfers. Open Classic for the proposed changes or Draft for the settled squad.</p>
      <div className="dim">Protect five free transfers for GW24. One move across GW20–23, including any injury replacement. No hits or further chips through February.</div>
      <p><button className="btn-sm" type="button" onClick={()=>window.location.assign("/fpl/agent/")}>Latest agent check ↗</button> · <button className="btn-sm" type="button" onClick={()=>window.location.assign("/fpl/brief/")}>January comparison ↗</button></p>
    </div>
  );
  if (plan.kind === "nodata") {
    return (
      <div className="landing card">
        <div className="lead">No usable snapshot.</div>
        <div className="panel"><div className="panel-v">{ctx.error || "The data block did not load."}</div></div>
      </div>
    );
  }
  if (plan.kind === "blocked") {
    return (
      <div className="landing card">
        <div className="lead"><span className="no">Confirm the squad first.</span></div>
        <BlockNote ctx={ctx} onConfirm={props.onConfirm} where="landing" />
        <div className="dim" style={{ marginTop: "8px" }}><Tier k="T0" /> entry picks</div>
      </div>
    );
  }
  if (plan.kind === "live" || plan.kind === "closed") {
    const live = plan.kind === "live", ev = liveEventOf(ctx) || plan.gw;
    const scores = live && typeof plan.livePts === "number" && isFinite(plan.livePts);
    const pulled = sastDate(ctx.live && ctx.live.fetched_at);
    const checkedAt = ctx.live && ctx.live.players_checked_at;
    const playerCheck = msOf(checkedAt) > msOf(ctx.live && ctx.live.fetched_at) &&
      msOf(checkedAt) <= Number(ctx.now) ? sastDate(checkedAt) : "";
    const savedFlags = playerCheck ? flagList(ctx, ctx.squadIds) : [];
    const fx = (ctx.fixturesByEvent || {})[ev] || [];
    const first = fx.map(function (f) { return f && f.kickoff_time; }).filter(msOf)
      .sort(function (a, b) { return msOf(a) - msOf(b); })[0];
    const soon = live && first && msOf(first) > ctx.now;
    const links = typeof props.onJump === "function" ? nextPlanMenu(props.mc, Number(ctx.now)) : [];
    const preview = privateReview(), stream = matchPreview(), cup = preview ? cupNote(props.mc) : "";
    const classic = preview ? lockedCheck(props.mc, "classic", ctx.now) : null;
    const draft = preview ? lockedCheck(props.mc, "draft", ctx.now) : null;
    const hasScore = !!((classic && classic.score) || (draft && draft.score));
    const refreshStatus = stream && props.mc && props.mc.checkStatus;
    const unconfirmed = refreshStatus === "unconfirmed";
    const estimate = unconfirmed && props.mc.pointsEstimate;
    const expired = live ? null : landingPlanView(props.mc, ctx, { locked: !!rev["wc-lock"], overrides: overrideCount(ctx) });
    return (
      <div className="landing card" data-plan={live ? "live" : "app"} data-window={plan.kind}>
        <div className="lead">{live && !soon && !preview ? "Matches are running." : "GW" + ev + " is locked."}</div>
        {estimate ? <PointsEstimate value={estimate} /> : null}
        {classic || draft ? <div>
          <div className="dim">{hasScore ? (unconfirmed ? "Last verified scores" : "Provisional scores at the times shown") : "Squads at the deadline"}</div>
          <LockedScores classic={classic} draft={draft} showMissing={privateEnabled("fpl-squad-updates")} />
        </div> : null}
        {preview && !stream ? <div className="dim">Saved check. Open the official game for current scores and deadlines.</div> : null}
        {refreshStatus && !estimate ? <div className={(unconfirmed ? "note note-w" : "dim") + " squad-status"} role="status" data-testid="squad-status">
          {unconfirmed ? "Squad refresh unavailable. " + (hasScore
            ? "Live scores unconfirmed. Showing the last verified scores at the times above."
            : "Live scores unconfirmed. Check the official game for current points.") : refreshStatus}
        </div> : null}
        {stream ? <MatchStatus key={ev} gw={ev} now={ctx.now} onCheck={props.mc && props.mc.refreshSquads} /> : null}
        {classic ? <div className="note note-w squad-check" data-testid="check-differences">
          <b>{classic.change || (draft && draft.change) ? "Squad changes at lock" : "Squad checked at lock"}</b>
          {classic.change ? <div>{"Classic · " + classic.change}</div> : null}
          {draft && draft.change ? <div>{"Draft · " + draft.change}</div> : null}
          {classic.budget ? <div className="price-summary">
            <span>{"Wildcard estimate · "}<b>{classic.budget}</b></span>
            {budgetControl() || <div>Verify selling prices in FPL.</div>}
          </div> : null}
        </div> : <div className="panel">
          <div className="panel-k">{"GW" + ev + (preview ? " · Saved Classic plan" : " · Classic")}</div>
          <div className="panel-v">
            {soon ? "First kick-off " + sastDate(first) + " SAST."
              : scores ? <span><b>{plan.livePts}</b> points so far in this snapshot.</span>
                : live ? "This snapshot has no scores for this gameweek."
                  : "Deadline closed, " + (plan.flags.length ? plan.flags.length + " flagged" : "nobody flagged") + " in the saved squad."}
          </div>
          {expired && expired.state === "aside" ? <div className="dim" data-testid="ld-aside">{expired.note}</div> : null}
          {pulled ? <div className="dim">{"Data from " + pulled + " SAST."}</div> : null}
        </div>}
        {playerCheck ? <div className="note" data-testid="player-check">
          <b>Saved squad availability</b>
          {savedFlags.map(function (f) {
            return <div key={f.id}>{f.name + " · " + (f.chance === null ? "Check availability" : f.chance + "% chance of playing") +
              (f.news ? " · " + f.news : "")}</div>;
          })}
          {!savedFlags.length ? <div>No players flagged in the saved squad.</div> : null}
          <div className="dim">{"Availability and ownership checked " + playerCheck + " SAST."}</div>
          <div className="dim">{"Plan based on " + pulled + " SAST data. Projections unchanged."}</div>
        </div> : null}
        {cup ? <div className="note" data-testid="cup-result">{cup}</div> : null}
        <div className="panel">
          <div className="panel-v">{links.length ? "Check your squad and prices before using the provisional plans." : "Check for new data before planning your next moves."}</div>
          {links.length ? <div className="upcoming">
            {links.map(function (x) {
              return <button key={x.id} className="btn" data-upcoming={x.id} onClick={function () { props.onJump(x.id, x.tab); }}>{x.label}</button>;
            })}
          </div> : null}
        </div>
      </div>
    );
  }
  /* v110 D1: the solved plan's instruction when PLAN and PRE share a hash and nothing it was not solved on is in play;
     otherwise the app's own card below stands, with one line saying why the solved plan is set aside. */
  const lv = landingPlanView(props.mc, ctx, { locked: !!rev["wc-lock"], overrides: overrideCount(ctx) });
  // E-228: how sure the first planned week's moves and armband are (Classic entries only), behind the closed Why reveal
  const ldSure = (function () {
    if (!rev["ld-why"]) return { moves: null, arm: null };
    try {
      const w0 = props.mc.PLAN.plan.weeks[0], g = w0 && typeof w0.gw === "number" && isFinite(w0.gw) ? w0.gw : null;
      if (g === null) return { moves: null, arm: null };
      // 4 Dec 2026: Bench Boost now, only when its path and an ok c-bb-now entry both exist
      const bw = bbNowWhy(props.mc), be = bw.ok ? certaintyEntry(props.mc, "c-bb-now") : null;
      return { gw: g, moves: certaintyEntry(props.mc, "c-moves-" + g), arm: certaintyEntry(props.mc, "c-armband-" + g), bb: be, bbText: be ? bw.text : "", cert: certaintyBlock(props.mc) };
    } catch (e) { return { moves: null, arm: null }; }
  })();
  // the audit of 30 Nov: the Draft step does not depend on the Classic plan, so the app's own card keeps it when the solved
  // plan is set aside (a typed price, a flag, another hash): the claims sheet's own instruction and due time
  const appDraft = (function () {
    try {
      const dc = draftClaimsView(props.mc, Number(ctx.now), overrideCount(ctx)), due = dc.due && isFinite(Date.parse(dc.due)) && Date.parse(dc.due) > Number(ctx.now) ? sastDate(dc.due) : "";
      return { text: dc.act || dc.line || "", when: due ? due + " SAST" : "" };
    } catch (e) { return { text: "", when: "" }; }
  })();
  if (lv.state === "solved") {
    return (
      <div className="landing card" data-plan="solved">
        <div className="lead">{lv.draftFirst ? <span><span className="hi">{lv.draftWhat}</span>{" by " + lv.draftDueText + ", then "}</span> : null}<span className="hi">{lv.draftFirst ? lv.lead.charAt(0).toLowerCase() + lv.lead.slice(1) : lv.lead}</span>{" by " + lv.dlDate + " SAST."}</div>
        <StaleNote ctx={ctx} />
        {lv.draftFirst ? (
          <div className="panel" data-testid="ld-draft">
            <div className="panel-k">{"1. Draft, by " + lv.draftDueText}</div>
            <div className="panel-v">{lv.draftAct}</div>
          </div>
        ) : null}
        {lv.fifteen.length ? (
          <div className="panel">
            <div className="panel-k">{(lv.draftFirst ? "2. " : "1. ") + "Classic, by " + lv.dlDate}</div>
            <div className="names">
              {lv.fifteen[0].join(", ")} <i>·</i> {lv.fifteen[1].join(", ")} <i>·</i> {lv.fifteen[2].join(", ")} <i>·</i> {lv.fifteen[3].join(", ")}
            </div>
            {/* 11 Dec 2026 (E-238): one Classic step, said once. The fifteen's own panel carries the armband, and its key is the
                game and the deadline (the lead names the chip, the names are the fifteen), so a Draft-first, whole-squad week
                stays inside the card's word limit without dropping a step, a name or a deadline. */}
            <div className="panel-v">Captain <b>{lv.cap}</b>, vice <b>{lv.vice}</b>.{lv.flagged.length ? " " + lv.flagged.length + " flagged in the new fifteen: see below." : ""}</div>
          </div>
        ) : null}
        {lv.pairs.length ? (
          <div className="panel">
            <div className="panel-k">{(lv.draftFirst ? "2. " : "1. ") + "Classic, by " + lv.dlDate}</div>
            {/* first sight (30 Nov 2026): who goes out and who comes in, side by side, sales first as the game takes them */}
            <div className="xf" data-testid="ld-moves"><span className="xf-h out">Out</span><span className="xf-h go">In</span>{lv.pairs.map(function (p, i) { return [<span key={"o" + i}>{p.out}{p.why ? <span className="dim">{" (" + p.why + ")"}</span> : null}</span>, <span key={"i" + i}>{p.inn}</span>]; })}</div>
            <div className="panel-v">Captain <b>{lv.cap}</b>, vice <b>{lv.vice}</b>.{lv.flagged.length ? " " + lv.flagged.length + " flagged in the new fifteen: see below." : ""}</div>
          </div>
        ) : null}
        {!lv.pairs.length && !lv.fifteen.length ? (
          <div className="panel">
            <div className="panel-k">{(lv.draftFirst ? "2. " : "1. ") + "Classic, by " + lv.dlDate}</div>
            <div className="panel-v">{lv.lead + ". "}Captain <b>{lv.cap}</b>, vice <b>{lv.vice}</b>.{lv.flagged.length ? " " + lv.flagged.length + " flagged in the new fifteen: see below." : ""}</div>
          </div>
        ) : null}
        {!lv.draftFirst && (lv.draftAct || lv.draftLine) ? (
          <div className="panel" data-testid="ld-draft">
            <div className="panel-k">{"2. Draft, by " + (lv.draftWhen || lv.dlDate)}</div>
            <div className="panel-v">{lv.draftAct || lv.draftLine}</div>
          </div>
        ) : null}
        {lv.chips.length ? (
          <div className="panel" data-testid="ld-chips">
            <div className="panel-k">Classic chips, as planned</div>
            <div className="panel-v">{lv.chips.join(", ") + "."}</div>
          </div>
        ) : null}
        <Reveal id="ld-why" label="Why this plan" open={!!rev["ld-why"]} onToggle={onRev}>
          <div data-testid="ld-why">{lv.whyText}</div>
          {ldSure.moves ? <CertaintyLine entry={ldSure.moves} testid="ld-why-sure-moves" lead={"GW" + ldSure.gw + " moves:"} scale={ldSure.cert.scale} /> : null}
          {ldSure.arm ? <CertaintyLine entry={ldSure.arm} testid="ld-why-sure-armband" lead={"GW" + ldSure.gw + " armband:"} scale={ldSure.cert.scale} /> : null}
          {ldSure.bb ? <div data-testid="ld-why-bbnow">{ldSure.bbText}</div> : null}
          {ldSure.bb ? <CertaintyLine entry={ldSure.bb} testid="ld-why-sure-bbnow" lead="Bench Boost now:" scale={ldSure.cert.scale} /> : null}
          {ldSure.moves || ldSure.arm || ldSure.bb ? (
            <Reveal id="ld-sure" label="How sure are these calls?" open={!!rev["ld-sure"]} onToggle={onRev}>
              <CertaintyNote cert={ldSure.cert} testid="ld-sure" game="classic" ids={(ldSure.moves ? ["c-moves-" + ldSure.gw] : []).concat(ldSure.arm ? ["c-armband-" + ldSure.gw] : []).concat(ldSure.bb ? ["c-bb-now"] : [])}
                labels={{ ["c-moves-" + ldSure.gw]: "GW" + ldSure.gw + " moves", ["c-armband-" + ldSure.gw]: "GW" + ldSure.gw + " armband", "c-bb-now": "Bench Boost now" }} />
            </Reveal>
          ) : null}
          {lv.draftWhy ? <div data-testid="ld-why-draft">{lv.draftWhy}</div> : null}
          {rev["ld-why"] && props.mc ? <div data-testid="ld-why-solio">{solioView(props.mc, "classic").whyLine}</div> : null}
        </Reveal>
        <Reveal id="ld-cost" label="Bank and free transfers" open={!!rev["ld-cost"]} onToggle={onRev}>
          <div data-testid="ld-cost">{lv.costText}</div>
        </Reveal>
        {lv.flagged.length ? (
          <Reveal id="ld-flag" label="Flagged players" open={!!rev["ld-flag"]} onToggle={onRev}>
            {lv.flagged.map(function (f) {
              return <div key={f.id}>{f.name}: {flagWord(f.status)}{f.chance === null ? "" : ", " + f.chance + "% to play"}{f.news ? " — " + f.news : ""}</div>;
            })}
          </Reveal>
        ) : null}
        <Reveal id="ld-quick" label="Second opinion: the quick search" open={!!rev["ld-quick"]} onToggle={onRev}>
          <div data-testid="ld-quick">{appSearchText(plan, ctx)}</div>
        </Reveal>
        <div className="dim" style={{ marginTop: "8px" }}>Plan: the app's model. Deadlines: FPL.</div>
      </div>
    );
  }
  const cap = plan.capId ? nameOf(ctx, plan.capId) : "—";
  const vice = plan.viceId ? nameOf(ctx, plan.viceId) : "—";
  const p = byPos(ctx, plan.ids);
  const nm = function (id) { return nameOf(ctx, id); };
  return (
    <div className="landing card" data-plan="app">
      <div className="lead">
        {plan.kind === "wildcard" ? <span><span className="hi">Play Wildcard 1</span> before {sastText(plan.deadline)}.</span> : null}
        {plan.kind === "transfers" ? <span><span className="hi">Make {plan.tp.moves.length} transfer{plan.tp.moves.length === 1 ? "" : "s"}</span> before {sastText(plan.deadline)}.</span> : null}
        {plan.kind === "hold" ? <span><span className="hi">Hold</span> — no transfer clears the bar.</span> : null}
      </div>
      <StaleNote ctx={ctx} />

      {plan.kind === "wildcard" ? (
        <div className="panel">
          <div className="panel-k">The fifteen</div>
          <div className="names">
            {p[1].map(nm).join(", ")} <i>·</i> {p[2].map(nm).join(", ")} <i>·</i> {p[3].map(nm).join(", ")} <i>·</i> {p[4].map(nm).join(", ")}
          </div>
        </div>
      ) : null}

      {plan.kind === "wildcard" && plan.locked ? (
        <div className="panel">
          <div className="panel-k">Premiums locked</div>
          <div className="panel-v">{andList(plan.locks.map(function (l) { return l.web_name; }))} {plan.locks.length === 1 ? "is" : "are"} back in against rule six{plan.writtenDiffer ? ", and " + plan.writtenDiffer + " of your written fifteen still differ" : ""}. The Plan tab prices all three fifteens.</div>
        </div>
      ) : null}
      {plan.kind === "wildcard" && !plan.locked && plan.conflict && plan.conflict.dropped.length ? (
        <div className="panel">
          <div className="panel-k">Not your written fifteen</div>
          <div className="panel-v">The convergence rule drops {plan.conflict.dropped.map(function (d) { return d.name + " (" + pc(d.own) + " rival-owned)"; }).join(" and ")}. The Plan tab prices all three fifteens.</div>
        </div>
      ) : null}

      {plan.kind === "transfers" ? (
        <div className="panel">
          <div className="panel-k">In order</div>
          <div className="panel-v">
            {plan.tp.order.filter(function (o) { return o.action === "sell" || o.action === "buy"; })
              .map(function (o) { return (o.action === "sell" ? "Sell " : "Buy ") + o.name; }).join(" · ")}
          </div>
        </div>
      ) : null}

      <div className="panel">
        <div className="panel-k">Then</div>
        <div className="panel-v">Captain <b>{cap}</b>, vice <b>{vice}</b>.</div>
      </div>

      <div className="panel">
        <div className="panel-k">{gw} deadline</div>
        <div className="panel-v"><b>{leftLine(plan.hours)}</b>{plan.flags.length ? ", " + plan.flags.length + " flagged" : ", nobody flagged"}.</div>
      </div>

      <Reveal id="ld-why" label="Why this plan" open={!!rev["ld-why"]} onToggle={onRev}>
        {plan.kind === "wildcard" ? <div>{plan.why.join(" ")} The solver runs under the xG fixture model and again under the goals model; the fifteen above is equal-or-better under both, and the gap between them is noise.</div> : null}
        {plan.kind === "wildcard" && plan.conflict ? <div>Rule six of the six keeps anyone at or above 60% rival ownership out of the solver, so {plan.conflict.differ} of the fifteen you wrote down are not in this one. The rule guards your rank in six mini-leagues against a field that already owns those players; it is not a points rule. Three fifteens, priced, on the Plan tab shows what it costs and lets you lock them back in.</div> : null}
        {plan.kind === "transfers" ? <div>Best plan worth {one(plan.tp.value)} expected points over five gameweeks, margin {two(plan.tp.margin)} over the next genuinely different plan, confidence {plan.tp.confidence}.</div> : null}
        {plan.kind === "hold" ? <div>{plan.tp.reasons.join(" ") || "No swap gains more than four expected points over five gameweeks."}</div> : null}
        <div>Captaincy is the highest expected-value attacker in the XI, flagged players excluded.</div>
      </Reveal>
      <Reveal id="ld-cost" label="Bank and free transfers" open={!!rev["ld-cost"]} onToggle={onRev}>
        {plan.kind === "wildcard" ? <div>Fifteen costs {money(plan.cost)} of a {money(ctx.budget)} selling value, leaving {money(plan.bank)} in the bank. The chip itself costs nothing; set one expires at the {"GW" + (WEEKLY.chips ? WEEKLY.chips.set1_expires_gw : 19)} deadline.</div> : null}
        {plan.kind !== "wildcard" ? <div>{plan.tp.hits ? "A hit of " + plan.tp.hits + " points is already subtracted above." : "No hit: " + plan.tp.k + " of your " + ctx.ft + " free transfers."} Bank afterwards {money(plan.tp.bankAfter)}.</div> : null}
      </Reveal>
      {plan.flags.length ? (
        <Reveal id="ld-flag" label="Flagged players" open={!!rev["ld-flag"]} onToggle={onRev}>
          {plan.flags.map(function (f) {
            return <div key={f.id}>{f.name}: {flagWord(f.status)}{f.chance === null ? "" : ", " + f.chance + "% to play"}{f.news ? " — " + f.news : ""}</div>;
          })}
        </Reveal>
      ) : null}

      {appDraft.text ? (
        <div className="panel" data-testid="ld-draft-app">
          <div className="panel-k">{"Draft" + (appDraft.when ? ", by " + appDraft.when : "")}</div>
          <div className="panel-v">{appDraft.text}</div>
        </div>
      ) : null}
      {lv.state === "aside" ? <div className="dim" data-testid="ld-aside" style={{ marginTop: "8px" }}>{lv.note}</div> : null}
      <div className="dim" style={{ marginTop: "8px" }}><Tier k="model" /> xP on xG strength · <Tier k="T0" /> prices, flags, deadline</div>
    </div>
  );
}

/* iOS 27 · the notes above every view, all of them about the copy of the app or of the data on this device: a newer build
   waiting (IOS27-07), a copy that is not saving (IOS27-04), a change that did not save (IOS27-05), a first launch as an app
   with nothing saved (IOS27-10) and what a check for new data found. Module-level, props only, total for any props. */
function StoreNotes(props) {
  const s = props.save && typeof props.save === "object" ? props.save : {};
  const err = s.err && typeof s.err === "object" ? s.err : {};
  const why = typeof err.state === "string" && err.state ? err.state : typeof err.ui === "string" ? err.ui : "";
  const none = s.mode === "none";
  const msg = typeof props.check === "string" ? props.check : "";
  if (!props.update && !none && !why && !props.fresh && !msg) return null;
  return (
    <div className="notes">
      {props.update ? <button className="btn upd" data-testid="update-ready" onClick={props.onReload}>New build ready. Tap to reload.</button> : null}
      {none ? <div className="note note-w" data-testid="store-none">This copy is not saving on this device. Export before you close it.</div> : null}
      {!none && why ? <div className="note note-w" data-testid="store-err">Last change not saved ({why}). Export now.</div> : null}
      {props.fresh ? <button className="btn upd" data-testid="new-here" onClick={props.onImport}>New here? Import the export from Safari.</button> : null}
      {msg ? <div className="note" data-testid="check-msg">{msg}</div> : null}
    </div>
  );
}

/* iOS 27 · IOS27-11. The one status region, mounted for good and never keyed: only its text changes. A screen reader
   speaks a change to it. Where ariaNotify exists the app calls that instead and leaves this empty, so an outcome is
   spoken once. */
function Announcer(props) {
  return <div className="vh" role="status" data-testid="announce">{typeof props.text === "string" ? props.text : ""}</div>;
}

/* iOS 27 · IOS27-15. The numbers the harness cannot know, read from the device when the section opens (and again when
   the window is resized or turned) and printed as text that can be selected or copied. props.mode is the storage mode
   App holds; persisted() and estimate() are asked once on mount. Total for any props. */
function DeviceReadout(props) {
  const [, setTick] = React.useState(0);
  const [mem, setMem] = React.useState({ persisted: "checking", usage: "checking" });
  const [said, setSaid] = React.useState("");
  React.useEffect(function () {
    const h = function () { setTick(function (t) { return t + 1; }); };
    try { window.addEventListener("resize", h); window.addEventListener("orientationchange", h); } catch (e) { /* nothing to listen to */ }
    return function () { try { window.removeEventListener("resize", h); window.removeEventListener("orientationchange", h); } catch (e) { /* noop */ } };
  }, []);
  React.useEffect(function () {
    let dead = false;
    const put = function (k, v) { if (!dead) setMem(function (m) { const o = { persisted: m.persisted, usage: m.usage }; o[k] = v; return o; }); };
    const st = typeof navigator !== "undefined" && navigator ? navigator.storage : null;
    try {
      if (st && typeof st.persisted === "function") st.persisted().then(function (v) { put("persisted", v ? "granted" : "not granted"); }, function () { put("persisted", "n/a"); });
      else put("persisted", "n/a");
      if (st && typeof st.estimate === "function") st.estimate().then(function (e) { put("usage", bytesText(e && e.usage) + " of " + bytesText(e && e.quota)); }, function () { put("usage", "n/a"); });
      else put("usage", "n/a");
    } catch (e) { put("persisted", "n/a"); put("usage", "n/a"); }
    return function () { dead = true; };
  }, []);
  const rows = readDevice(props.mode, mem);
  const text = "FPL Mission Control " + APP_VERSION + "\n" + rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n");
  return (
    <div data-testid="device-readout">
      {rows.map(function (r) { return <KV key={r[0]} k={r[0]} v={r[1]} />; })}
      {canCopy() ? <button className="btn" data-testid="device-copy" onClick={function () {
        if (typeof props.onCopy !== "function") return;
        props.onCopy(text).then(function (ok) { setSaid(ok ? "copied to the clipboard" : "the clipboard refused; select the lines above instead"); });
      }}>Copy</button> : null}
      {said ? <div className="dim">{said}</div> : null}
      <div className="dim">Read from this device each time it draws. A field that reads n/a is one this browser does not offer.</div>
    </div>
  );
}

function Header(props) {
  const ctx = props.ctx;
  // the audit of 30 Nov: the first thing to close is often the Draft claim (the waiver run, a day before the deadline), so the
  // header names it while it is ahead, and the deadline is labelled Classic (N3: every figure names its game)
  const draftHours = (function () {
    const w = ctx && ctx.draft && typeof ctx.draft.waiversTime === "string" ? msOf(ctx.draft.waiversTime) : 0, n = ctx ? Number(ctx.now) : NaN;
    return w && isFinite(n) && w > n ? (w - n) / 3600000 : null;
  })();
  return (
    <div className="hdr">
      <div className="hdr-l">
        <h1 data-testid="title">FPL Mission Control</h1>
      </div>
      <div className="hdr-r">
        <button className="btn-sm btn-ic" data-testid="refresh" aria-label={props.routine ? "Refresh everything now" : props.check ? "Check for new data" : "Refresh player data"}
          onClick={props.onRefresh} aria-busy={props.busy ? "true" : "false"}>
          <RefreshCw aria-hidden="true" />
        </button>
        <button className="btn-sm btn-ic" data-testid="menu" aria-label="Menu" aria-expanded={props.menuOpen ? "true" : "false"}
          onClick={props.onMenu}>
          <Ellipsis aria-hidden="true" />
        </button>
      </div>
      <div className="status" data-testid="status">
          <span><b>{(ctx.hoursToDeadline <= 0 ? "Saved GW" : "GW") + ctx.nextEvent}</b></span>
          {draftHours !== null ? <span data-testid="status-draft">{"Draft claims " + leftLine(draftHours)}</span> : null}
          <span>{"Classic " + deadlineLine(ctx.hoursToDeadline)}</span>
          {props.locked ? <span>{money(props.locked.bank) + " at lock"}</span> : <span>{typeof ctx.ft === "number" && isFinite(ctx.ft) ? ctx.ft + (ctx.ft === 1 ? " free transfer" : " free transfers") : "free transfers —"}</span>}
          {props.busy ? <span>Refreshing…</span> : props.locked ? null : <span>{money(ctx.bank) + " in the bank"}</span>}
          {props.busy ? null : <span className={dataAgeTone(dataAgeH(ctx)) || undefined} data-testid="data-age" aria-label={(props.locked ? "Saved plan. " : "") + dataAgeText(dataAgeH(ctx))}>{(props.locked ? "Plan " : "") + dataAgeShort(dataAgeH(ctx))}</span>}
      </div>
      {props.menu || null}
    </div>
  );
}

function Tabs(props) {
  return (
    <nav className="tabs" aria-label="Sections">
      {TABS.map(function (t) {
        const Icon = t.Icon;
        const on = props.tab === t.id;
        return (
          <button key={t.id} className="tabi" data-tab={t.id} data-testid={"tab-" + t.id}
            aria-label={t.aria || t.label} aria-current={on ? "true" : "false"}
            onClick={function () { props.onTab(t.id); }}>
            <Icon aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Menu(props) {
  return (
    <div className="menu" role="menu" data-testid="menu-pop">
      <div className="mhead">Mode</div>
      <button className="menu-i" role="menuitem" data-mode="simple" aria-current={props.mode === "simple" ? "true" : "false"}
        onClick={function () { props.onMode("simple"); }}><Check aria-hidden="true" />Simple</button>
      <button className="menu-i" role="menuitem" data-mode="full" aria-current={props.mode === "full" ? "true" : "false"}
        onClick={function () { props.onMode("full"); }}><Layers aria-hidden="true" />Full</button>
      <div className="mhead">Open</div>
      <button className="menu-i" role="menuitem" data-menu="weekly" onClick={function () { props.onJump("plan-week","plan"); }}><Crosshair aria-hidden="true" />Points planner</button>
      <button className="menu-i" role="menuitem" data-menu="opponents" onClick={function () { props.onJump("rv-scout", "rivals"); }}><Users aria-hidden="true" />Opponent planner</button>
      <button className="menu-i" role="menuitem" data-menu="guide" onClick={function () { props.onJump("lab-guide"); }}><BookOpen aria-hidden="true" />Guide</button>
      <button className="menu-i" role="menuitem" data-menu="glossary" onClick={function () { props.onJump("lab-gloss"); }}><ListChecks aria-hidden="true" />Glossary</button>
      <button className="menu-i" role="menuitem" data-menu="export" onClick={function () { props.onJump("lab-export"); }}><Download aria-hidden="true" />Export</button>
      <button className="menu-i" role="menuitem" data-menu="import" onClick={function () { props.onJump("lab-import"); }}><Upload aria-hidden="true" />Import</button>
      {(Array.isArray(props.plans) ? props.plans : []).filter(function (x) { return !!x && typeof x.id === "string" && typeof x.label === "string"; }).map(function (x) {
        return <button key={x.id} className="menu-i" role="menuitem" data-menu={x.id} onClick={function () { props.onJump(x.id, x.tab); }}><Layers aria-hidden="true" />{x.label}</button>;
      })}
    </div>
  );
}

/* The menu's way in to the next gameweek's plan: one item for each part that is still ahead of its own deadline. */
function chipCommitment(mc, now) {
  const data=mc?.MC;
  const next=data?.gw?.events?.find(g=>Date.parse(g.dl)>now);
  return next && monthChipPolicy(data,next.id);
}

function nextPlanMenu(mc, now) {
  return [["classic", "plan-next", "plan", " wildcard"], ["draft", "df-next", "draft", " Draft claims"], ["redraft", "df-redraft", "draft", "Re-draft board"]].map(function (x) {
    if (x[0]==="classic" && chipCommitment(mc,now)) return null;
    const v = nextPlanView(mc, x[0], now);
    return v.ok ? { id: x[1], tab: x[2], label: x[0] === "redraft" ? x[3] : v.settled ? v.title : "GW" + v.gw + x[3] } : null;
  }).filter(Boolean);
}

/* E-259 (19 Dec 2026). The manager: "Make sure that winning every weekly fpl cup and H2H game as well to maximise points
   scoring", then "Include this as a permanent part of the app and GW by GW objectives". Every cup and head-to-head match,
   each game on its own (N3), read from PRE.matchups for the plan PRE was made on (one hash). A match prints both sides'
   expected points and the chance of coming out ahead after calibration, from its certainty entry (Classic
   c-h2h-<league>-<gw> or c-cup-<league>-<gw>, Draft d-h2h-<gw>). Each match prints its own entry's calibrated chance, or the
   reason it has none (and a dash in the Plan and Draft tables); a drawn figure never stands in for one (N7; E-229 as restated on 19 Dec 2026). A chance is
   rounded down and held to 1..99 (N5). Each half carries its next gameweek, so the Now tab shows that week and no other.
   The plan's objective stays expected points (E-221): the matches are objectives shown, never a reason to re-solve it.
   Total: junk in, an empty view out. */
const MU_CHIP = { wildcard: "a wildcard", freehit: "a free hit", bboost: "a bench boost", "3xc": "a triple captain" };
const MU_RESULT = { W: "won", D: "drew", L: "lost" };
function matchupsView(mc) {
  const blank = function (game) { return { ok: false, why: "", game: game, team: "", gw: null, next: null, horizon: null, redraft: null, weeks: [], later: [], record: [], unread: [], cal: false, ids: [], labels: {} }; };
  const out = { ok: false, cert: null, classic: blank("classic"), draft: blank("draft") };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const int = function (x) { return fin(x) && Math.floor(x) === x; };
    const str = function (v, max) { return typeof v === "string" && v.trim() && v.length <= max && !/undefined|NaN|\[object|Infinity/.test(v) ? v.trim() : ""; };
    /* A why is printed in plain words (N7; 19 Dec 2026's second read): a bracketed part that names a file, a path or an address (a
       raw error the feed carried) is left out, and a why that still names one gives way to the plain default. */
    const RAW_WHY = /\.(json|cjs|js|jsx|py|md)\b|\/|:\/\//;
    const plainWhy = function (v, max) { const w = str(v, max).replace(/\s*\([^()]*\)/g, function (b) { return RAW_WHY.test(b) ? "" : b; }).trim(); return w && !RAW_WHY.test(w) ? w : ""; };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN)) return out;
    const MU = mc.PRE.matchups;
    // a build with no matches, or matches worked out for another plan, says which in plain words (never a file name)
    if (!isO(MU)) { out.classic.why = "no cup or head-to-head matches were worked out for it"; out.draft.why = "no head-to-head matches were worked out for it"; return out; }
    if (typeof mc.PRE.hash !== "string" || !mc.PRE.hash || mc.PRE.hash !== mc.PLAN.hash) { out.classic.why = out.draft.why = "the matches were worked out for another plan"; return out; }
    out.cert = certaintyBlock(mc);
    const P = isO(mc.E) && isO(mc.E.P) ? mc.E.P : {};
    const pctOf = function (p) { return Math.min(99, Math.max(1, Math.floor(p * 100 + 1e-9))); };
    const oppText = function (o) { return !isO(o) ? "" : o.average === true ? "the league average" : o.bye === true ? "a bye" : str(o.team, 80) || (int(o.entry) ? "entry " + o.entry : ""); };
    // the FPL Cup is the cup of the game's own Overall league, classic league 314 (the table the feed reads the field from)
    const leagueText = function (kind, L) { const nm = isO(L) ? str(L.name, 60) : ""; return kind === "cup" ? (isO(L) && L.classic === 314 ? "FPL Cup" : nm ? nm + " cup" : "Cup") : nm || "Head-to-head league"; };
    const listOf = function (a) { return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
    /* Whose player each one is, from each side's own weight (a, b): a player both sides field under different armbands is named
       as both, with each armband (the first read of 19 Dec 2026 found a vice-captain of his printed as "theirs" because the
       opponent captained him). A block without the two weights says only which side the player's net weight counts for. */
    const swingOf = function (e, draft) {
      const S = e && Array.isArray(e.basis.swing) ? e.basis.swing : [];
      const arm = function (k) { return draft ? "" : k >= 3 ? "triple captain" : k === 2 ? "captain" : ""; };
      const whose = function (x) {
        const a = int(x.a) && x.a >= 0 ? x.a : null, b = int(x.b) && x.b >= 0 ? x.b : null;
        if (a === null || b === null || a - b !== x.w) return x.w > 0 ? "counts for you" : "counts for them";
        if (a > 0 && b > 0) return a > b ? "your " + (arm(a) || "player") + (arm(b) ? ", their " + arm(b) : ", in their eleven too") : "their " + (arm(b) || "player") + (arm(a) ? ", your " + arm(a) : ", in your eleven too");
        return a > 0 ? "yours" + (arm(a) ? ", " + arm(a) : "") : "theirs" + (arm(b) ? ", " + arm(b) : "");
      };
      return S.filter(function (x) { return isO(x) && int(x.id) && isO(P[x.id]) && str(P[x.id].n, 40) && fin(x.w) && x.w !== 0; }).slice(0, 5).map(function (x) {
        return P[x.id].n + " (" + whose(x) + ")"; });
    };
    const matchOf = function (gw, kind, league, opp, id, extra, draft) {
      const e = typeof id === "string" ? certaintyEntry(mc, id) : null;
      const sd = e && isO(e.basis.sides) && isO(e.basis.sides.a) && isO(e.basis.sides.b) && fin(e.basis.sides.a.ep) && fin(e.basis.sides.b.ep) ? e.basis.sides : null;
      const op = oppText(opp);
      return Object.assign({ key: (id || kind) + "-" + gw + "-" + op, gw: gw, kind: kind, league: league, opp: op, id: e ? id : null, want: typeof id === "string" ? id : null, entry: e, chanced: typeof id === "string",
        mine: sd ? sd.a.ep : null, theirs: sd ? sd.b.ep : null, cal: e ? pctOf(e.p) : null, raw: e && fin(e.pRaw) && e.pRaw >= 0 && e.pRaw <= 1 ? pctOf(e.pRaw) : null, pct: null,
        swing: swingOf(e, draft), round: "", held: "", chips: "", why: "" }, extra || {});
    };
    /* N5 and E-229, as the first read of 19 Dec 2026 read them: each match prints its entry's calibrated chance, and a match whose
       entry is missing or failed says why (and prints a dash in the Plan and Draft tables). The drawn figure is never swapped in for
       the others: it comes from the same entry, so it fills no gap, and a table's column stays all calibrated or dashes whatever one match lacks. */
    const noChance = function (id) {
      if (!out.cert) return "no chance was drawn for this plan in this build";
      const f = typeof id === "string" && Object.prototype.hasOwnProperty.call(out.cert.entries, id) ? out.cert.entries[id] : null;
      const w = isO(f) && f.ok !== true ? str(f.why, 160) : "";
      return w && !/\.(json|cjs|js|jsx|py|md)\b|\/|:\/\/|^failed:|^time$/.test(w) ? "its chance could not be drawn: " + w : "its chance could not be drawn in this build";
    };
    const settle = function (v) {
      const rows = [].concat.apply([], v.weeks.map(function (w) { return w.matches; })).filter(function (m) { return m.chanced; });
      v.cal = rows.some(function (m) { return m.cal !== null; });
      rows.forEach(function (m) { m.pct = m.cal; if (m.cal === null && !m.why) m.why = noChance(m.want); });
      rows.forEach(function (m) { if (m.id) { v.ids.push(m.id); v.labels[m.id] = ("GW" + m.gw + " v " + m.opp + (v.game === "classic" ? ", " + m.league : "")).slice(0, 80); } });
      v.gw = v.weeks.length ? v.weeks[0].gw : null;
    };
    const resText = function (r) { return isO(r) && MU_RESULT[r.result] && int(r.gw) && fin(r.mine) && fin(r.theirs) ? "GW" + r.gw + " " + MU_RESULT[r.result] + " " + r.mine + "–" + r.theirs + " v " + oppText(r.opp) : ""; };
    const tableText = function (r) {
      // the size only from a table read whole; a table read in part, or not read, says which (19 Dec 2026's second read: "50th of 50")
      const at = int(r.rank) ? ordinalOf(r.rank) + (int(r.of) ? " of " + r.of : "") : r.table === "part" ? "not in the part of its table read" : r.table === "none" ? "its table was not read" : "not in the table read";
      return at + (fin(r.pts) ? " on " + r.pts + " points" : "") +
        (int(r.w) && int(r.d) && int(r.l) ? ": " + r.w + " won, " + r.d + " drawn, " + r.l + " lost" : "") + ".";
    };
    const recent = function (a) { const t = (Array.isArray(a) ? a : []).map(resText).filter(Boolean); return t.length ? " Last " + t.length + ": " + t.slice().reverse().join("; ") + "." : ""; };

    /* Classic */
    const CL = MU.classic, C = out.classic;
    if (isO(CL) && CL.game === "classic") {
      C.team = str(CL.team, 80); C.horizon = int(CL.horizon) ? CL.horizon : null; C.next = int(CL.next) ? CL.next : null;
      if (CL.ok !== true) C.why = plainWhy(CL.why, 240) || "no Classic matches were worked out for it";
      else {
        C.ok = true;
        C.weeks = (Array.isArray(CL.weeks) ? CL.weeks : []).filter(function (w) { return isO(w) && int(w.gw) && Array.isArray(w.matches); }).map(function (w) {
          return { gw: w.gw, matches: w.matches.filter(isO).map(function (m) {
            const kind = m.kind === "cup" ? "cup" : "h2h";
            const ch = Array.isArray(m.chipsLeft) ? m.chipsLeft.filter(function (c) { return !!MU_CHIP[c]; }).map(function (c) { return MU_CHIP[c]; }) : null;
            const hd = isO(m.held) ? (m.held.reverted === true ? "held on the fifteen they go back to after their free hit" + (int(m.held.event) ? " (GW" + m.held.event + ")" : "")
              : "held on their" + (int(m.held.event) ? " GW" + m.held.event : " last") + " fifteen") : "";
            return matchOf(w.gw, kind, leagueText(kind, m.league), m.opp, typeof m.entry === "string" ? m.entry : null,
              { round: str(m.round, 40).replace(/\d{5,}/g, function (d) { return grp(d); }), held: hd, chips: ch === null ? "" : ch.length ? "they still hold " + listOf(ch) : "they hold no chip in this set", why: str(m.why, 200) }, false);
          }) };
        }).filter(function (w) { return w.matches.length > 0; });
        C.later = (Array.isArray(CL.later) ? CL.later : []).filter(function (w) { return isO(w) && int(w.gw) && Array.isArray(w.matches); }).map(function (w) {
          const ms = w.matches.filter(isO);
          return { gw: w.gw, n: ms.length, text: ms.map(function (m) { const k = m.kind === "cup" ? "cup" : "h2h"; return leagueText(k, m.league) + " v " + oppText(m.opp); }).join("; ") };
        }).filter(function (w) { return !!w.text; });
        C.record = (Array.isArray(CL.record) ? CL.record : []).filter(isO).map(function (r) {
          if (r.kind === "cup") {
            const res = (Array.isArray(r.results) ? r.results : []).map(resText).filter(Boolean), last = res.length ? res[res.length - 1] : "";
            const st = r.status === "won" ? "won the cup" + (last ? ", " + last : "") + "." : r.status === "out" ? "out" + (last ? ", " + last : "") + "." : r.status === "through" ? "through" + (last ? ", " + last : "") + "; the next round is not drawn yet." : r.status === "in" ? "in, with a tie to play." : "";
            return st ? leagueText("cup", r.league) + ": " + st : "";
          }
          return leagueText("h2h", r.league) + ": " + tableText(r) + recent(r.results);
        }).filter(Boolean);
        // a league whose fixtures the refresh could not read whole: named, none of its matches listed (its record keeps the table's own place)
        C.unread = (Array.isArray(CL.unread) ? CL.unread : []).filter(isO).map(function (u) { return leagueText(u.kind === "cup" ? "cup" : "h2h", u.league) + ": " + (plainWhy(u.why, 160) || "its fixtures could not be read") + "."; });
        settle(C);
      }
    }
    /* Draft (never added to or compared with Classic) */
    const DR = MU.draft, D = out.draft;
    if (isO(DR) && DR.game === "draft") {
      D.team = str(DR.team, 80); D.horizon = int(DR.horizon) ? DR.horizon : null; D.next = int(DR.next) ? DR.next : null; D.redraft = int(DR.redraft) ? DR.redraft : null;
      const lname = isO(mc.MC) && isO(mc.MC.draft) && isO(mc.MC.draft.league) ? str(mc.MC.draft.league.name, 60) : "";
      if (DR.ok !== true) D.why = plainWhy(DR.why, 240) || "no Draft matches were worked out for it";
      else {
        D.ok = true;
        D.weeks = (Array.isArray(DR.weeks) ? DR.weeks : []).filter(function (w) { return isO(w) && int(w.gw) && str(w.opp, 80); }).map(function (w) {
          return { gw: w.gw, matches: [matchOf(w.gw, "h2h", lname || "Draft league", { team: w.opp }, typeof w.entry === "string" ? w.entry : null, null, true)] };
        });
        D.later = (Array.isArray(DR.later) ? DR.later : []).filter(function (w) { return isO(w) && int(w.gw) && str(w.opp, 80); }).map(function (w) { return { gw: w.gw, text: "v " + w.opp.trim() }; });
        const R = DR.record;
        if (isO(R)) D.record = [(lname || "Draft league") + ": " + tableText(R) + recent((Array.isArray(R.results) ? R.results : []).map(function (x) { return isO(x) ? Object.assign({}, x, { opp: { team: x.opp } }) : x; }))];
        settle(D);
      }
    }
    out.ok = out.classic.ok || out.draft.ok;
  } catch (e) { return { ok: false, cert: null, classic: blank("classic"), draft: blank("draft") }; }
  return out;
}

/* First sight (30 Nov 2026): the full-season view of the first wildcard (pipeline/season_ep.cjs, then season.py: the
   rest of the season solved by solve.classic from where each path leaves the squad after GW19). Shown only when PRE
   carries it for this plan (precompute.cjs folds it only on a matching hash). */
/* E-222 (the audit of 30 Nov 2026, wf_ecaaa400-0b9, each finding confirmed by two skeptics). C1 rule 2 is a hard gate
   (master prompt, rule 4): the armband goes to the eleven's best attacker (MID or FWD) on expected points, never to a
   flagged player. The solver's armband is the eleven's highest expected points in any position (solve.classic, untouched),
   so in GW19 it named Gabriel, a defender, by 0.02. c1Arm applies the gate to one eleven. c1PlanArmbands puts every planned
   week of every path through it once, as the app loads, so every panel names the same armband. A week where the armband
   moves keeps c1 = { from, give }: the solver's pick, and the points the gate gives up on paper, said beside it. The
   solver's figures stay as solved. A week the manager fixed himself is his and is left alone. */

/* E-259: the line above each game's certainty note in a match panel; the two notes are never one (N3). */
function muNoteHead(game, n) {
  if (game !== "classic" && game !== "draft") return null;
  return <div className="dim" data-testid={"mu-note-head-" + game}><span className={game === "classic" ? "tag tag-s" : "tag"}>{game === "classic" ? "Classic" : "Draft"}</span> {n === 1 ? "How this chance is made, and its limits:" : "How these chances are made, and their limits:"}</div>;
}
/* E-259: the Now tab's "This gameweek's matches", from matchupsView: the next gameweek's cup and head-to-head matches, each
   game in its own block (N3). Each line: the opponent, both sides' expected points, and the chance of coming out ahead. Two
   closed reveals: what each match turns on (the players it swings on, the fifteen they are held on, their chips) and how
   sure the chances are (a certainty line for each match printed with a chance, then the note of each game that has a line; 19 Dec
   2026's fifth read). A game the build carries no matches for says why. */
function MatchesWeek(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("MatchesWeek: props must be an object");
  const v = props.view;
  if (!v || typeof v !== "object" || !v.classic || typeof v.classic !== "object" || !v.draft || typeof v.draft !== "object") throw new TypeError("MatchesWeek: view must be a matchupsView");
  const rev = props.rev && typeof props.rev === "object" ? props.rev : {}, onRev = typeof props.onRev === "function" ? props.onRev : function () {};
  /* This gameweek is the half's next gameweek and no other (19 Dec 2026's second read: the first listed week stood in for it).
     Past the chip stop the next gameweek's Classic matches sit in the fixtures after: they are named, with the reason no chance
     is drawn (the plan, and so his side, stops at the chip stop; N7). */
  const C = v.classic, D = v.draft;
  const atNext = function (H) { return H.ok && typeof H.next === "number" && Array.isArray(H.weeks) ? H.weeks.filter(function (w) { return w.gw === H.next; })[0] || null : null; };
  const wkC = atNext(C), wkD = atNext(D);
  const lateC = !wkC && C.ok && typeof C.next === "number" && Array.isArray(C.later) ? C.later.filter(function (w) { return w.gw === C.next; })[0] || null : null;
  // the same for Draft past its horizon (19 Dec 2026's third read): from the last deadline before the re-draft until a refresh after it,
  // the next gameweek's match is in the fixtures after; it is named, with the reason no chance is drawn
  const lateD = !wkD && D.ok && typeof D.next === "number" && Array.isArray(D.later) ? D.later.filter(function (w) { return w.gw === D.next; })[0] || null : null;
  const stopD = typeof D.horizon === "number" ? " (GW" + D.horizon + ")" : "";
  const stopC = typeof C.horizon === "number" ? " (GW" + C.horizon + ")" : "";
  const lineOf = function (m) {
    return "v " + m.opp + (m.mine !== null && m.theirs !== null ? " · " + one(m.mine) + " against " + one(m.theirs) + " expected" : "") + (m.pct !== null ? " · " + m.pct + "%" : m.why ? " · " + m.why : "");
  };
  const toneOf = function (m) { return m.pct === null ? "" : m.pct >= 60 ? "go" : m.pct < 40 ? "out" : ""; };
  const noteOf = function (g) {
    // drawn only beside a printed chance, which is calibrated (a match without one prints its reason instead)
    return "%: your chance of coming out ahead after calibration on the record (a tie counts half), rounded down." +
      (g.game === "classic" ? " Your side is the plan's for that week, hits taken off; theirs is the best eleven of the fifteen they last published (the one before it, after a free hit), with no chip." : " Each roster's best eleven on expected points; Draft has no captain.");
  };
  const count = function (wk) { return wk ? wk.matches.length + (wk.matches.length === 1 ? " match" : " matches") : ""; };
  const sureC = wkC ? wkC.matches.filter(function (m) { return !!m.entry; }) : [], sureD = wkD ? wkD.matches.filter(function (m) { return !!m.entry; }) : [];
  const scale = v.cert ? v.cert.scale : undefined;
  const swingLine = function (m) {
    const bits = [];
    if (m.swing.length) bits.push("turns on " + m.swing.join(", "));
    if (m.held) bits.push(m.held);
    if (m.chips) bits.push(m.chips);
    return bits.length ? "v " + m.opp + ": " + bits.join("; ") + "." : "";
  };
  const swingC = wkC ? wkC.matches.map(swingLine).filter(Boolean) : [], swingD = wkD ? wkD.matches.map(swingLine).filter(Boolean) : [];
  // the header names players only when a line does (a match with no chance drawn has none, only how the opponent is held)
  const anyC = wkC ? wkC.matches.some(function (m) { return m.swing.length > 0; }) : false, anyD = wkD ? wkD.matches.some(function (m) { return m.swing.length > 0; }) : false;
  return (
    <div data-testid="cmd-matches">
      <div data-testid="cmd-matches-classic">
        <div className="dim" data-testid="cmd-matches-classic-head"><span className="tag tag-s">Classic</span> {wkC ? "GW" + wkC.gw + ", " + count(wkC) + ". Objective: win every one." :
          lateC ? "GW" + lateC.gw + ", " + lateC.n + (lateC.n === 1 ? " match" : " matches") + ". Objective: win every one. No chance is drawn after the chip stop" + stopC + ", where the plan stops: " + lateC.text + "." :
          C.ok ? "No cup or head-to-head match in the next gameweek." : "The cup and head-to-head matches."}</div>
        {!C.ok ? <div className="note" data-testid="cmd-matches-classic-why">{"Not drawn in this build: " + (C.why || "no Classic matches") + "."}</div> : null}
        {C.ok && C.unread.length ? <div className="note" data-testid="cmd-matches-classic-unread">{"Not read in this build: " + C.unread.join(" ")}</div> : null}
        {wkC ? wkC.matches.map(function (m) { return <KV key={m.key} k={m.league + (m.round ? " · " + m.round : "")} v={lineOf(m)} tone={toneOf(m)} />; }) : null}
        {wkC && wkC.matches.some(function (m) { return m.pct !== null; }) ? <div className="dim" data-testid="cmd-matches-classic-note">{noteOf(C)}</div> : null}
      </div>
      <div data-testid="cmd-matches-draft">
        <div className="dim"><span className="tag">Draft</span> {wkD ? "GW" + wkD.gw + ", " + count(wkD) + ". Objective: win it." :
          lateD ? "GW" + lateD.gw + ", 1 match. Objective: win it. " + (D.redraft ? "No chance is drawn until the re-draft sets the new rosters" : "No chance is drawn past the Draft horizon" + stopD) + ": " + lateD.text + "." :
          D.ok ? (D.redraft ? "No Draft match in the next gameweek before the re-draft." : "No Draft match in the next gameweek.") : "The head-to-head match."}</div>
        {!D.ok ? <div className="note" data-testid="cmd-matches-draft-why">{"Not drawn in this build: " + (D.why || "no Draft matches") + "."}</div> : null}
        {wkD ? wkD.matches.map(function (m) { return <KV key={m.key} k={m.league} v={lineOf(m)} tone={toneOf(m)} />; }) : null}
        {wkD && wkD.matches.some(function (m) { return m.pct !== null; }) ? <div className="dim" data-testid="cmd-matches-draft-note">{noteOf(D)}</div> : null}
      </div>
      <div className="dim"><Tier k="T0" /> fixtures and tables · <Tier k="model" /> expected points and chances</div>
      <div className="dim" data-testid="cmd-matches-more">{"Every match after this week: Classic on the Plan tab, Draft on the Draft tab."}</div>
      {swingC.length || swingD.length ? (
        <Reveal id="cmd-matches-swing" label={anyC || anyD ? "What each match turns on" : "How each opponent is held"} open={!!rev["cmd-matches-swing"]} onToggle={onRev}>
          <div data-testid="cmd-matches-swing">
            {swingC.length ? <div className="dim"><span className="tag tag-s">Classic</span> {anyC ? "The players whose points move the margin most (a player both sides field with the same armband cancels out):" : "How each opponent is held:"}</div> : null}
            {swingC.map(function (t, i) { return <div key={"sc" + i} className="dfln">{t}</div>; })}
            {swingD.length ? <div className="dim"><span className="tag">Draft</span> {"The players whose points move the margin most:"}</div> : null}
            {swingD.map(function (t, i) { return <div key={"sd" + i} className="dfln">{t}</div>; })}
          </div>
        </Reveal>
      ) : null}
      {v.cert && (sureC.length || sureD.length) ? (
        <Reveal id="cmd-matches-sure" label="How sure are these chances?" open={!!rev["cmd-matches-sure"]} onToggle={onRev}>
          <div data-testid="cmd-matches-sure">
            {sureC.map(function (m) { return [<div key={"lc" + m.id} className="dim">{"Classic · " + m.league + " · v " + m.opp}</div>, <CertaintyLine key={"cc" + m.id} entry={m.entry} testid="cmd-matches-sure-line" scale={scale} />]; })}
            {sureD.map(function (m) { return [<div key={"ld" + m.id} className="dim">{"Draft · v " + m.opp}</div>, <CertaintyLine key={"cd" + m.id} entry={m.entry} testid="cmd-matches-sure-line" scale={scale} />]; })}
            {sureC.length ? muNoteHead("classic", sureC.length) : null}
            {sureC.length ? <CertaintyNote cert={v.cert} testid="cmd-matches-note-classic" game="classic" ids={sureC.map(function (m) { return m.id; })} labels={C.labels} /> : null}
            {sureD.length ? muNoteHead("draft", sureD.length) : null}
            {sureD.length ? <CertaintyNote cert={v.cert} testid="cmd-matches-note-draft" game="draft" ids={sureD.map(function (m) { return m.id; })} labels={D.labels} /> : null}
          </div>
        </Reveal>
      ) : null}
    </div>
  );
}

/* E-259: one game's cup and head-to-head matches week by week, as the GW-by-GW objectives: the Plan tab's Classic half (to the
   chip stop, as far as the opponents' fifteens were read; MatchesPlan) and the Draft tab's Draft half (to the re-draft;
   MatchesDraft). Each tab keeps to its own game (N3; components CE6): the two halves are never on one tab together except the
   Now tab's this-gameweek block. Each match: both sides' expected points and the chance of coming out ahead; then the fixtures
   after, opponents only; then each league's table and last results; how sure the chances are, behind a closed reveal. */
const MU_COLS = "36px minmax(0,1fr) 84px 44px";
function muXp(m) {
  const f = function (x) { return typeof x === "number" && isFinite(x); };
  return m && typeof m === "object" && f(m.mine) && f(m.theirs) ? one(m.mine) + "–" + one(m.theirs) : "—";
}
function muWinTone(m) { const p = m && typeof m === "object" ? m.pct : null; return typeof p !== "number" || !isFinite(p) ? "dim" : p >= 60 ? "go" : p < 40 ? "out" : ""; }
function muNoteText(g) {
  if (!g || typeof g !== "object" || !Array.isArray(g.weeks)) return "";
  const all = [].concat.apply([], g.weeks.map(function (w) { return w && typeof w === "object" && Array.isArray(w.matches) ? w.matches : []; }))
    .filter(function (m) { return m && typeof m === "object" && m.entry && typeof m.entry === "object" && typeof m.entry.p === "number" && isFinite(m.entry.p); });
  if (!all.length || g.cal !== true) return "No chance was drawn for these matches in this build; each says why.";
  const wins = " About " + one(all.reduce(function (s, m) { return s + m.entry.p; }, 0)) + " wins expected from these " + all.length + " (a tie as half), after calibration.";
  return "xP: expected points, yours then theirs. Win: your chance of coming out ahead after calibration on the record (a tie counts half), rounded down." + wins +
    (g.game === "classic" ? " Your side is the plan's each week, hits taken off; theirs is the best eleven of the fifteen they last published (the one before it, after a free hit), with no chip, so a chip of theirs lifts them."
      : " Each roster's best eleven as it stands today; rosters change before later weeks.");
}
function MatchesPlan(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("MatchesPlan: props must be an object");
  const v = props.view;
  if (!v || typeof v !== "object" || !v.classic || typeof v.classic !== "object" || !Array.isArray(v.classic.weeks)) throw new TypeError("MatchesPlan: view must be a matchupsView");
  const rev = props.rev && typeof props.rev === "object" ? props.rev : {}, onRev = typeof props.onRev === "function" ? props.onRev : function () {};
  const C = v.classic, has = C.ok && C.weeks.length > 0;
  const unchanced = has ? C.weeks.map(function (w) { return w.matches.filter(function (m) { return m.why; }).map(function (m) { return "GW" + w.gw + " v " + m.opp + ": " + m.why + "."; }).join(" "); }).filter(Boolean).join(" ") : "";
  // how sure each match printed with a chance is, one line each in the table's order, as the Now tab prints its week's (N5: every
  // printed chance has its line, and a match whose entry failed has its dash and why instead; 19 Dec 2026's second read found GW17 to
  // the chip stop printed with a note and no line)
  const sureP = has ? [].concat.apply([], C.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); })) : [], scaleP = v.cert ? v.cert.scale : undefined;
  return (
    <div data-testid="plan-matches">
      <div className="dim" data-testid="plan-matches-lede">{"Every cup and head-to-head match to win, week by week" + (has ? ", GW" + C.weeks[0].gw + (C.weeks.length > 1 ? " to GW" + C.weeks[C.weeks.length - 1].gw : "") : "") + ". The plan still scores the most points it can; winning each match is the objective inside it. Draft's head-to-heads are on the Draft tab."}</div>
      {!C.ok ? <div className="note" data-testid="plan-matches-why">{"Not drawn in this build: " + (C.why || "no Classic matches") + "."}</div> : null}
      {C.ok && !has ? <div className="dim" data-testid="plan-matches-why">{C.later.length && typeof C.next === "number" && typeof C.horizon === "number" && C.next > C.horizon ?
        "No chance is drawn after the chip stop (GW" + C.horizon + "), where the plan stops: the fixtures after list each opponent." : "No cup or head-to-head match to the chip stop."}</div> : null}
      {C.ok && C.unread.length ? <div className="note" data-testid="plan-matches-unread">{"Not read in this build: " + C.unread.join(" ")}</div> : null}
      {has ? (
        <div className="tbl" data-testid="plan-matches-table">
          <Row head cols={MU_COLS}><span>GW</span><span>Match</span><span className="rt">xP</span><span className="rt">Win</span></Row>
          {[].concat.apply([], C.weeks.map(function (w) { return w.matches.map(function (m) {
            return (
              <Row key={m.key} cols={MU_COLS}>
                <span>{m.gw}</span><span className="nmw">{m.league + (m.round ? " (" + m.round + ")" : "") + " v " + m.opp}</span>
                <span className="rt dim">{muXp(m)}</span><span className={"rt " + muWinTone(m)} data-testid="plan-matches-win">{m.pct === null ? "—" : m.pct + "%"}</span>
              </Row>
            ); }); }))}
        </div>
      ) : null}
      {has ? <div className="dim" data-testid="plan-matches-note">{muNoteText(C)}</div> : null}
      {unchanced ? <div className="dim" data-testid="plan-matches-unchanced">{unchanced}</div> : null}
      {C.ok && C.record.length ? <div data-testid="plan-matches-record">{C.record.map(function (t, i) { return <div key={"cr" + i} className="dfln">{t}</div>; })}</div> : null}
      {C.ok && C.later.length ? (
        <Reveal id="plan-matches-later" label={"Fixtures after GW" + (has ? C.weeks[C.weeks.length - 1].gw : C.later[0].gw - 1)} open={!!rev["plan-matches-later"]} onToggle={onRev}>
          <div data-testid="plan-matches-later">{C.later.map(function (w) { return <div key={"cl" + w.gw} className="dfln"><b>{"GW" + w.gw}</b>{" " + w.text}</div>; })}</div>
        </Reveal>
      ) : null}
      <div className="dim"><Tier k="T0" /> fixtures and tables · <Tier k="model" /> expected points and chances</div>
      {v.cert && C.ids.length ? (
        <Reveal id="plan-matches-sure" label="How sure are these chances?" open={!!rev["plan-matches-sure"]} onToggle={onRev}>
          <div data-testid="plan-matches-sure">
            {sureP.map(function (m) { return [<div key={"lp" + m.id} className="dim">{"GW" + m.gw + " · " + m.league + " · v " + m.opp}</div>, <CertaintyLine key={"cp" + m.id} entry={m.entry} testid="plan-matches-sure-line" scale={scaleP} />]; })}
            <CertaintyNote cert={v.cert} testid="plan-matches-note-sure" game="classic" ids={C.ids} labels={C.labels} />
          </div>
        </Reveal>
      ) : null}
    </div>
  );
}
function MatchesDraft(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) throw new TypeError("MatchesDraft: props must be an object");
  const v = props.view;
  if (!v || typeof v !== "object" || !v.draft || typeof v.draft !== "object" || !Array.isArray(v.draft.weeks)) throw new TypeError("MatchesDraft: view must be a matchupsView");
  const rev = props.rev && typeof props.rev === "object" ? props.rev : {}, onRev = typeof props.onRev === "function" ? props.onRev : function () {};
  const D = v.draft, has = D.ok && D.weeks.length > 0;
  // how sure each head-to-head printed with a chance is, one line each in the table's order (N5: every printed chance has its line;
  // 19 Dec 2026's third read found GW19 and GW20 printed with the note alone, the month's and the next week's lines elsewhere on the
  // tab covering only some, and none once the deadline passed)
  const sureD = has ? [].concat.apply([], D.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); })) : [], scaleD = v.cert ? v.cert.scale : undefined;
  const unchanced = has ? D.weeks.map(function (w) { return w.matches.filter(function (m) { return m.why; }).map(function (m) { return "GW" + w.gw + " v " + m.opp + ": " + m.why + "."; }).join(" "); }).filter(Boolean).join(" ") : "";
  return (
    <div data-testid="df-matches">
      <div className="dim" data-testid="df-matches-lede">{"Every head-to-head to win, week by week" + (has ? ", GW" + D.weeks[0].gw + (D.weeks.length > 1 ? " to GW" + D.weeks[D.weeks.length - 1].gw : "") + (D.redraft && D.weeks[D.weeks.length - 1].gw === D.redraft - 1 ? ", the last before the re-draft" : "") : "") + ". Draft only; never added to Classic."}</div>
      {!D.ok ? <div className="note" data-testid="df-matches-why">{"Not drawn in this build: " + (D.why || "no Draft matches") + "."}</div> : null}
      {D.ok && !has ? <div className="dim" data-testid="df-matches-why">{D.redraft ? "No head-to-head left before the re-draft." : "No head-to-head left this season."}</div> : null}
      {has ? (
        <div className="tbl" data-testid="df-matches-table">
          <Row head cols={MU_COLS}><span>GW</span><span>Opponent</span><span className="rt">xP</span><span className="rt">Win</span></Row>
          {D.weeks.map(function (w) { const m = w.matches[0]; return (
            <Row key={m.key} cols={MU_COLS}>
              <span>{w.gw}</span><span className="nmw">{m.opp}</span>
              <span className="rt dim">{muXp(m)}</span><span className={"rt " + muWinTone(m)} data-testid="df-matches-win">{m.pct === null ? "—" : m.pct + "%"}</span>
            </Row>
          ); })}
        </div>
      ) : null}
      {has ? <div className="dim" data-testid="df-matches-note">{muNoteText(D)}</div> : null}
      {unchanced ? <div className="dim" data-testid="df-matches-unchanced">{unchanced}</div> : null}
      {D.ok && D.record.length ? <div data-testid="df-matches-record">{D.record.map(function (t, i) { return <div key={"dr" + i} className="dfln">{t}</div>; })}</div> : null}
      {D.ok && D.later.length ? (
        <Reveal id="df-matches-later" label="Fixtures after the re-draft" open={!!rev["df-matches-later"]} onToggle={onRev}>
          <div data-testid="df-matches-later">{D.later.map(function (w) { return <div key={"dl" + w.gw} className="dfln"><b>{"GW" + w.gw}</b>{" " + w.text}</div>; })}</div>
        </Reveal>
      ) : null}
      <div className="dim"><Tier k="T0" /> fixtures and table · <Tier k="model" /> expected points and chances</div>
      {v.cert && D.ids.length ? (
        <Reveal id="df-matches-sure" label="How sure are these chances?" open={!!rev["df-matches-sure"]} onToggle={onRev}>
          <div className="tbl" data-testid="df-matches-sure" style={{ maxHeight: "320px", overflowY: "auto" }}>
            {sureD.map(function (m) { return [<div key={"ld" + m.id} className="dim">{"GW" + m.gw + " · v " + m.opp}</div>, <CertaintyLine key={"cd" + m.id} entry={m.entry} testid="df-matches-sure-line" scale={scaleD} />]; })}
            <CertaintyNote cert={v.cert} testid="df-matches-note-sure" game="draft" ids={D.ids} labels={D.labels} />
          </div>
        </Reveal>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ tab: plan */


/* ------------------------------------------------------------------ tab: command */

function openOf(ui, tab, id) { const v = ui && ui.open ? ui.open[id] : undefined; if (v===undefined && privateEnabled("fpl-weekly") && (tab==="plan" || tab==="draft")) return id===(tab==="plan" ? "plan-week" : "df-week"); return v === undefined ? PRIMARY[tab] === id : !!v; }

/* ------------------------------------------------------------------ v110 §5 D1 · Today: the Command tab

   The kit's vToday sections (the kit's ui.js 90–133: checklist, todayClassic, todayDraft, deltaHtml, whatsNew), as data
   for TabCommand's four new sections. Every figure is read from the baked block (MC), the plan (PLAN), the build's
   precomputed results (PRE), the ported engine (E) or the snapshot (ctx) when the tab draws, and each row names its
   game: Classic and Draft are never added, netted or compared (§1.1, N3). Times are SAST (§1.6). The league table is
   read, never written as prose (§7.6, E-122). Total: junk in any slot gives empty lists, never a throw.
   lv is landingPlanView's answer, so the checklist's Classic item says exactly what the landing card says. */
/* The instant a desk note speaks from: its first "D Mon" (or "D Mon YYYY"), with an "HH:MMZ" that follows within a few
   words, else noon that day. The year is the one that puts the date nearest the reference instant, so a note from late
   December reads right in January. null when the note carries no date (qa/bake.cjs A7 requires one on every note). */
function noteDateMs(note, ref) {
  try {
    const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    const m = /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+(\d{4}))?(?:\D{0,12}?(\d{2}):(\d{2})Z)?/.exec(String(note));
    if (!m) return null;
    const mo = MON[m[2].slice(0, 3).toLowerCase()], hh = m[4] ? +m[4] : 12, mi = m[5] ? +m[5] : 0;
    const r = isFinite(ref) ? ref : Date.now(), y0 = new Date(r).getUTCFullYear();
    const ys = m[3] ? [+m[3]] : [y0 - 1, y0, y0 + 1];
    return ys.map(function (y) { return Date.UTC(y, mo, +m[1], hh, mi); }).sort(function (a, b) { return Math.abs(a - r) - Math.abs(b - r); })[0];
  } catch (e) { return null; }
}
/* The last deadline that has passed in the baked block (the deadline of gw.lastDone), as ms; NaN when unknown. */
function noteWindowStart(mc) {
  try {
    const ev = (mc && mc.gw && Array.isArray(mc.gw.events) ? mc.gw.events : []).filter(function (e) { return e && e.id === mc.gw.lastDone; })[0];
    const t = ev ? Date.parse(ev.dl) : NaN;
    return isFinite(t) ? t : null;   // null, never NaN, when no played gameweek is known (mc_full P05)
  } catch (e) { return null; }
}
function commandView(mc, ctx, lv) {
  const empty = function () {
    return { next: { gw: "", lede: "", items: [] }, last: { classicHead: "", classic: [], draftHead: "", draft: [] },
      flags: { classicHead: "", classic: [], draftHead: "", draft: [], delta: "" }, notes: { lede: "", redraft: "", buildHead: "", build: [], deskHead: "", desk: [], deskOlder: 0 } };
  };
  const view = empty();
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const txt = function (s) { return typeof s === "string" && s.length > 0 && s.length < 2000 ? s : ""; };
    const cash = function (x) { const v = Number(x); return isFinite(v) ? "£" + v.toFixed(1) + "m" : "—"; };
    const plural = function (n, one, many) { return n === 1 ? one : many; };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.E) || !isO(mc.MC.gw) || !isO(ctx)) return view;
    const MC = mc.MC, E = mc.E, P = isO(E.P) ? E.P : {}, D = isO(MC.draft) ? MC.draft : {}, PRE = isO(mc.PRE) ? mc.PRE : {};
    const L = isO(lv) ? lv : {};
    const pName = function (id) { const p = P[id]; return isO(p) && typeof p.n === "string" ? p.n : "id " + (fin(Number(id)) ? String(id) : "?"); };
    const lastDone = Number(MC.gw.lastDone), next = Number(MC.gw.next), now = Number(ctx.now);
    const CHIP = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };

    // (1) last gameweek, each game: Classic from the entry's published weeks, Draft from the league's matches and table
    const gws = isO(MC.classic) && Array.isArray(MC.classic.gws) ? MC.classic.gws.filter(function (g) { return isO(g) && fin(g.gw) && fin(lastDone) && g.gw <= lastDone; }) : [];
    if (gws.length) {
      const g = gws[gws.length - 1], prev = gws.length > 1 ? gws[gws.length - 2] : null;
      view.last.classicHead = "GW" + g.gw + ", from the entry's published picks.";
      if (fin(g.pts) && fin(g.avg)) view.last.classic.push({ label: "Classic GW" + g.gw, value: g.pts + " against an average of " + g.avg, tone: g.pts >= g.avg ? "go" : "out" });
      if (prev && fin(prev.rank) && fin(g.rank)) {
        const diff = prev.rank - g.rank;
        // grouped with no-break spaces, so a seven-digit rank never wraps inside the number on a 360px screen
        const nb = function (n) { return grp(n).replace(/ /g, "\u00a0"); };
        view.last.classic.push({ label: "Classic overall rank, GW" + prev.gw + " to the GW" + g.gw + " close", value: nb(prev.rank) + " to " + nb(g.rank) + (diff === 0 ? ", unchanged" : ", " + (diff > 0 ? "up " : "down ") + nb(Math.abs(diff))), tone: diff > 0 ? "go" : diff < 0 ? "out" : "" });
      }
      const cap = Array.isArray(g.picks) ? g.picks.filter(function (k) { return isO(k) && k.c === true; })[0] : null;
      if (cap) {
        const mult = fin(cap.mult) ? cap.mult : 2, pts = fin(cap.pts) ? cap.pts : 0;
        view.last.classic.push({ label: "Classic captain", value: pName(cap.id) + ", " + (pts * mult) + " points" + (mult === 3 ? " as Triple Captain" : ""), tone: "" });
      }
      if (typeof g.chip === "string" && CHIP[g.chip]) view.last.classic.push({ label: "Classic chip", value: CHIP[g.chip], tone: "" });
      const since = function (id, from) {
        let s = 0; const h = isO(P[id]) && isO(P[id].h) ? P[id].h : {};
        for (let k = from; k <= lastDone && k - from < 60; k++) { const row = h[k]; s += Array.isArray(row) && fin(row[1]) ? row[1] : 0; }
        return s;
      };
      const tl = Array.isArray(MC.classic.transfersLog) ? MC.classic.transfersLog.filter(function (t) { return isO(t) && t.gw === g.gw && fin(t.in) && fin(t.out); }) : [];
      /* E-245 (review of 16 Dec 2026): a Free Hit week's moves are for that week only, so they are named as swaps and
         scored in that week alone; a transfer he keeps is scored from its week to the last finished one, as before. */
      const fhWeek = g.chip === "freehit";
      tl.forEach(function (t) {
        const a = since(t.in, t.gw), b = since(t.out, t.gw);
        view.last.classic.push(fhWeek
          ? { label: "Classic Free Hit swap, GW" + t.gw + " only", value: pName(t.in) + " for " + pName(t.out) + ": " + a + " against " + b + " in GW" + t.gw, tone: a >= b ? "go" : "out" }
          : { label: "Classic transfer, GW" + t.gw, value: pName(t.in) + " in for " + pName(t.out) + ": " + a + " against " + b + " since GW" + t.gw, tone: a >= b ? "go" : "out" });
      });
      if (!tl.length) view.last.classic.push({ label: "Classic transfers, GW" + g.gw, value: "none", tone: "" });
      if (fin(g.hit) && g.hit > 0) view.last.classic.push({ label: "Classic hit", value: "−" + g.hit, tone: "out" });
    } else view.last.classicHead = "No finished Classic gameweek in this build.";
    const me = txt(D.me);
    const m = Array.isArray(D.matches) ? D.matches.filter(function (x) { return isO(x) && x.fin === true && fin(x.gw) && x.gw <= lastDone && (x.a === me || x.b === me); })
      .sort(function (a, b) { return b.gw - a.gw; })[0] : null;
    view.last.draftHead = (isO(D.league) && txt(D.league.name) ? D.league.name + ", " : "") + "head to head.";
    if (m && fin(m.ap) && fin(m.bp)) {
      const mine = m.a === me ? m.ap : m.bp, opp = m.a === me ? m.bp : m.ap, on = m.a === me ? m.b : m.a;
      view.last.draft.push({ label: "Draft GW" + m.gw, value: (mine > opp ? "Won" : mine < opp ? "Lost" : "Drew") + " " + mine + "–" + opp + " against " + txt(on), tone: mine > opp ? "go" : mine < opp ? "out" : "" });
    }
    const tv = draftTableView(MC);
    if (tv.row) view.last.draft.push({ label: "Draft table", value: tv.row, tone: "" });
    const st = Array.isArray(D.standings) ? D.standings.filter(function (s) { return isO(s) && s.name === me; })[0] : null;
    if (st && fin(st.w) && fin(st.d) && fin(st.l) && fin(st.pf) && fin(st.pa)) {
      view.last.draft.push({ label: "Draft record", value: st.w + " won, " + st.d + " drawn, " + st.l + " lost; " + st.pf + " scored, " + st.pa + " conceded", tone: "" });
    }
    if (!view.last.draft.length) view.last.draftHead = "No finished Draft match in this build.";

    // (2) the dated checklist, before the next deadline: times from MC.draft.events[next] and the gameweek's deadline
    if (fin(next)) {
      view.next.gw = String(next);
      const evs = isO(D.events) ? D.events : {}, de = isO(evs[String(next)]) ? evs[String(next)] : {};
      const gwEv = Array.isArray(MC.gw.events) ? MC.gw.events.filter(function (e) { return isO(e) && Number(e.id) === next; })[0] : null;
      const dl = gwEv && typeof gwEv.dl === "string" ? gwEv.dl : (typeof de.dl === "string" ? de.dl : "");
      const items = [];
      const add = function (id, game, due, text) { if (typeof due === "string" && isFinite(Date.parse(due))) items.push({ id: id, game: game, due: due, text: text }); };
      const count = overrideCount(ctx);
      const dv = draftTabView(mc, now, count);
      const both = dv.trades.state === "trades" && Array.isArray(dv.trades.both) ? dv.trades.both : [];
      if (both.length) add("trade", "Draft", de.tr, "Propose " + both[0].get + " from " + both[0].rival + " for " + both[0].give + " (you " + both[0].mine + ", they " + both[0].theirs + " Draft points)");
      const before = typeof (de.wv || dl) === "string" && isFinite(Date.parse(de.wv || dl)) ? new Date(Date.parse(de.wv || dl) - 24 * 3600000).toISOString() : "";
      add("rebuild", "", before, "Refresh the data and ask for a rebuild, so the plan and the claims carry the latest injury news and prices");
      const cv = draftClaimsView(mc, now, count);
      const wvMsC = typeof de.wv === "string" && isFinite(Date.parse(de.wv)) ? Date.parse(de.wv) : null;
      if (cv.state === "sheet" && cv.count) add("claims", "Draft", de.wv, cv.count === 1 ? "Lodge the Draft claim on the Draft tab: " + cv.first : "Lodge the " + cv.count + " Draft claims in the order on the Draft tab, first " + cv.first);
      const blocked = isO(ctx.block) && ctx.block.block === true;
      add("classic", "Classic", dl, blocked ? "Confirm the squad first: the entry's picks and the saved fifteen differ"
        : L.state === "solved" && txt(L.todo) ? L.todo : "Carry out the instruction on the card above, captain and vice included");
      add("draftxi", "Draft", dl, cv.state === "signnow"
        ? (cv.count ? "Sign the " + cv.count + " Draft " + (cv.count === 1 ? "free agent" : "free agents") + " on the Draft tab, first " + cv.first + ", then set the Draft eleven" : "Nothing to sign in Draft this week; set the Draft eleven")
        : cv.state === "nextonly" ? "Set the Draft eleven (the sign-now lines closed at the deadline)"
        : cv.state === "stale" && wvMsC !== null && now >= wvMsC ? "Waivers have settled: check on the Draft site what landed, sign any free agent still worth it, and set the Draft eleven"
        : "Once waivers settle, sign any free agent still worth it and set the Draft eleven");
      // the next run's claims have their own due time: the waiver run, not this gameweek's deadline
      if ((cv.state === "signnow" || cv.state === "nextonly") && cv.nextCount && isO(mc.PRE) && isO(mc.PRE.claims) && isO(mc.PRE.claims.next) && typeof mc.PRE.claims.next.wv === "string") {
        add("draftnext", "Draft", mc.PRE.claims.next.wv, "Lodge the " + cv.nextCount + " Draft " + (cv.nextCount === 1 ? "claim" : "claims") + " for the next waiver run, in the Draft tab's order, first " + cv.nextFirst);
      }
      const done = isO(ctx.state) && isO(ctx.state.done) ? ctx.state.done : {};
      view.next.items = items.map(function (x, i) { return { x: x, i: i }; })
        .sort(function (a, b) { return Date.parse(a.x.due) - Date.parse(b.x.due) || a.i - b.i; })
        .map(function (o) {
          const key = next + ":" + o.x.id, past = isFinite(now) && now >= Date.parse(o.x.due);
          const label = o.x.id === "classic" && past ? "GW" + next + " transfers and captain selection closed" :
            o.x.id === "draftxi" && past ? "GW" + next + " team selection closed" : o.x.text;
          return { id: o.x.id, key: key, game: o.x.game, text: label, due: (past ? "passed, " : "") + sastDate(o.x.due) + " SAST", on: done[key] === true };
        });
      const n = view.next.items.filter(function (x) { return x.on; }).length;
      view.next.lede = n + " of " + view.next.items.length + " done. Tap an item to tick it; the ticks are saved with the rest of your state.";
    }

    // (3) flags on both fifteens: the Classic fifteen as the snapshot has it, the Draft roster as the league has it
    const cf = flagList(ctx, Array.isArray(ctx.squadIds) ? ctx.squadIds : []);
    view.flags.classicHead = "Flagged in the fifteen: " + (cf.length ? cf.length + "." : "nobody.");
    view.flags.classic = cf.map(function (f) {
      return { label: "Classic · " + f.name, value: txt(f.news) || "status " + f.status + (fin(f.chance) ? " " + f.chance + "%" : ""), tone: "out" };
    });
    let roster = [];
    try { roster = typeof E.draftRoster === "function" ? E.draftRoster() : []; } catch (e) { roster = []; }
    const df = (Array.isArray(roster) ? roster : []).filter(function (p) { return isO(p) && typeof p.n === "string" && typeof p.st === "string" && p.st !== "a"; });
    view.flags.draftHead = "Flagged on the roster: " + (df.length ? df.length + "." : "nobody.");
    view.flags.draft = df.map(function (p) { return { label: "Draft · " + p.n, value: txt(p.news) || "status " + p.st + (fin(p.cop) ? " " + p.cop + "%" : ""), tone: "out" }; });
    const d = isO(MC.delta) ? MC.delta : null;
    if (d && txt(d.since) && (Array.isArray(d.prices) || Array.isArray(d.flags))) {
      const pr = Array.isArray(d.prices) ? d.prices.filter(isO) : [], fl = Array.isArray(d.flags) ? d.flags.filter(isO) : [];
      if (pr.length || fl.length) {
        const mine = {};
        (Array.isArray(ctx.squadIds) ? ctx.squadIds : []).concat((Array.isArray(roster) ? roster : []).map(function (p) { return isO(p) ? p.id : null; }), Array.isArray(L.squadIds) ? L.squadIds : [],
          isO(PRE.claims) && Array.isArray(PRE.claims.sheet) ? PRE.claims.sheet.map(function (q) { return isO(q) ? q.add : null; }) : [],
          isO(PRE.claims) && Array.isArray(PRE.claims.now) ? PRE.claims.now.map(function (q) { return isO(q) ? q.add : null; }) : [],
          isO(PRE.claims) && isO(PRE.claims.next) && Array.isArray(PRE.claims.next.claims) ? PRE.claims.next.claims.map(function (q) { return isO(q) ? q.add : null; }) : [],
          isO(PRE.claims) && Array.isArray(PRE.claims.heldBack) ? PRE.claims.heldBack.map(function (q) { return isO(q) ? q.add : null; }) : []).forEach(function (id) { if (fin(id)) mine[id] = true; });
        // the audit of 30 Nov (N3): prices are Classic only, so a price move counts only for the Classic squad and plan, and says so;
        // a flag counts for either game
        const cMine = {};
        (Array.isArray(ctx.squadIds) ? ctx.squadIds : []).concat(Array.isArray(L.squadIds) ? L.squadIds : []).forEach(function (id) { if (fin(id)) cMine[id] = true; });
        const hit = pr.filter(function (x) { return cMine[x.id]; }).map(function (x) { return "Classic price, " + pName(x.id) + " " + cash(x.from) + " to " + cash(x.to); })
          .concat(fl.filter(function (x) { return mine[x.id]; }).map(function (x) { return pName(x.id) + ": " + (txt(x.news) || "flag cleared"); }));
        view.flags.delta = "Since the last build (" + sastDate(d.since) + " SAST): " + pr.length + plural(pr.length, " price change", " price changes") + " and " +
          fl.length + plural(fl.length, " flag change", " flag changes") + " across the game. " +
          (hit.length ? "Touching your squads, the plan or the claims: " + hit.join("; ") + "." : "None touches your squads, the plan or the claims.");
      } else {
        /* 2 Oct 2026: nothing moved is worth a line too, so a reader knows the comparison was made and when (E-151). */
        view.flags.delta = "Since the last build (" + sastDate(d.since) + " SAST): no price or flag has changed across the game.";
      }
    }

    // (4) what this build knows, dated: the feeds, the desk research, the re-draft, and the build notes
    const intel = isO(MC.intel) ? MC.intel : {};
    view.notes.lede = (sastDate(MC.asOf) ? "Feeds pulled " + sastDate(MC.asOf) + " SAST. " : "") + (sastDate(intel.asOf) ? "Desk research dated " + sastDate(intel.asOf) + " SAST. " : "") +
      "The two games are scored and planned separately everywhere in this app.";
    const rd = isO(D.league) && isO(D.league.redraft) ? D.league.redraft : null;
    if (rd && fin(rd.fromGw) && sastDate(rd.at)) view.notes.redraft = "Your Draft league re-drafts " + sastDate(rd.at) + " SAST, effective GW" + rd.fromGw + ", so this roster plays through GW" + (rd.fromGw - 1) + ".";
    view.notes.build = (Array.isArray(PRE.changes) ? PRE.changes : []).map(txt).filter(Boolean).slice(0, 40);
    view.notes.buildHead = view.notes.build.length ? "This build" + (sastDate(PRE.at) ? ", " + sastDate(PRE.at) + " SAST" : "") + ":" : "";
    /* 16 Oct 2026: Command shows the desk notes written for the gameweek being planned, the ones dated after the last
       deadline; the earlier ones are a played week's news and stay in pipeline/intel.js, the dated record (the notes are append-only,
       so listing them all here grew this tab with every refresh and kept GW6's news on the GW7 screen). */
    const desk = (Array.isArray(intel.notes) ? intel.notes : []).map(txt).filter(Boolean);
    const noteSince = noteWindowStart(MC);
    const fresh = desk.filter(function (n) { const at = noteDateMs(n, noteSince === null ? NaN : noteSince); return at === null || noteSince === null || at >= noteSince; });
    view.notes.desk = fresh.slice(0, 40);
    view.notes.deskOlder = desk.length - fresh.length;
    const kept = view.notes.deskOlder ? view.notes.deskOlder + " earlier " + (view.notes.deskOlder === 1 ? "note, written for a played gameweek, stays" : "notes, written for played gameweeks, stay") + " in the dated desk-research record (pipeline/intel.js)" : "";
    view.notes.deskHead = view.notes.desk.length ? "Desk research for GW" + MC.gw.next + ", each note from the source it names" + (kept ? " (" + kept + "):" : ":")
      : (kept ? "No desk note is dated after the GW" + MC.gw.lastDone + " deadline yet; " + kept + "." : "");
  } catch (e) { return empty(); }
  return view;
}

function TabCommand(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, mc = props.mc;
  const hist = (ctx.live.history && ctx.live.history.current) || [];
  const last = hist.length ? hist[hist.length - 1] : null;
  const ev = (ctx.events || []).filter(function (e) { return Number(e.id) === ctx.currentEvent; })[0];
  const bench = hist.reduce(function (s, r) { return s + (Number(r.points_on_bench) || 0); }, 0);
  const sec = function (id) { return openOf(ui, "command", id); };
  const muv = sec("cmd-matches") ? matchupsView(mc) : null;
  /* v110 D1: the ported engine and its blocks arrive as props.mc = { MC, PLAN, PRE, E }, made once in App. The four new
     sections read them; the three the tab had stay as they were, each now tagged with its game (E-118). cmd-stand stays
     PRIMARY: in full mode the landing card above already carries the week's instruction, so the checklist would repeat it
     on first paint, and the season panel is the one view of this tab that nothing above it shows. */
  const isMcObj = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!isMcObj(mc) || !isMcObj(mc.MC) || !isMcObj(mc.PLAN) || !isMcObj(mc.E)) {
    throw new TypeError("TabCommand: props.mc must be the { MC, PLAN, PRE, E } object App builds");
  }
  const lv = landingPlanView(mc, ctx, { locked: !!(ui && ui.reveals && ui.reveals["wc-lock"]), overrides: overrideCount(ctx) });
  const cv = commandView(mc, ctx, lv);
  const tick = function (key) { if (on && typeof on.done === "function") on.done(key); };
  const kvs = function (rows) { return rows.map(function (r, i) { return <KV key={i + r.label} k={r.label} v={r.value} tone={r.tone} />; }); };
  return (
    <div>
      <Section id="cmd-matches" title="This gameweek's matches, each game" open={sec("cmd-matches")} onToggle={on.sec}>
        {muv ? <MatchesWeek view={muv} rev={ui.reveals} onRev={on.rev} /> : null}
      </Section>
      <Section id="cmd-last" title="Last gameweek, each game" open={sec("cmd-last")} onToggle={on.sec}>
        <div data-testid="cmd-last-classic">
          <div className="dim"><span className="tag tag-s">Classic</span> {cv.last.classicHead}</div>
          {kvs(cv.last.classic)}
        </div>
        <div data-testid="cmd-last-draft">
          <div className="dim"><span className="tag">Draft</span> {cv.last.draftHead}</div>
          {kvs(cv.last.draft)}
        </div>
      </Section>

      <Section id="cmd-next" title={cv.next.gw ? "Before GW" + cv.next.gw : "Before the next deadline"} open={sec("cmd-next")} onToggle={on.sec}>
        <div className="dim">{cv.next.lede}</div>
        <div data-testid="cmd-todo">
          {cv.next.items.map(function (x) {
            return (
              <button key={x.id} className={"todo" + (x.on ? " on" : "")} data-todo={x.id} aria-pressed={x.on ? "true" : "false"}
                onClick={function () { tick(x.key); }}>
                <span className="todo-box" aria-hidden="true">{x.on ? <Check /> : null}</span>
                <span className="todo-t">{x.game ? <span className={x.game === "Classic" ? "tag tag-s" : "tag"}>{x.game}</span> : null}{x.game ? " " : null}{x.text}</span>
                <span className="todo-d">{x.due}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section id="cmd-flags" title="Flags on both fifteens" open={sec("cmd-flags")} onToggle={on.sec}>
        <div data-testid="cmd-flags-classic">
          <div className="dim"><span className="tag tag-s">Classic</span> {cv.flags.classicHead}</div>
          {kvs(cv.flags.classic)}
        </div>
        <div data-testid="cmd-flags-draft">
          <div className="dim"><span className="tag">Draft</span> {cv.flags.draftHead}</div>
          {kvs(cv.flags.draft)}
        </div>
        {cv.flags.delta ? <div className="note" data-testid="cmd-delta">{cv.flags.delta}</div> : null}
        <div className="dim"><Tier k="T0" /> status and news from the feeds</div>
      </Section>

      <Section id="cmd-notes" title="What this build knows" open={sec("cmd-notes")} onToggle={on.sec}>
        <div className="dim">{cv.notes.lede}</div>
        <div data-testid="cmd-notes-list">
          {cv.notes.redraft ? <div className="cmdn">{cv.notes.redraft}</div> : null}
          {cv.notes.build.length ? <div className="dim">{cv.notes.buildHead}</div> : null}
          {cv.notes.build.length ? <ul className="cmdl">{cv.notes.build.map(function (x, i) { return <li key={"b" + i}>{x}</li>; })}</ul> : null}
          {cv.notes.deskHead ? <div className="dim" data-testid="cmd-notes-desk-head">{cv.notes.deskHead}</div> : null}
          {cv.notes.desk.length ? <ul className="cmdl">{cv.notes.desk.map(function (x, i) { return <li key={"d" + i}>{x}</li>; })}</ul> : null}
        </div>
      </Section>

      <Section id="cmd-stand" title="Where the season stands" open={sec("cmd-stand")} onToggle={on.sec}>
        <div className="dim"><span className="tag tag-s">Classic</span> {"The season to GW" + ctx.currentEvent + ", from the entry's own history."}</div>
        <KV k="Overall rank" v={grp(ctx.live.entry ? ctx.live.entry.summary_overall_rank : 0)} />
        <KV k="Season points" v={ctx.live.entry ? ctx.live.entry.summary_overall_points : "—"} />
        {ev && ev.finished !== true ? (
          /* first sight (30 Nov 2026): the week in play is never reported as scored; the live entry's points, said as provisional */
          <KV k={"GW" + ctx.currentEvent + " so far"} v={(ctx.live.entry && Number(ctx.live.entry.current_event) === ctx.currentEvent && isFinite(Number(ctx.live.entry.summary_event_points)) ? Number(ctx.live.entry.summary_event_points) : "—") + ", not final"} />
        ) : (
          <KV k={"GW" + ctx.currentEvent + " points"} v={(last ? last.points : "—") + " against an average of " + (ev ? ev.average_entry_score : "—")} tone={last && ev && last.points >= ev.average_entry_score ? "go" : "out"} />
        )}
        <KV k="Points left on the bench" v={bench} tone={bench > 15 ? "out" : ""} />
        <KV k="Squad value" v={money(ctx.value)} />
        <div className="dim"><Tier k="T0" /> entry history</div>
      </Section>

      <Section id="cmd-checks" title="What the engine checked" open={sec("cmd-checks")} onToggle={on.sec}>
        <div className="dim"><span className="tag tag-s">Classic</span> The squad, the free transfers and the snapshot.</div>
        <KV k="Squad matches the API" v={ctx.block.block ? "no" : "yes"} tone={ctx.block.block ? "out" : "go"} />
        <KV k="Flags on the fifteen" v={flagList(ctx, ctx.squadIds).length} />
        <KV k="Free transfers" v={ctx.ft} />
        <KV k="Snapshot age" v={ageText((ctx.now - msOf(ctx.live.fetched_at)) / 3600000).replace("min", " min")} />
        <div className="dim">Every number on this screen is recomputed from the snapshot each time it draws. <Tier k="T0" /></div>
      </Section>

      <Section id="cmd-week" title="The week, in order" open={sec("cmd-week")} onToggle={on.sec}>
        <KV k="Tue, Wed" v="Price watch, draft waivers" />
        <KV k="Thu" v="Press conferences, flag check" />
        <KV k="Fri" v="Execute, captain last" />
        <KV k="Sat, Sun" v="Watch. No panic moves" />
        <div className="dim">Transfers are worth more than chips: the evidence ranks transfers, then captaincy, then chip timing.</div>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ tab: plan */

function MoveList(props) {
  const ctx = props.ctx, tp = props.tp;
  if (!tp.order.length) return <div className="dim">Nothing to execute.</div>;
  return (
    <div>
      {tp.order.map(function (o) {
        const tone = o.action === "sell" ? "out" : (o.action === "buy" ? "go" : "");
        return (
          <Row key={o.step + o.action + o.id} cols="22px minmax(0,1fr) auto">
            <span className="dim">{o.step}</span>
            <span className="nm"><span className={tone || undefined}>{o.action === "sell" ? "Sell" : o.action === "buy" ? "Buy" : o.action === "captain" ? "Captain" : "Vice"}</span> {o.name}</span>
            <span className="rt dim">{o.price === undefined ? "" : money(o.price)}</span>
          </Row>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ v110 §5 D2 · the solved Classic plan

   The plan tab's first panel reads the plan pipeline/plan.cjs wrote (PLAN: plan, noWildcard, timing, freeHit, replay)
   and the ported engine (props.mc.E), and ports the kit's planHtml and priceWatchHtml (the kit's ui.js 154–182) into
   rows and notes. Laws it holds (fpl/CLAUDE.md Part N, v110 §1 and §6):
   · free transfers, hits and bank are read from PLAN.replay, never from the solver's own week fields — the solver's
     free-transfer variables are upper bounds only (C3, E-102); a wildcard week keeps the count (Fantasy Football
     Scout, 20 Jul 2026, N1);
   · everything here is Classic, and nothing is added to, netted against or compared with a Draft figure (§1.1);
   · every figure is read from PLAN, the baked block or the engine when the panel draws, never typed (§1.7).
   Both helpers are total: junk in any slot returns an empty answer, never a throw. */

/* The kit's pairUp: sales and buys matched position by position, each side dearest first, so the list reads as
   like-for-like swaps. Returns [{ out, inn }] with names; a buy the pairing cannot match is shown as "?". */
function planPairUp(P, outs, ins) {
  const res = [];
  try {
    if (!P || typeof P !== "object" || !Array.isArray(outs) || !Array.isArray(ins)) return res;
    const side = function (ids) {
      return ids.map(function (i) { return P[i] && typeof P[i] === "object" ? Object.assign({ id: i }, P[i]) : null; })
        .filter(function (p) { return !!p && typeof p === "object" && [1, 2, 3, 4].indexOf(p.p) >= 0 && typeof p.n === "string"; })
        .sort(function (a, b) { return a.p - b.p || (Number(b.pr) || 0) - (Number(a.pr) || 0); });
    };
    const o = side(outs), n = side(ins);
    [1, 2, 3, 4].forEach(function (k) {
      const a = o.filter(function (x) { return x.p === k; }), b = n.filter(function (x) { return x.p === k; });
      a.forEach(function (x, j) { res.push({ out: x.n, inn: b[j] ? b[j].n : "?", outId: x.id, inId: b[j] ? b[j].id : null }); });
    });
  } catch (e) { return []; }
  return res;
}

/* What the plan-solved section shows. state is "plan", or one of three reasons it shows a note instead: "hidden" (a
   planning setting the plan was not solved on is active: the wildcard lock, or a match price typed on the Odds tab),
   "stale" (the plan's first deadline has passed) and "unsolved" (no solved plan in this build's data).
   now is the clock in ms (ctx.now); setting is { locked, overrides }. */
function solvedPlanView(mc, now, setting) {
  const QUICK = " The quick searches below still work.";
  const view = { state: "unsolved", note: "The points plan is not solved for this data, so this panel stays empty until the next rebuild." + QUICK,
    gw: 0, lastGw: 0, strip: [], timing: null, eleven: [], benchLine: [], reserve: null, shape: "", weekEp: "", wildcard: false,
    pairs: [], bankText: "", budgetLine: false, keptText: "", price: null, weekRows: [], foot: "", horizons: null, choice: null, pitch: null, runway: [] };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f0 = function (x) { const v = Number(x); return isFinite(v) ? String(Math.round(v)) : "—"; };
    const f1 = function (x) { const v = Number(x); return isFinite(v) ? (Math.round(v * 10) / 10).toFixed(1) : "—"; };
    const sgn = function (x) { const v = Number(x); return isFinite(v) ? (v >= 0 ? "+" : "−") + f1(Math.abs(v)) : "—"; };
    const cash = function (x) { const v = Number(x); return isFinite(v) ? "£" + v.toFixed(1) + "m" : "—"; };
    const plural = function (n, one, many) { return n === 1 ? one : many; };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.PLAN) || !isO(mc.E)) return view;
    const MC = mc.MC, PLAN = mc.PLAN, E = mc.E, P = isO(E.P) ? E.P : {};
    const pl = PLAN.plan;
    const rw = isO(PLAN.replay) && Array.isArray(PLAN.replay.weeks) ? PLAN.replay.weeks.filter(isO) : [];
    if (!isO(pl) || pl.ok !== true || !Array.isArray(pl.weeks) || !pl.weeks.length || !isO(pl.weeks[0]) || !fin(pl.total) || !rw.length) return view;

    const s = isO(setting) ? setting : {};
    const why = [];
    const w0c = pl.weeks[0].chip;   // E-180: the lock is a wildcard setting, so it hides only a plan that opens with a whole-squad chip
    if (s.locked === true && (w0c === "wildcard" || w0c === "freehit")) why.push("the premiums are locked in under Three fifteens, priced");
    if (fin(s.overrides) && s.overrides > 0) why.push(s.overrides + plural(s.overrides, " match price is", " match prices are") + " overridden on the Odds tab");
    if (why.length) {
      view.state = "hidden";
      view.note = "The solved plan was worked out on the built-in settings, and " + why.join(" and ") + ", so it is hidden until " +
        (why.length > 1 ? "both are" : "that is") + " undone or the plan is rebuilt." + QUICK;
      return view;
    }

    const w = pl.weeks[0], gw = Number(w.gw), lastW = pl.weeks[pl.weeks.length - 1], lastGw = isO(lastW) ? Number(lastW.gw) : gw;
    if (!fin(gw)) return view;
    const cEnd = isO(E.CFG) && fin(E.CFG.classicEnd) ? E.CFG.classicEnd : lastGw;
    const rOf = function (g) { return rw.filter(function (r) { return Number(r.gw) === Number(g); })[0] || null; };
    const r0 = rOf(gw);
    const ev = isO(MC.gw) && Array.isArray(MC.gw.events) ? MC.gw.events.filter(function (e) { return isO(e) && Number(e.id) === gw; })[0] : null;
    const dl = ev ? Date.parse(ev.dl) : NaN, t = Number(now);
    if (isFinite(dl) && isFinite(t) && t >= dl) {
      view.state = "stale";
      view.note = "The solved plan starts at GW" + gw + ", whose deadline has passed, so it is hidden until the next rebuild.";
      return view;
    }

    const name = function (id) { const p = P[id]; return isO(p) && typeof p.n === "string" ? p.n : "id " + f0(id); };
    const epOf = function (id) { const p = P[id]; if (!isO(p) || typeof E.ep !== "function") return NaN; try { return Number(E.ep(p, gw)); } catch (e) { return NaN; } };
    const ids = function (v) { return Array.isArray(v) ? v.filter(function (x) { return fin(x); }) : []; };
    const ins = ids(w.in), outs = ids(w.out), wc = w.chip === "wildcard";
    const CHIP = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
    const SHORT = { wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" };
    view.state = "plan"; view.gw = gw; view.lastGw = lastGw; view.wildcard = wc;

    // (1) the stat strip
    const T = isO(PLAN.timing) ? PLAN.timing : null;
    const ok = function (r) { return isO(r) && r.ok === true && fin(r.total); };
    const nw = (T && ok(T.never) ? T.never : null) || (ok(PLAN.noWildcard) ? PLAN.noWildcard : null);
    const fh = (Array.isArray(PLAN.freeHit) ? PLAN.freeHit : []).filter(function (f) { return isO(f) && f.free === true && fin(f.gain) && fin(f.gw); })
      .sort(function (a, b) { return b.gain - a.gain; })[0] || null;
    const choice = typeof pl.managerChoice === "string" && T && ok(T.now) ? T.now : null;   // E-179/E-181: the plan of record is the manager's, the solver's own is beside it
    const PIN = pinnedFifteen(mc);   // E-315: the wildcard fifteen was picked for the weeks after this one too
    const wcOf = function (r) { const x = r && Array.isArray(r.weeks) ? r.weeks.filter(function (y) { return isO(y) && y.chip === "wildcard"; })[0] : null; return x && fin(x.gw) ? x.gw : null; };
    const hits0 = r0 && fin(r0.hits) ? r0.hits : 0;
    // E-209: the plan of record plays the free hit in its best week of the month (pipeline/free_hit.py); the lens above is then empty
    const FHT = fin(pl.freeHitGw) && T && isO(T.freehit) && isO(T.freehit.best) && fin(T.freehit.best.total) && isO(T.freehit.base) && fin(T.freehit.base.total) && isO(T.freehit.month) ? T.freehit : null;
    view.strip = [
      { k: "Expected points", v: f0(pl.total), sub: "to GW" + lastGw },
      choice
        // page review finding 8: the solver's path that holds the Free Hit while the plan plays it says so on the tile
        ? { k: "Solver's best", v: f0(choice.total), sub: (PIN ? "for GW" + PIN.from + " alone" : "wildcard GW" + (wcOf(choice) || "—")) + (pathChipsOf(pl.weeks).some(function (c) { return c.chip === "freehit"; }) && !pathChipsOf(choice.weeks).some(function (c) { return c.chip === "freehit"; }) ? ", Free Hit held" : "") + "; yours " + sgn(pl.total - choice.total) }
        : wc && T && ok(T.later)
        ? { k: "Wildcard later", v: f0(T.later.total), sub: sgn(pl.total - T.later.total) + " for playing it now" }
        : { k: "Without the wildcard", v: nw ? f0(nw.total) : "—", sub: nw ? "the plan is " + sgn(pl.total - nw.total) : "not solved" },
      { k: "GW" + gw, v: wc ? "Wildcard" : ins.length ? ins.length + " in" + (hits0 ? " (−" + hits0 + ")" : "") : "Roll", sub: "captain " + name(w.cap) + (w.chip && !wc && CHIP[w.chip] ? ", " + CHIP[w.chip] : "") },
      FHT ? { k: "Free Hit", v: "GW" + pl.freeHitGw, sub: "best " + FHT.month.name + " week, " + sgn(FHT.best.total - FHT.base.total) + " on holding it" }
        : { k: "Free Hit", v: fh ? "GW" + fh.gw : "—", sub: fh ? sgn(fh.gain) + " that week" : "no week with it free" }
    ];

    // (6b) E-221 (the manager, 30 Nov: "hyperfocus on the best 11 and bench order for each discreet gameweek"): every planned
    // week names its own eleven by line, each line sorted on that week's expected points, the armband, and the bench in the
    // order it is stored (outfield by expected points, the keeper apart), from PLAN.plan.weeks[i] as solved.
    // A week the manager fixed himself (plan.fixedWeek, his rule of 5 Nov) prints as he set it and says so. In the Bench
    // Boost week all fifteen score, so the solver's split between eleven and bench is arbitrary; the line prints the best
    // legal eleven of that fifteen instead (E.bestXI on that week's points), the one to set in case the chip is not played.
    const FX = isO(pl.fixedWeek) && fin(pl.fixedWeek.gw) ? pl.fixedWeek : null;
    const weekXiLine = function (x) {
      const g = Number(x.gw), L = weekLineup(x, E, FX), fixed = L.fixed;
      const xi = ids(L.xi), bn = ids(L.bench), k2 = ids(L.gk2), cap = L.cap, vice = L.vice;
      if (xi.length !== 11) return "";
      const epG = function (id) { const p = P[id]; if (!isO(p) || typeof E.ep !== "function") return 0; try { const v = Number(E.ep(p, g)); return isFinite(v) ? v : 0; } catch (e) { return 0; } };
      const lines = [1, 2, 3, 4].map(function (k) { return xi.filter(function (id) { return isO(P[id]) && P[id].p === k; }).sort(function (a, b) { return epG(b) - epG(a); }); });
      const arm = x.chip === "3xc" ? "Triple Captain " : "Captain ";
      return "GW" + g + (fixed ? " (your own team, fixed by your rule)" : "") + " eleven " + lines[1].length + "-" + lines[2].length + "-" + lines[3].length + ": " +
        lines.filter(function (l) { return l.length; }).map(function (l) { return l.map(name).join(", "); }).join("; ") + ". " +
        arm + name(cap) + (fin(vice) ? ", vice " + name(vice) : "") + ". Bench in order: " +
        bn.map(function (id, i) { return (i + 1) + " " + name(id); }).join(", ") + (k2.length ? "; keeper " + name(k2[0]) : "") +
        (x.chip === "bboost" ? " (Bench Boost: all fifteen score; this eleven is the one to set in case the chip is not played)" + (function () { const sf = bbSubsFig(mc, "plan", g); return sf ? ", worth about " + sf.sim + " with substitutions counted (" + sf.ep + " on expected points)" : ""; })() : x.chip === "freehit" ? " (the Free Hit fifteen, this week only)" : "") + "." +
        (!fixed && isO(x.c1) && fin(x.c1.from) && x.c1.from !== cap ? " The armband stays off " + name(x.c1.from) + " (house rule: attackers only, never a flagged player), " + Math.max(0, x.c1.give).toFixed(2) + " less on paper." : "");
    };

    // (1b) The gameweek, the month and the season (the manager's ask of 15 Oct 2026: "maximise the gameweek, the monthly
    // and the season points"). PLAN.horizons scores every plan solved on this input (the plan of record, the wildcard-timing
    // cases and pipeline/horizons.py's three lenses) by gameweek, by FPL month and to the chip stop, and names the best
    // found for each horizon (plan.cjs, step 4c). Every figure is one currency: Classic expected points with hits taken
    // off. The month's points already banked come from the feed. Absent, nothing is said.
    const H = isO(PLAN.horizons) ? PLAN.horizons : null;
    const hs = function (o) { return isO(o) && fin(o.gameweek) && fin(o.month) && fin(o.season); };
    if (H && hs(H.plan) && isO(H.month) && fin(H.month.start) && fin(H.month.stop) && Array.isArray(H.candidates) && isO(H.best)) {
      const C = H.candidates.filter(function (c) { return isO(c) && hs(c.score) && typeof c.key === "string"; });
      const byKey = function (k) { return C.filter(function (c) { return c.key === k; })[0] || null; };
      const bg = byKey(H.best.gameweek), bm = byKey(H.best.month), bs = byKey(H.best.season);
      const tol = fin(H.tol) ? H.tol : 0, banked = fin(H.month.banked) ? H.month.banked : 0;
      const mName = typeof H.month.name === "string" && H.month.name ? H.month.name : "This month";
      const mSpan = H.month.start === H.month.stop ? "GW" + H.month.start : "GW" + H.month.start + "–" + H.month.stop;
      const pS = H.plan.season, pM = banked + H.plan.month, pG = H.plan.gameweek;
      const sCost = function (c) { return c ? pS - c.score.season : NaN; };   // what a candidate takes off the total to the chip stop
      const cost = function (c) { return !c || c.key === "plan" || !(sCost(c) > 0.05) ? "none" : "−" + f1(sCost(c)) + " to GW" + lastGw; };
      const mGive = bs && bs.key !== "plan" ? pM - (banked + bs.score.month) : 0;
      /* page review (11 Dec, finding 0): where Wildcard 1 now with the Free Hit (the path the Wildcard-now table prints for the same
         weeks) beats a row's best by more than H.tol, the Best cell is that path and its cost is what it gives up on the other
         horizons against the plan (and it breaks his wildcard week, which the verdict says); ahead inside H.tol, its figure, "level" */
      const NFc = nowFhHorizons(PLAN);
      const nfCost = function (hk) {
        const g = [];
        if (hk !== "gameweek" && pG - NFc.gameweek > 0.05) g.push("−" + f1(pG - NFc.gameweek) + " in GW" + gw);
        if (hk !== "season" && pS - NFc.season > 0.05) g.push("−" + f1(pS - NFc.season) + " to GW" + lastGw);
        if (hk !== "month" && pM - (banked + NFc.month) > 0.05) g.push("−" + f1(pM - (banked + NFc.month)) + " in " + mName);
        return g.length ? g.join(", ") : "none";
      };
      const cell = function (c, candFig, hk, add, fmt, candCost) {
        if (!c) return { best: "—", cost: candCost };
        const x = hzBestCell(candFig, NFc && fin(NFc[hk]) ? add + NFc[hk] : null, tol);
        return x.who === "nowfh" ? { best: fmt(x.fig), cost: nfCost(hk) } : x.who === "level" ? { best: fmt(x.fig), cost: "level" } : { best: fmt(candFig), cost: candCost };
      };
      const cG = cell(bg, bg ? bg.score.gameweek : NaN, "gameweek", 0, f1, cost(bg)), cM = cell(bm, bm ? banked + bm.score.month : NaN, "month", banked, f0, cost(bm)),
        cS = cell(bs, bs ? bs.score.season : NaN, "season", 0, f0, mGive > 0.05 ? "−" + f1(mGive) + " in " + mName : "none");
      view.horizons = {
        rows: [
          { k: "GW" + gw, mine: f1(pG), best: cG.best, cost: cG.cost },
          { k: mName + " (" + mSpan + ")", mine: f0(pM) + (banked ? " (" + f0(banked) + " banked)" : ""), best: cM.best, cost: cM.cost },
          { k: "To GW" + lastGw, mine: f0(pS) + (fin(H.seasonBanked) ? " (+" + f0(H.seasonBanked) + " banked)" : ""), best: cS.best, cost: cS.cost }
        ],
        verdict: "", chase: "", lenses: [],
        bbNow: !!(T && ok(T.bbNow))   // the Bench Boost now path exists, so its certainty line may print under its lens row
      };
      // A free choice (inside the proof's tolerance) is said on first paint; a costly chase is already priced in the table's
      // last column, so its sentence waits behind the reveal and the tab stays under the 500-word gate.
      const bits = [], acts = [], dear = [];
      /* E-239 (C, findings 11 and 27): the candidates leave out Wildcard 1 now with the Free Hit (PLAN.timing.nowFh), the path the
         Wildcard-now table prints on this same tab. Where it beats the plan on a horizon by more than the tolerance, the plan is
         the best found only as the selected plan, and the sentence says so with the margin; within the tolerance it says level. */
      const NFv = nowFhHorizons(PLAN);
      const short = function (c, what, mine, best, hk) {
        if (!c) return;
        const top = c.key === "plan" || best - mine <= 0.05, d = NFv && fin(NFv[hk]) ? NFv[hk] - (hk === "month" ? pM - banked : mine) : null;
        if (top && d !== null && d > tol) bits.push("the best found for " + what + " with Wildcard 1 in GW" + NFv.planWc + " (selected plan). Wildcard 1 now is " + f1(d) + " ahead there");
        else if (top && d !== null && Math.abs(d) <= tol) bits.push("level with Wildcard 1 now for " + what + " (" + (d >= 0 ? "+" : "−") + f1(Math.abs(d)) + ")");
        else bits.push(top ? "the best found for " + what : f1(best - mine) + " short of the best " + what);
      };
      short(bg, "GW" + gw, pG, bg ? bg.score.gameweek : 0, "gameweek");
      short(bm, mName, pM, bm ? banked + bm.score.month : 0, "month");
      short(bs, "total to GW" + lastGw, pS, bs ? bs.score.season : 0, "season");
      [[bm, mName, bm ? banked + bm.score.month - pM : 0], [bg, "GW" + gw, bg ? bg.score.gameweek - pG : 0]].forEach(function (c) {
        const l = c[0], what = c[1], gain = c[2];
        if (!l || l.key === "plan" || gain <= 0.05) return;
        const c2 = sCost(l);
        // E-181: under the manager's choice a lens that plays the wildcard in another week is not free: it breaks his rule
        const lwc = (Array.isArray(l.chips) ? l.chips : []).filter(function (x) { return isO(x) && x.chip === "wildcard"; })[0];
        const myWc = pl.weeks.filter(function (x) { return isO(x) && x.chip === "wildcard"; })[0];
        // 4 Dec 2026: the Bench Boost now candidate (timing.bbNow) is named by its chip, not as "chasing" a horizon
        const bb = l.key === "bbnow", costTxt = c2 > 0.05 ? f1(c2) : "nothing";
        if (pl.managerChoice && lwc && myWc && lwc.gw !== myWc.gw) dear.push((bb ? "Bench Boost now" : "chasing " + what) + " would add " + f1(gain) + (bb ? " in " + what : " there") + ", but it plays the wildcard in GW" + lwc.gw + ", compared with GW" + myWc.gw + " in the plan");
        else if (bb && c2 <= tol && what === "GW" + gw && bbSubsFig(mc, "bbNow", gw, gain)) acts.push("Bench Boost now adds about " + bbSubsFig(mc, "bbNow", gw, gain).sim + " in " + what + " with substitutions counted (" + bbSubsFig(mc, "bbNow", gw, gain).ep + " on expected points) and costs " + costTxt + " to GW" + lastGw + ", inside the solver's tolerance of about " + f1(tol) + ": your call")
        else if (bb && c2 <= tol) acts.push("Bench Boost now adds " + f1(gain) + " in " + what + " and costs " + costTxt + " to GW" + lastGw + ", inside the solver's tolerance of about " + f1(tol) + " points: your call, with the moves below");
        else if (bb && what === "GW" + gw && bbSubsFig(mc, "bbNow", gw, gain)) dear.push("Bench Boost now would add about " + bbSubsFig(mc, "bbNow", gw, gain).sim + " in " + what + " with substitutions counted (" + bbSubsFig(mc, "bbNow", gw, gain).ep + " on expected points) and take " + f1(c2) + " off the total to GW" + lastGw)
        else if (bb) dear.push("Bench Boost now would add " + f1(gain) + " in " + what + " and take " + f1(c2) + " off the total to GW" + lastGw);
        else if (c2 <= tol) acts.push("chasing " + what + " (+" + f1(gain) + ") costs " + (c2 > 0.05 ? f1(c2) : "nothing") + " to GW" + lastGw + ", inside the proof's tolerance of about " + f1(tol) + " points, so it is a free choice: the moves are below");
        else dear.push("chasing " + what + " would add " + f1(gain) + " there and take " + f1(c2) + " off the total to GW" + lastGw);
      });
      view.horizons.verdict = bits.length ? "The plan is " + bits.join(", ") + "." + (acts.length ? " Then: " + acts.join("; ") + "." : "") : "";
      view.horizons.chase = dear.length ? "Why the plan keeps the balance: " + dear.join("; ") + "." : "";
      const seen = {};
      [[bg, "best GW" + gw], [bm, "best " + mName], [bs, "best total to GW" + lastGw]].forEach(function (c) {
        const l = c[0]; if (!l || l.key === "plan" || !isO(l.first)) return;
        if (seen[l.key]) { seen[l.key].k += ", " + c[1]; return; }
        const fi = l.first, prs = planPairUp(P, ids(fi.out), ids(fi.in));
        const chips = (Array.isArray(l.chips) ? l.chips : []).filter(function (x) { return isO(x) && fin(x.gw) && SHORT[x.chip]; }).map(function (x) { return SHORT[x.chip] + " GW" + x.gw; });
        const row = { key: l.key, k: l.label + " (" + c[1], text: "GW" + gw + ": " + (fi.chip === "wildcard" ? "Wildcard, " + ids(fi.in).length + " changes" : prs.length ? prs.map(function (pr) { return pr.out + " to " + pr.inn; }).join(", ") : "no transfers") +
          (fin(fi.hits) && fi.hits > 0 ? " (" + fi.hits + plural(fi.hits, " hit", " hits") + ")" : "") + "; captain " + name(fi.cap) + (fi.chip && fi.chip !== "wildcard" && CHIP[fi.chip] ? ", " + CHIP[fi.chip] : "") +
          ". Chips: " + (chips.length ? chips.join(", ") : "none") + ". " + f1(l.score.gameweek) + " in GW" + gw + ", " + f0(banked + l.score.month) + " in " + mName + ", " + f0(l.score.season) + " to GW" + lastGw + "." +
          (Array.isArray(fi.xi) && fi.xi.length === 11 ? " " + weekXiLine(fi) : "") };
        seen[l.key] = row; view.horizons.lenses.push(row);
      });
      view.horizons.lenses.forEach(function (r) { r.k += ")"; });
      /* E-315: the window holds GW19 alone, so "the month" and "to GW19" were that one week printed twice more, and chasing them "costs nothing" was
         said of a squad that gives up January. The month's row is what the two fifteens are worth over the weeks this one was picked for. */
      if (PIN) {
        const ahead = PIN.jan - PIN.rival, sp1 = function (g) { return "GW" + PIN.from + "–" + g; };
        view.horizons.rows = [
          { k: "GW" + gw, mine: f1(PIN.mine), best: f1(PIN.best), cost: ahead > 0.05 ? "−" + f1(ahead) + " over " + sp1(PIN.to) : "none" },
          { k: sp1(PIN.to) + ", no transfer", mine: f0(PIN.jan), best: f0(Math.max(PIN.jan, PIN.rival)), cost: ahead > -0.05 ? "none" : "−" + f1(PIN.best - PIN.mine) + " in GW" + gw }
        ];
        view.horizons.verdict = "This fifteen was picked for GW" + PIN.from + " to GW" + PIN.to + ". In GW" + gw + " it is " + f1(Math.abs(PIN.best - PIN.mine)) + (PIN.best >= PIN.mine ? " short of" : " ahead of") + " the best squad for that week alone; over GW" + PIN.from + " to GW" + PIN.to +
          " it is " + f1(Math.abs(ahead)) + (ahead >= 0 ? " ahead of" : " behind") + " that squad.";
        view.horizons.chase = "";
        view.horizons.lenses.forEach(function (r) { if (r.key === "now") { r.k = "The best squad for GW" + gw + " alone"; r.text = r.text.replace(/ Chips: .*? to GW\d+\. /, " " + f1(PIN.best) + " in GW" + gw + " and " + f0(PIN.rival) + " over GW" + PIN.from + " to GW" + PIN.to + " if held. "); } });
      }
      // E-221: the full season, to GW38, from the season block (season.py) when it was solved for this plan; best is the
      // highest season total among its paths, its cost what that path gives up against the plan to the chip stop
      const SV = seasonView(mc), sp = SV.ok ? SV.rows.filter(function (r) { return r.k === "plan"; })[0] : null;
      if (sp) {
        const sb = SV.rows.slice().sort(function (a, b) { return b.season - a.season; })[0], sGive = sp.window - sb.window;
        view.horizons.rows.push({ k: "Season, to GW" + SV.to, mine: f0(sp.season), best: f0(sb.season), cost: sb.k === "plan" || !(sGive > 0.05) ? "none" : "−" + f1(sGive) + " to GW" + lastGw });
        view.horizons.lenses.push({ k: "Best full season, to GW" + SV.to, text: sb.k === "plan" ? "your plan, " + f0(sp.season) + "." :
          sb.label + ": " + f0(sb.season) + " against your " + f0(sp.season) + " (" + sgn(sb.season - sp.season) + "), " + f0(sb.window) + " to GW" + lastGw + " and " + f0(sb.rest) + " after. " +
          (Math.abs(sb.season - sp.season) > sb.tol + sp.tol ? "Outside the solves' proofs." : PIN ? "Level inside the solves' proofs." : "Inside the solves' proofs, so a free choice on points.") });
      }
    }

    // (2) the timing verdict. A solve's gap bounds its own objective, so the most a restricted case could still reach
    // is obj × (1 + gap): the kept plan's objective above that bound is a proof, not an eyeball. The proof is in
    // objective space; the display is in points, and "settled" needs the points gap to beat the solver's tolerance.
    if (wc && T && ok(T.now) && ok(T.later) && ok(T.never)) {
      const gap = function (r) { return fin(r.gap) ? r.gap : 0; };
      const tol = Math.ceil(Math.max(gap(T.now), gap(T.later), gap(T.never)) * pl.total * 10 - 1e-9) / 10;   // rounded up to a tenth (E-231): "about 0" read as no tolerance at all
      const bound = function (r) { return fin(r.obj) ? r.obj * (1 + gap(r)) : 0; };
      const proved = function (r) { return fin(T.now.obj) && T.now.obj > bound(r); };
      const lw = Array.isArray(T.later.weeks) ? T.later.weeks.filter(function (x) { return isO(x) && x.chip === "wildcard"; })[0] : null;
      const lgw = lw && fin(lw.gw) ? "GW" + lw.gw : "a later week";
      /* E-310 (31 Dec 2026): in the last week the chip can be played there is no later week, and the "later" solve is then the
         plan that never plays it. The page offered "Play it later, best week a later week" on the GW19 block. */
      const noLater = gw >= cEnd, other = noLater ? T.never : T.later;
      const edge = T.now.total - other.total, clear = edge > tol;
      const tips = [];
      if (!clear) {
        const days = isFinite(dl) && isFinite(t) ? Math.max(0, Math.round((dl - t) / 864e5)) : null;
        if (days !== null) tips.push(days > 6 ? "with " + days + " days to the deadline you can build late, once the injury news is in" : "building at the deadline means the injury news is in");
        if (r0 && fin(r0.ftBefore) && r0.ftBefore > 0 && r0.ftAfter === r0.ftBefore) {
          tips.push("your " + r0.ftBefore + plural(r0.ftBefore, " free transfer survives", " free transfers survive") + " the chip and give" + plural(r0.ftBefore, "s", "") + " a second reshuffle in GW" + (gw + 1));
        }
        const tcw = pl.weeks.filter(function (x) { return isO(x) && x.chip === "3xc" && fin(x.gw); })[0];
        if (tcw) {
          const cp = P[tcw.cap];
          let fx = [];
          try { fx = isO(cp) && typeof E.fx === "function" ? E.fx(cp.t, tcw.gw) : []; } catch (e) { fx = []; }
          const where = (Array.isArray(fx) ? fx : []).filter(function (f) { return isO(f) && typeof f.o === "string"; })
            .map(function (f) { return (f.ha === "H" ? "at home to " : "away to ") + f.o; }).join(" and ");
          tips.push("the plan's Triple Captain week, " + name(tcw.cap) + (where ? " " + where : "") + " in GW" + tcw.gw + ", needs the new squad in place");
        }
        if (ins.length >= 6 && r0 && fin(r0.ftBefore)) tips.push(ins.length + " of your fifteen are being replaced anyway, which " + r0.ftBefore + plural(r0.ftBefore, " free transfer", " free transfers") + " cannot do");
      }
      /* The wildcard played as late as the rules allow, the last week before set one expires: the proven no-wildcard plan
         to the week before, then the wildcard, with the fifteen rebuilt for that last week (pipeline/latest_wildcard.py).
         It is a plan built from a proven one and replayed against the rules, so its points are exact, and it is a floor
         for the case, not a proved best: planning the earlier weeks around the final reshuffle might add a little. So the
         plan above minus this one, plus the proof tolerance, is the most waiting can cost. Absent from a build that did not
         build it, and then nothing is said. */
      let latest = "", latestMore = "";
      if (ok(T.latest) && T.latest.constructed === true) {
        const LT = T.latest, rs = isO(LT.reshuffle) ? LT.reshuffle : null;
        const lwk = Array.isArray(LT.weeks) ? LT.weeks.filter(function (x) { return isO(x) && x.chip === "wildcard"; })[0] : null;
        const behind = T.now.total - LT.total;
        /* First paint carries one short sentence (Part G: the Plan tab stays under 500 words); the reasoning sits behind a reveal. */
        latest = "Played as late as the rules allow, GW" + (lwk && fin(lwk.gw) ? lwk.gw : cEnd) + ": " + f0(LT.total) +
          (behind > 0 ? ", at most " + f1(behind + tol) + " behind once the tolerance is added." : ", not below the plan above.");
        // in the GW19 run itself the wildcard week is the window's first, so there is no week before it (27 Nov 2026, E-206)
        const ltFirst = !!lwk && Array.isArray(LT.weeks) && isO(LT.weeks[0]) && LT.weeks[0].gw === lwk.gw;
        latestMore = "The last deadline before set one expires. " + (ltFirst ? "Rebuild the fifteen this week, from the squad as it stands" : "Keep the no-wildcard plan to the week before, then rebuild the fifteen for that week") +
          (rs && fin(rs.changes) ? " (" + rs.changes + (rs.changes === 1 ? " change" : " changes") + ")" : "") + ". That plan is worth " + f0(LT.total) + ", " +
          (behind > 0 ? f1(behind) + " below the plan above, so waiting to the end costs at most " + f1(behind + tol) + " points once the proof tolerance of about " + tol + " is added" : "not below the plan above") +
          ". It is a plan you could play, checked against the rules, and a floor: planning around the late wildcard might add a little. Points are counted only to GW" + cEnd +
          ", so a wildcard played then is credited with one week and none of the weeks after it: read the cost as what waiting gives up, not as the whole comparison.";
      }
      if (PIN) { latest = ""; latestMore = ""; }   // E-315: that plan is the one above, so there is nothing to wait for and nothing it is behind
      view.timing = {
        clear: clear,
        latest: latest,
        latestMore: latestMore,
        head: "Classic wildcard timing, each case solved on its own to about the same tolerance.",
        cases: "Play it in GW" + gw + ": " + f0(T.now.total) + (noLater ? ". GW" + gw + " is the last week it can be played" : ". Play it later, best week " + lgw + ": " + f0(T.later.total)) + ". Keep it unplayed to GW" + cEnd + ": " + f0(T.never.total) + ".",
        never: proved(T.never)
          ? "Holding the chip to GW" + cEnd + " is proved worse: the best plan that never plays it was solved to the end and cannot reach the plan above."
          : "Holding the chip is " + f1(T.now.total - T.never.total) + " behind, which is still inside the proof tolerance.",
        verdict: noLater
          ? (clear ? "Playing it beats losing it by " + f1(edge) + ", more than the tolerance of about " + tol + " points, so the week is settled."
            : "Playing it against losing it is " + sgn(edge) + ", inside the tolerance of about " + tol + " points, so treat the two as level on expected points." + (tips.length ? " What tips it to now: " + tips.join("; ") + "." : ""))
          : clear
          ? "GW" + gw + " beats every later week by " + f1(edge) + ", more than the tolerance of about " + tol + " points, so the week is settled."
          : (proved(T.later) ? "GW" + gw + " is ahead of every later week in the proof as well, but only just: " + sgn(edge) + " against " + lgw + ", inside the tolerance of about " + tol + " points" : "GW" + gw + " against " + lgw + " is " + sgn(edge) + ", inside the tolerance of about " + tol + " points") +
            ", so treat the two weeks as level on expected points." + (tips.length ? " What tips it to now: " + tips.join("; ") + "." : "")
      };
    }

    // (2b) The manager's chip rules and what they cost (E-179, E-181). The plan of record opens with a transfer week and
    // plays the wildcard in GW19; the solver's own best under the GW13 rule, and the plan that never plays it, are
    // priced beside it in one currency (Classic expected points to the chip stop), with the proof's tolerance.
    if (choice && T && ok(T.never)) {
      const gp = function (r) { return fin(r.gap) ? r.gap : 0; };
      const tol = Math.ceil(Math.max(gp(choice), gp(T.never)) * pl.total * 10 - 1e-9) / 10;   // rounded up to a tenth (E-231)
      const cost = choice.total - (FHT ? FHT.base.total : pl.total);   // E-209: like for like, both plans holding the free hit
      const lwk = wcOf(pl);
      view.choice = {
        head: "The plan considers chips from GW" + MANAGER_CHIPS.chipsFrom + " and schedules Wildcard 1 for GW" + (lwk || cEnd) + "." + (isO(pl.fixedWeek) ? (pl.fixedWeek.weeks > 1 ? " GW" + pl.fixedWeek.gw + "–GW" + pl.fixedWeek.lastGw + " are your own weeks (" + (pl.fixedWeek.in && pl.fixedWeek.in.length ? "your moves, then " : "") + "no transfer); GW" + (pl.fixedWeek.lastGw + 1) + " onward is solved from the squad they leave." : " GW" + pl.fixedWeek.gw + " is your own survival-first week; the weeks after it are solved from the squad it leaves.") : ""),
        /* Part G (4 Dec 2026): first paint carries the head and the verdict alone; the totals, the caveat and the chip
           sentences sit behind the closed pl-choice reveal (more), every one of them still printed there. */
        verdict: cost > tol ? "Waiting for GW" + (lwk || cEnd) + " costs about " + f1(cost) + " points to GW" + cEnd + (FHT ? " (both plans holding the free hit)" : "") + ", more than the tolerance of about " + tol + "."
          : "The two are level within the tolerance of about " + tol + " points, so your week costs nothing measurable.",
        more: "Your plan, wildcard GW" + (lwk || cEnd) + ": " + f0(pl.total) + ". The solver's best under the GW13 rule, wildcard GW" + (wcOf(choice) || "—") + ": " + f0(choice.total) +
          (FHT ? " (it holds the free hit)" : "") + ". No wildcard to GW" + cEnd + ": " + f0(T.never.total) + "." +
          " Points count only to GW" + cEnd + ", so a GW" + (lwk || cEnd) + " wildcard earns one week." +
          (FHT ? " Free Hit GW" + pl.freeHitGw + " (your rule of 30 Nov: the best " + FHT.month.name + " week, " + f0(FHT.best.total) + " against " + f0(FHT.base.total) + " holding it, and a held one is lost at GW" + cEnd + ")." +
            (FHT.pinned === true && fin(FHT.pairsDistinct) && FHT.pairsDistinct > 0 ? " It and the Bench Boost were searched over " + FHT.pairsDistinct + " pairs of weeks." : "") : "")
      };
      if (PIN) {
        // said once on first paint: the horizons' verdict above carries the same two figures, so this sentence stands only where that line does not
        view.choice.verdict = view.horizons ? "" : "Its fifteen was picked for GW" + PIN.from + " to GW" + PIN.to + ", so it gives up about " + f1(Math.max(0, PIN.best - PIN.mine)) + " points in GW" + gw + " against the best squad for that week alone.";
        view.choice.more = "In GW" + gw + ": your fifteen " + f0(PIN.mine) + ", the best squad for that week alone " + f0(PIN.best) + ", no wildcard " + f0(T.never.total) + ". Over GW" + PIN.from + " to GW" + PIN.to + ", held with no transfer: your fifteen " + f0(PIN.jan) + ", that squad " + f0(PIN.rival) + ".";
      }
    }

    // (3) the next gameweek's eleven, by position, with the engine's expected points; then the bench in order
    const cnt = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const person = function (id) { const v = epOf(id); return { id: id, name: name(id), ep: f1(v), tag: id === w.cap ? "C" : id === w.vice ? "V" : "" }; };
    const xi = ids(w.xi);
    view.eleven = [1, 2, 3, 4].map(function (k) {
      const row = xi.filter(function (id) { return isO(P[id]) && P[id].p === k; }).sort(function (a, b) { return (epOf(b) || 0) - (epOf(a) || 0); });
      cnt[k] = row.length;
      return { pos: POS_NAME[k], people: row.map(person) };
    }).filter(function (r) { return r.people.length > 0; });
    view.shape = cnt[2] + "-" + cnt[3] + "-" + cnt[4];
    view.weekEp = f1(w.epNet);
    view.benchLine = ids(w.bench).map(person);
    view.reserve = fin(w.gk2) ? person(w.gk2) : null;

    // (3b) 4D: the same first week the pitch view (Squad, pitch-classic) draws. It is weekLineup's output, the lineup the week
    // line prints (the Bench Boost eleven, the C1 armband, a fixed week as the manager set it): eleven, then the bench in
    // order with the keeper last.
    {
      const L = weekLineup(w, E, FX);
      const pers = function (id, tag) { const q = isO(P[id]) ? P[id] : {}; return pitchPerson(id, q.n, q.fn, q.t, q.p, tag, { status: q.st, chance: fin(q.cop) ? q.cop : null }); };
      const xs = ids(L.xi).map(function (id) { return pers(id, id === L.cap ? "C" : id === L.vice ? "V" : ""); });
      const sb = ids(L.bench).concat(ids(L.gk2)).map(function (id) { return pers(id, ""); });
      if (xs.length === 11 && xs.every(Boolean) && sb.every(Boolean)) {
        view.pitch = { gw: gw, shape: xs.filter(function (p) { return p.pos === 2; }).length + "-" + xs.filter(function (p) { return p.pos === 3; }).length + "-" + xs.filter(function (p) { return p.pos === 4; }).length,
          xi: xs, subs: sb, fixed: L.fixed === true, chip: typeof w.chip === "string" ? w.chip : "" };
      }
    }

    // (4) the change list, with the bank after and the free transfers from the replay
    view.pairs = planPairUp(P, outs, ins);
    const bank = r0 && fin(r0.bank) ? r0.bank : null;
    view.bankText = cash(bank === null ? NaN : bank);
    view.budgetLine = bank !== null && bank < 0.35 && view.pairs.length > 0;
    if (w.chip === "freehit" && r0 && fin(r0.ftBefore)) {
      view.keptText = "The Free Hit fifteen is for GW" + gw + " only; the squad and the bank go back after it, and your " + r0.ftBefore + plural(r0.ftBefore, " free transfer is", " free transfers are") + " kept for GW" + (gw + 1) + ".";
    } else if (!wc && r0 && fin(r0.ftBefore) && fin(r0.ftAfter)) {
      view.keptText = (ins.length ? ins.length + plural(ins.length, " transfer", " transfers") + " with " + r0.ftBefore + plural(r0.ftBefore, " free", " free") + (hits0 ? ", a hit of " + hits0 + " points" : ", no hit") + ". " : "") +
        "You carry " + r0.ftAfter + plural(r0.ftAfter, " free transfer", " free transfers") + " into GW" + (gw + 1) + ".";
    } else if (wc && r0 && fin(r0.ftBefore) && fin(r0.ftAfter)) {
      view.keptText = r0.ftAfter === r0.ftBefore
        ? "Your " + r0.ftBefore + plural(r0.ftBefore, " free transfer is", " free transfers are") + " kept for GW" + (gw + 1) + "."
        : "You carry " + r0.ftAfter + plural(r0.ftAfter, " free transfer", " free transfers") + " into GW" + (gw + 1) + ".";
    }

    // (5) the price watch: planned buys under rise pressure, planned sales under fall pressure, on the replayed bank
    let st = null;
    try {
      st = bank !== null && typeof E.priceStress === "function" && isO(MC.gw)
        ? E.priceStress(ids(w.squad), ins, outs, bank, Number(MC.gw.next), cEnd, isO(MC.classic) && isO(MC.classic.sell) ? MC.classic.sell : null) : null;
    } catch (e) { st = null; }
    if (isO(st)) {
      const risers = ids(st.risers), fallers = ids(st.fallers), shortBy = fin(st.need) ? st.need : 0;
      if (risers.length || fallers.length || shortBy > 0) {
        const bits = [];
        if (risers.length) bits.push("Planned buys under rise pressure, net transfers in over owners since the last deadline: " +
          risers.map(function (i) { const pr = isO(P[i]) ? Number(P[i].press) : NaN; return name(i) + (isFinite(pr) ? " " + Math.round(pr * 100) + "%" : ""); }).join(", ") + ".");
        if (fallers.length) bits.push("Planned sales under fall pressure: " + fallers.map(name).join(", ") + ".");
        if (shortBy > 0) {
          const fix = isO(st.fix) && fin(st.fix.out) && fin(st.fix.inn) ? st.fix : null;
          bits.push("A £0.1m move on each leaves you " + cash(shortBy) + " short" + (fix
            ? "; the least costly fix is " + name(fix.out) + " to " + name(fix.inn) + (fin(fix.saves) ? ", saving " + cash(fix.saves) : "") +
              (fin(fix.loss) ? ", " + sgn(-fix.loss) + " expected points to GW" + cEnd : "") + "."
            : "."));
        } else bits.push("The bank covers a £0.1m move on each of them.");
        view.price = { warn: shortBy > 0, text: bits.join(" ") };
      }
    }

    // (6) week by week: moves from the in and out lists; free transfers, hits and bank from the replay
    view.weekRows = pl.weeks.filter(function (x) { return isO(x) && fin(x.gw); }).map(function (x) {
      const r = rOf(x.gw), xin = ids(x.in), xout = ids(x.out);
      const what = x.chip === "wildcard" ? "Wildcard: " + xin.length + " changes"
        : x.chip === "freehit" ? "Free Hit: " + xin.length + " changes for this week only"
        : !xin.length ? (x.held === true ? "hold the squad" : "roll")
          : planPairUp(P, xout, xin).map(function (pr) { return pr.out + " to " + pr.inn; }).join(", ");
      const hit = r && fin(r.hits) && r.hits > 0 ? " (−" + r.hits + ")" : "";
      return { gw: Number(x.gw), what: what + hit, sub: r && fin(r.ftBefore) ? r.ftBefore + " free, bank " + cash(r.bank) : "not replayed",
        chip: x.chip && SHORT[x.chip] ? SHORT[x.chip] : "", cap: name(weekLineup(x, E, FX).cap), ep: xpFig(x.epNet), epNum: fin(x.epNet) ? Number(xpFig(x.epNet)) : NaN, xiLine: weekXiLine(x) };
    });
    // 4D: the runway draws the figure the table prints (xP, to one decimal), week by week
    view.runway = view.weekRows.filter(function (r) { return fin(r.epNum); }).map(function (r) { return { gw: r.gw, ep: r.epNum, chip: r.chip, cap: r.cap }; });
    const und = ok(PLAN.undecayed) && (!fin(PLAN.undecayed.gap) || PLAN.undecayed.gap < 0.05) && Array.isArray(PLAN.undecayed.weeks) && isO(PLAN.undecayed.weeks[0]) ? PLAN.undecayed : null;
    const same = und ? und.weeks[0].chip === w.chip && und.weeks[0].cap === w.cap : false;
    const agrees = isO(PLAN.replay) && PLAN.replay.agrees === true;
    const diffs = isO(PLAN.replay) && Array.isArray(PLAN.replay.differences) ? PLAN.replay.differences.length : 0;
    view.foot = (fin(pl.detail) ? "Transfers are planned week by week for the first " + pl.detail + " gameweeks; after that the plan holds the squad. " : "") +
      "Hits are allowed but chosen only when they pay, and no player is sold only to be bought back. Free transfers, hits and bank are replayed from the game's rules" +
      (agrees ? ", and the replay agrees with the solver on every week." : diffs ? "; the replay differs from the solver in " + diffs + plural(diffs, " place", " places") + ", and the figures shown are the replay's." : ".") +
      (fin(pl.secs) ? " Solved in " + Math.round(pl.secs) + " s" + (fin(pl.gap) ? ", within " + (pl.gap * 100).toFixed(1) + "% of the best plan that exists." : ".") : "") +
      (und ? " Counting every week equally gives " + f0(und.total) + " and " + (same ? "the same GW" + gw + " decision." : "a different GW" + gw + " decision.") : "") +
      " WC wildcard, BB bench boost, TC triple captain, FH free hit.";
  } catch (e) {
    view.state = "unsolved";
    view.note = "The solved plan could not be read from this build's data, so this panel stays empty until the next rebuild." + QUICK;
  }
  return view;
}

/* The two settings the solved plan was not solved on (the premium lock, a match price typed on the Odds tab): the Plan tab and the
   Squad tab's pitch read them the same way, so both hide or show the plan together. Total. */
function planSetting(ctx, ui) {
  try {
    const mkt = ctx && ctx.state && ctx.state.market && typeof ctx.state.market === "object" ? ctx.state.market : {};
    const n = Object.keys(mkt).reduce(function (s, g) { return s + (mkt[g] && typeof mkt[g] === "object" ? Object.keys(mkt[g]).length : 0); }, 0);
    return { locked: !!(ui && ui.reveals && ui.reveals["wc-lock"]), overrides: n };
  } catch (e) { return { locked: false, overrides: 0 }; }
}
/* 4D: what the Squad tab's pitch draws, the plan's first week through solvedPlanView (so it is the eleven, bench, keeper,
   captain and vice the Plan tab prints for that week, hidden under the same settings), or one honest line saying why not. */
function classicPitchView(mc, now, setting) {
  const none = function (note) { return { ok: false, note: note, pitch: null, caption: "" }; };
  try {
    const v = solvedPlanView(mc, now, setting);
    if (!v || v.state === "unsolved") return none("No solved plan in this build's data, so there is no planned eleven to draw.");
    if (v.state === "hidden") return none("The plan is set aside by a setting it was not solved on (the premium lock or a match price), so its eleven is not drawn.");
    if (v.state === "stale") return none("The plan's first deadline has passed, so its eleven waits for the next rebuild.");
    if (v.state !== "plan" || !v.pitch) return none("The plan's eleven could not be drawn from this build's data.");
    const p = v.pitch;
    return { ok: true, note: "", pitch: p, caption: "Classic GW" + p.gw + " under the plan, " + p.shape + (p.fixed ? " (your own team, fixed by your rule)" : "") +
      (p.chip === "bboost" ? " (Bench Boost week: the eleven to set if the chip is not played)" : p.chip === "freehit" ? " (the Free Hit fifteen, this week only)" : "") };
  } catch (e) { return none("The plan's eleven could not be drawn from this build's data."); }
}

function TabPlan(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, plan = props.plan, mc = props.mc;
  /* v110 D2: the ported engine and the solved plan arrive as props.mc = { MC, PLAN, PRE, E }, made once in App. */
  const isMcObj = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!isMcObj(mc) || !isMcObj(mc.MC) || !isMcObj(mc.PLAN) || !isMcObj(mc.E) || typeof mc.E.ep !== "function") {
    throw new TypeError("TabPlan: props.mc must be the { MC, PLAN, PRE, E } object App builds");
  }
  const sec = function (id) { return openOf(ui, "plan", id); };
  const muvP = sec("plan-matches") ? matchupsView(mc) : null;
  const npC = nextPlanView(mc, "classic", ctx ? Number(ctx.now) : NaN);
  const rev = ui.reveals;
  const seasonV = sec("plan-solved") ? seasonView(mc) : { ok: false };
  const wcNowV = sec("plan-solved") ? wcNowView(mc, ctx) : { ok: false };
  const cwNote = sec("plan-tx") || sec("plan-cap") ? chipWeekNote(mc, ctx && ctx.nextEvent) : null;   // page review finding 3
  // E-228: how sure the Wildcard 1 now call is, to the chip stop and to GW38; drawn only behind the closed reveal that holds it
  const certWc = wcNowV.ok && rev["plan-wcnow-weeks"] ? certaintyEntry(mc, "c-wc-nowfh") : null;
  const certWcS = wcNowV.ok && rev["plan-wcnow-weeks"] ? certaintyEntry(mc, "c-wc-nowfh-season") : null;
  const certPl = certWc || certWcS ? certaintyBlock(mc) : null;
  const expired = typeof ctx.hoursToDeadline === "number" && ctx.hoursToDeadline <= 0;
  const hidden = expired || plan.kind === "live";
  const pause = <div className="note note-w">{plan.kind === "live" ? "Matches are running. " : ""}
    {expired ? "The GW" + ctx.nextEvent + " deadline has passed. Check for new data." : "Transfer panels return after the last match."}</div>;
  const tp = hidden ? null : plan.tp || transferProtocol(null, ctx);
  const wc = !hidden && sec("plan-wc") ? (plan.wc && plan.wc.ok ? plan.wc : wildcardSolver(ctx, {})) : null;
  /* Audit F-04: the eleven of the fifteen the caption names. On a wildcard plan that is the app's wildcard fifteen, not
     the squad it sells. */
  const bxWc = plan.kind === "wildcard" && Array.isArray(plan.ids) && plan.ids.length === 15;
  const bx = !expired && sec("plan-xi") ? bestXI(bxWc ? plan.ids : ctx.squadIds, ctx) : null;
  const wcXi = plan.kind === "wildcard" && plan.wc && plan.wc.ok && plan.wc.xi ? plan.wc.xi.ids : null;
  const capIds = wcXi || bestXI(ctx.squadIds, ctx).ids;
  const cap = !expired && sec("plan-cap") ? captainPick(capIds, ctx) : null;
  const tim = !expired && sec("plan-time") ? (plan.timing || wildcardTiming(ctx)) : null;
  const setting0 = planSetting(ctx, ui);
  const premLocked = setting0.locked;
  /* v110 D2: the solved plan hides behind one note while a setting it was not solved on is active — the wildcard lock
     above, or any match price the manager typed on the Odds tab (state.market, carried into ctx.state by buildCtx). */
  const mktCount = setting0.overrides;
  const solvedOpen = sec("plan-solved");
  const clock = ctx ? Number(ctx.now) : NaN;
  const sv = React.useMemo(function () {
    return solvedOpen ? solvedPlanView(mc, clock, { locked: premLocked, overrides: mktCount }) : null;
  }, [solvedOpen, mc, clock, premLocked, mktCount]);
  // 4 Dec 2026: how sure Bench Boost now is, under its lens row inside the closed pl-horizons reveal; only when the path and the entry both exist
  const certBb = sv && sv.horizons && sv.horizons.bbNow && rev["pl-horizons"] && sv.horizons.lenses.some(function (l) { return l.key === "bbnow"; }) ? certaintyEntry(mc, "c-bb-now") : null;
  /* E-253 (16 Dec 2026, GitHub's browser run on the first GW16 push). Once the Free Hit is played the plan file carries no
     Wildcard 1 now path with it (timing.nowFh), the Wildcard-now panel is not drawn, and the Plan tab printed no How-sure
     line at all, although the build carries the call that is live until the first set expires: the solver's own wildcard
     week against the plan of record, to the chip stop and to the season's end (c-wc-now, c-wc-now-season; the pipeline
     names the option "Wildcard 1 now" only when that week is the next gameweek). They print inside the closed pl-horizons
     reveal, under the lenses that price the same cases: only where the panel above does not carry the call, and only the
     entries that are valid for this plan. The heading and the note's labels are built from the entries' own option names,
     never typed (the third review). First paint is unchanged, with or without the block. */
  /* each line is led by its own horizon, a whole gameweek: the plan's last week, the season block's last gameweek. A horizon
     that is not one (a malformed block) prints no line; it never reaches CertaintyLine's lead rule to throw the tab. */
  const wcSureGw = function (x) { return typeof x === "number" && isFinite(x) && Math.floor(x) === x && x >= 1 && x <= 38; };
  const wcSureEnd = { "c-wc-now": sv ? sv.lastGw : null, "c-wc-now-season": seasonV.to };
  const wcSureIds = sv && sv.horizons && rev && rev["pl-horizons"] && !wcNowV.ok ? ["c-wc-now", "c-wc-now-season"].filter(function (id) { return wcSureGw(wcSureEnd[id]) && !!certaintyEntry(mc, id); }) : [];
  const certHz = certBb || wcSureIds.length ? certaintyBlock(mc) : null;
  const wcSureCap = function (s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); };
  const wcSureHead = wcSureIds.length ? wcSureCap(certaintyEntry(mc, wcSureIds[0]).a) + " against " + certaintyEntry(mc, wcSureIds[0]).b + ":" : "";
  const wcSureLabels = {};
  wcSureIds.forEach(function (id) { wcSureLabels[id] = wcSureCap(certaintyEntry(mc, id).a) + ", to GW" + wcSureEnd[id]; });
  if (certBb) wcSureLabels["c-bb-now"] = "Bench Boost now, to GW" + sv.lastGw;
  /* Three priced fifteens cost two solver runs, so they are computed once per snapshot and
     only while the panel is open: without the memo every click on the tab paid for them again. */
  const optsOpen = sec("plan-opts") && !hidden;
  const wcOpts = React.useMemo(function () {
    return optsOpen ? wildcardOptions(ctx, { written: WEEKLY.classic ? WEEKLY.classic.wildcard15 : [] }) : null;
  }, [optsOpen, ctx]);
  const optRows = wcOpts && wcOpts.ok
    ? [{ key: "pure", v: wcOpts.pure }, { key: "locked", v: wcOpts.locked }, { key: "written", v: wcOpts.written }].filter(function (r) { return r.v && r.v.ok; })
    : [];
  const headKey = premLocked ? "locked" : "pure";
  const headRow = optRows.filter(function (r) { return r.key === headKey; })[0] || optRows[0] || null;
  const priced = wcOpts && wcOpts.ok && wcOpts.pure && wcOpts.pure.ok && wcOpts.locked && wcOpts.locked.ok && wcOpts.written && wcOpts.written.ok;
  const fb = WEEKLY.classic.fallback || { moves: [] };
  /* E-180: when the written plan opens with a transfer week there is no chip to fall back from; the section shows that week.
     E-239 (E): a transfer week that plays a chip (the Free Hit) is not that: the section is the no-chip alternative, and its
     hits, free transfers and bank are its own moves', never the chip week's ledger (fbSectionView). */
  const fbV = fbSectionView(WEEKLY, ctx);
  const fbWeek = fbV.week;
  // E-315: costed as FPL costs it, a kept player at his selling price (costedSquad, E-154), so it is read against the same money as the budget
  const fbCost = costedSquad(WEEKLY.classic.wildcard15 || [], ctx).reduce(function (s, x) { const id = x && typeof x === "object" ? x.id : x; return s + (x && typeof x === "object" ? x.purchase : ctx.els[id] ? Number(ctx.els[id].now_cost) : 0); }, 0);
  return (
    <div>
      <Section id="plan-week" title="Points planner" game="Classic" open={sec("plan-week")} onToggle={on.sec}>
        <WeeklyPoints ctx={ctx} mc={mc} game="classic" locked={premLocked} />
      </Section>
      <Section id="plan-matches" game="Classic" title="Matches to win, GW by GW" open={sec("plan-matches")} onToggle={on.sec}>
        {muvP ? <MatchesPlan view={muvP} rev={rev} onRev={on.rev} /> : null}
      </Section>
      <Section id="plan-solved" title={privateEnabled("fpl-weekly") ? "Earlier season simulation · archived" : "The points-maximising plan"} open={sec("plan-solved")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-solved">
        {!sv ? null : sv.state !== "plan" ? <div className="note note-w" data-testid="plan-solved-note">{sv.note}</div> : (
          <div data-testid="plan-solved">
            <div className="dim"><span className="tag tag-s">Classic</span> {"Solved to GW" + sv.lastGw + ", when the first set of chips expires."}</div>
            <div className="pstrip" data-testid="plan-strip">
              {sv.strip.map(function (c) {
                return (
                  <div className="pst" key={c.k}>
                    <span className="pst-k">{c.k}</span>
                    <span className="pst-v">{c.v}</span>
                    <span className="pst-s">{c.sub}</span>
                  </div>
                );
              })}
            </div>
            {wcNowV.ok ? (
              <div data-testid="plan-wcnow">
                <div className="panel-k">Wildcard 1 now or in GW19, to GW38</div>
                <div className="tbl" data-testid="plan-wcnow-table">
                  <Row head cols="minmax(0,1fr) 64px 64px">
                    <span>Expected points</span><span className="rt">{"WC GW" + wcNowV.wcGw + " (now)"}</span><span className="rt">WC GW19 (plan)</span>
                  </Row>
                  {wcNowV.month ? <Row cols="minmax(0,1fr) 64px 64px"><span>{wcNowV.month.name + ", GW" + wcNowV.month.from + "–" + wcNowV.month.to}</span><span className="rt">{wcNowV.month.b.toFixed(1)}</span><span className="rt">{wcNowV.month.a.toFixed(1)}</span></Row> : null}
                  <Row cols="minmax(0,1fr) 64px 64px"><span>{"To GW" + wcNowV.toGw}</span><span className="rt">{wcNowV.cols[0].window.toFixed(1)}</span><span className="rt">{wcNowV.cols[1].window.toFixed(1)}</span></Row>
                  {wcNowV.cols[0].rest !== null ? <Row cols="minmax(0,1fr) 64px 64px"><span>{"GW" + (wcNowV.toGw + 1) + "–38"}</span><span className="rt">{wcNowV.cols[0].rest.toFixed(1)}</span><span className="rt">{wcNowV.cols[1].rest.toFixed(1)}</span></Row> : null}
                  {wcNowV.cols[0].season !== null ? <Row cols="minmax(0,1fr) 64px 64px"><span><b>Season, to GW38</b></span><span className="rt"><b>{wcNowV.cols[0].season.toFixed(1)}</b></span><span className="rt"><b>{wcNowV.cols[1].season.toFixed(1)}</b></span></Row> : null}
                </div>
                <div className="note" data-testid="plan-wcnow-verdict">{wcNowV.verdict}</div>
                <Reveal id="plan-wcnow-weeks" label="Each gameweek, and this week's moves under each" open={!!rev["plan-wcnow-weeks"]} onToggle={on.rev}>
                  {certWc ? <CertaintyLine entry={certWc} testid="plan-wcnow-sure" lead={"To GW" + wcNowV.toGw + ":"} scale={certPl.scale} /> : null}
                  {certWcS ? <CertaintyLine entry={certWcS} testid="plan-wcnow-sure-season" lead="To GW38:" scale={certPl.scale} /> : null}
                  {certPl && (certWc || certWcS) ? (
                    <Reveal id="pl-sure" label="How sure are these calls?" open={!!rev["pl-sure"]} onToggle={on.rev}>
                      <CertaintyNote cert={certPl} testid="pl-sure" game="classic" ids={(certWc ? ["c-wc-nowfh"] : []).concat(certWcS ? ["c-wc-nowfh-season"] : [])}
                        labels={{ "c-wc-nowfh": "To GW" + wcNowV.toGw, "c-wc-nowfh-season": "To GW38" }} />
                    </Reveal>
                  ) : null}
                  <div className="tbl" data-testid="plan-wcnow-weeks">
                    {wcNowV.rows.map(function (r) {
                      return <Row key={"wcn-" + r.gw} cols="minmax(0,1fr) 64px 64px"><span>{"GW" + r.gw}</span><span className="rt">{r.b.toFixed(1) + (r.cb ? " " + r.cb : "")}</span><span className="rt">{r.a.toFixed(1) + (r.ca ? " " + r.ca : "")}</span></Row>;
                    })}
                  </div>
                  <div className="dim" data-testid="plan-wcnow-bench">{(wcNowV.xiWeeks || []).map(function (r) { return "GW" + r.gw + ": now " + r.b + " · yours " + r.a; }).join(" | ")}</div>
                  <div data-testid="plan-wcnow-action"><div><b>{"Now (WC GW" + wcNowV.wcGw + "): "}</b>{wcNowV.actions[0]}</div><div><b>{"Plan (WC GW19) · "}</b>{wcNowV.actions[1]}</div></div>
                  <div className="dim" data-testid="plan-wcnow-pair">{"Expected points from the model, each week's best eleven with its captain, hits taken off. " + wcNowV.pairNote + "GW20 to GW38 is solved from where each leaves the squad after GW19, with the second set of chips and prices held at today's."}</div>
                </Reveal>
              </div>
            ) : null}
            {seasonV.ok ? (
              <div data-testid="plan-season">
                {(function (body) {
                  // E-222: with the Wildcard 1 now panel leading (the like-for-like answer, both with the free hit and bench
                  // boost), the held-free-hit line is the wildcard week alone; it waits behind a reveal so the tab stays
                  // under the 500-word gate
                  return wcNowV.ok ? <Reveal id="pl-season-held" label={"The season" + (seasonV.fhHeld ? ", Free Hit held in both" : ", the wildcard week alone")} open={!!rev["pl-season-held"]} onToggle={on.rev}>{body}</Reveal> : body;
                })(<div>
                <div className="note">{seasonV.line}</div>
                <Reveal id="plan-season-how" label="The season, window by window" open={!!rev["plan-season-how"]} onToggle={on.rev}>
                  <div className="tbl">
                    <Row head cols="minmax(0,1fr) 52px 52px 52px">
                      <span>Path</span><span className="rt">To GW19</span><span className="rt">GW20–{seasonV.to}</span><span className="rt">Season</span>
                    </Row>
                    {seasonV.rows.map(function (r) {
                      return (
                        <Row key={"ssn-" + r.k} cols="minmax(0,1fr) 52px 52px 52px">
                          <span className="nmw">{r.label}<span className="nms">{r.windows.map(function (w) { return "GW" + w.from + "–" + w.to + " " + Math.round(w.total) + (w.chips.length ? " (" + w.chips.map(function (c) { return ({ wildcard: "WC", bboost: "BB", "3xc": "TC", freehit: "FH" })[c.chip] + c.gw; }).join(" ") + ")" : ""); }).join(" · ")}</span></span>
                          <span className="rt">{Math.round(r.window)}</span>
                          <span className="rt">{Math.round(r.rest)}</span>
                          <span className="rt">{Math.round(r.season)}</span>
                        </Row>
                      );
                    })}
                  </div>
                  <div className="dim">The rest of the season is solved from where each path leaves the squad after GW19, in windows of at most eight weeks with the second set of chips, prices held at today's. Expected points from the model; the far weeks know nothing of injuries or form, so differences of a few points are within its error.{seasonV.proven ? "" : " One window was not proven within the solver's gap."}</div>
                </Reveal>
                </div>)}
              </div>
            ) : null}
            {sv.horizons ? (
              <div data-testid="plan-horizons">
                <div className="tbl">
                  <Row head cols="minmax(0,1fr) 64px 52px minmax(0,84px)">
                    <span>Classic, expected</span><span className="rt">This plan</span><span className="rt">Best</span><span className="rt">Its cost</span>
                  </Row>
                  {sv.horizons.rows.map(function (r) {
                    return (
                      <Row key={r.k} cols="minmax(0,1fr) 64px 52px minmax(0,84px)">
                        <span className="nmw">{r.k}</span><span className="rt">{r.mine}</span><span className="rt">{r.best}</span><span className="rt dim">{r.cost}</span>
                      </Row>
                    );
                  })}
                </div>
                {sv.horizons.verdict ? <div className="dim" data-testid="plan-horizons-verdict">{sv.horizons.verdict}</div> : null}
                {sv.horizons.lenses.length || sv.horizons.chase ? (
                  <Reveal id="pl-horizons" label="What chasing each horizon would change" open={!!(rev && rev["pl-horizons"])} onToggle={on.rev}>
                    {sv.horizons.chase ? <div className="dim" data-testid="plan-horizons-chase">{sv.horizons.chase}</div> : null}
                    {sv.horizons.lenses.map(function (l) {
                      const lens = <div key={l.k} className="dim" data-testid="plan-horizons-lens"><b>{l.k}.</b> {l.text}</div>;
                      return l.key === "bbnow" && certBb ? [lens, <CertaintyLine key={l.k + "-s"} entry={certBb} testid="plan-bbnow-sure" lead={"To GW" + sv.lastGw + ":"} scale={certHz.scale} />] : lens;
                    })}
                    {wcSureIds.length ? (
                      <div data-testid="plan-wc-sure">
                        <div className="dim" data-testid="plan-wc-sure-head">{wcSureHead}</div>
                        {wcSureIds.map(function (id) {
                          return <CertaintyLine key={id} entry={certaintyEntry(mc, id)} testid={id === "c-wc-now" ? "plan-wc-sure-window" : "plan-wc-sure-season"} lead={"To GW" + wcSureEnd[id] + ":"} scale={Array.isArray(certHz.scale) ? certHz.scale : undefined} />;
                        })}
                      </div>
                    ) : null}
                    {certBb || wcSureIds.length ? (
                      <Reveal id="pl-hz-sure" label={(certBb ? 1 : 0) + wcSureIds.length > 1 ? "How sure are these calls?" : "How sure is this call?"} open={!!rev["pl-hz-sure"]} onToggle={on.rev}>
                        <CertaintyNote cert={certHz} testid="pl-hz-sure" game="classic" ids={(certBb ? ["c-bb-now"] : []).concat(wcSureIds)} labels={wcSureLabels} />
                      </Reveal>
                    ) : null}
                    <div className="dim">Each line is a plan solved on the same data: the wildcard-timing cases, and the optimiser run again with one horizon weighted four times over (every week equal, no discount, for the total). All are scored on the plain expected points, hits taken off, and the best of them for each horizon is shown.</div>
                  </Reveal>
                ) : null}
              </div>
            ) : null}
            {sv.timing ? (
              <div className={"note" + (sv.timing.clear ? "" : " note-w")} data-testid="plan-timing">
                <b>{sv.timing.head}</b> {sv.timing.cases + " " + sv.timing.never + " " + sv.timing.verdict + (sv.timing.latest ? " " + sv.timing.latest : "")}
              </div>
            ) : null}
            {sv.choice ? (
              <div className="note" data-testid="plan-choice">
                <b>{sv.choice.head}</b> {sv.choice.verdict}
                <Reveal id="pl-choice" label="The totals behind it" open={!!(rev && rev["pl-choice"])} onToggle={on.rev}>
                  <div className="dim" data-testid="plan-choice-more">{sv.choice.more}</div>
                </Reveal>
              </div>
            ) : null}
            {sv.timing && sv.timing.latestMore ? (
              <Reveal id="pl-latest" label="The wildcard as late as possible" open={!!(ui.reveals || {})["pl-latest"]} onToggle={on.rev}>
                <div className="dim" data-testid="plan-latest-more">{sv.timing.latestMore}</div>
              </Reveal>
            ) : null}
            <div data-testid="plan-xi">
              <div className="dim">{"Classic GW" + sv.gw + " under the plan, " + sv.shape + ": " + sv.weekEp + " expected with the captain's points doubled."}</div>
              {sv.eleven.map(function (r) {
                return (
                  <Row key={r.pos} cols="42px minmax(0,1fr)">
                    <span className="dim">{r.pos}</span>
                    <span className="nm" style={{ whiteSpace: "normal" }}>
                      {r.people.map(function (x, i) {
                        return (
                          <span key={x.id}>{(i ? ", " : "") + x.name + " " + x.ep}{x.tag ? " " : null}{x.tag ? <span className={x.tag === "C" ? "tag tag-e" : "tag"}>{x.tag}</span> : null}</span>
                        );
                      })}
                    </span>
                  </Row>
                );
              })}
              <Row cols="42px minmax(0,1fr)">
                <span className="dim">Bench</span>
                <span className="nm" style={{ whiteSpace: "normal" }}>
                  {sv.benchLine.map(function (x, i) { return (i ? ", " : "") + (i + 1) + " " + x.name + " " + x.ep; }).join("")}
                  {sv.reserve ? (sv.benchLine.length ? "; " : "") + "reserve keeper " + sv.reserve.name + " " + sv.reserve.ep : ""}
                </span>
              </Row>
            </div>
            {sv.pairs.length ? (
              <div data-testid="plan-changes">
                <KV k={"Classic bank after GW" + sv.gw + "'s changes"} v={sv.bankText} tone={sv.budgetLine ? "out" : ""} />
                {sv.budgetLine ? <div className="note note-w">At the budget line: a price rise on a planned buy before the deadline breaks the plan; rebuild it then.</div> : null}
                {sv.keptText ? <div className="dim">{sv.keptText}</div> : null}
                <Reveal id="pl-changes" label={(sv.wildcard ? "Classic wildcard: the " + sv.pairs.length + " changes" : "Classic transfers: the " + sv.pairs.length + (sv.pairs.length === 1 ? " change" : " changes")) + ", out then in"}
                  open={!!(rev && rev["pl-changes"])} onToggle={on.rev}>
                  {sv.pairs.map(function (pr, i) {
                    return (
                      <Row key={"pc" + i} cols="minmax(0,1fr) 16px minmax(0,1fr)">
                        <span className="nm out">{pr.out}</span>
                        <span className="dim">to</span>
                        <span className="nm go">{pr.inn}</span>
                      </Row>
                    );
                  })}
                </Reveal>
              </div>
            ) : null}
            {sv.price ? (
              <div className={"note" + (sv.price.warn ? " note-w" : "")} data-testid="plan-price"><b>Classic price watch.</b> {sv.price.text}</div>
            ) : null}
            <Reveal id="pl-week" label="Week by week, Classic" open={!!(rev && rev["pl-week"])} onToggle={on.rev}>
              {sv.runway && sv.runway.length && runwayGeom(sv.runway).ok ? <SeasonRunway weeks={sv.runway} /> : null}
              <div className="tbl" data-testid="plan-week-table">
                <Row head cols="26px minmax(0,1fr) 34px minmax(0,64px) 34px">
                  <span>GW</span><span>Moves</span><span>Chip</span><span>Captain</span><span className="rt">xP</span>
                </Row>
                {sv.weekRows.map(function (x) {
                  return [
                    <Row key={"wk" + x.gw} cols="26px minmax(0,1fr) 34px minmax(0,64px) 34px">
                      <span className={x.gw === sv.gw ? "go" : "dim"}>{x.gw}</span>
                      <span className="pwk">{x.what}<span className="dim">{" · " + x.sub}</span></span>
                      <span className="dim">{x.chip}</span>
                      <span className="nm">{x.cap}</span>
                      <span className="rt">{x.ep}</span>
                    </Row>,
                    x.xiLine ? <div key={"wx" + x.gw} className="pwx" data-testid="plan-week-xi">{x.xiLine}</div> : null,
                    // E-236: the first week's tie-breaks, when the plan's first week carries them (solioPlanArmbands)
                    x.gw === sv.gw && mc.PLAN && mc.PLAN.plan && Array.isArray(mc.PLAN.plan.weeks) && mc.PLAN.plan.weeks[0] && mc.PLAN.plan.weeks[0].gw === x.gw && mc.PLAN.plan.weeks[0].tb
                      ? <div key={"wtb" + x.gw} className="dim" data-testid="plan-week-tb">{solioView(mc, "classic").weekLine}</div> : null
                  ];
                })}
              </div>
              <div>{sv.foot}</div>
            </Reveal>
            <div className="dim"><Tier k="model" /> solved plan · <Tier k="T0" /> prices</div>
          </div>
        )}
        </Guard>
      </Section>

      {npC.ok && !chipCommitment(mc,Number(ctx.now)) ? <Section id="plan-next" game="Classic" title={npC.title} open={sec("plan-next")} onToggle={on.sec}>
        {sec("plan-next") ? <NextPlanPanel view={npC} check={lockedCheck(mc, "classic", ctx.now)} rev={rev} onRev={on.rev} /> : null}
      </Section> : null}

      <Section id="plan-solio" game="Classic" title="Second view (Solio Analytics)" open={sec("plan-solio")} onToggle={on.sec}>
        {sec("plan-solio") ? <SolioPanel view={solioView(mc, "classic")} game="classic" rev={rev} onRev={on.rev} /> : null}
      </Section>

      <Section id="plan-tx" title="Transfers" open={sec("plan-tx")} onToggle={on.sec}>
        <div className="dim"><span className="tag tag-s">Classic</span> The weekly transfers, from the squad and the free transfers you hold.</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-tx">
        {hidden ? pause : (
          <div>
            {cwNote ? <div className="note" data-testid="plan-tx-chipweek">{cwNote.tx}</div> : plan.kind === "wildcard" ? <div className="note">The chip is this week's plan. These are the transfers if you keep it.</div> : null}
            <KV k="Confidence" v={tp.confidence} tone={tp.confidence === "HIGH" ? "go" : tp.confidence === "hold" ? "out" : ""} />
            <KV k="Five-week value" v={one(tp.value) + " pts"} />
            {/* page review finding 3: with no runner-up the margin is the plan's own value (E-008, E-241), so it is not called a margin over a next plan */}
            <KV k={Array.isArray(tp.moves) && tp.moves.length && !(Array.isArray(tp.alternatives) && tp.alternatives.length) ? "Margin, no second plan passes" : "Margin over the next plan"} v={two(tp.margin)} />
            <KV k="Hits" v={tp.hits ? "−" + tp.hits : "none"} tone={tp.hits ? "out" : "go"} />
            <MoveList ctx={ctx} tp={tp} />
            {tp.forced.length ? <div className="note note-a">Forced: {tp.forced.map(function (f) { return f.web_name + " (" + f.reason + ")"; }).join("; ")}</div> : null}
            {tp.reasons.length ? <div className="note">{tp.reasons.join(" ")}</div> : null}
            <div className="dim"><Tier k="model" /> five-week xP, hits subtracted. A swap ships only on a forced sell or a gain above four.</div>
          </div>
        )}
        </Guard>
      </Section>

      <Section id="plan-wc" title="Wildcard fifteen" open={sec("plan-wc")} onToggle={on.sec}>
        <SolvedNote mc={props.mc} ctx={ctx} reveals={ui.reveals} where="plan-wc" />
        <div className="dim"><span className="tag tag-s">Classic</span> The wildcard fifteen, priced at today's selling values.</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-wc">
        {hidden ? pause : wc && wc.ok ? (
          <div>
            <KV k="Cost" v={money(wc.cost) + " of " + money(wc.budget)} />
            <KV k="Bank left" v={money(wc.bank)} tone={wc.bank > 30 ? "out" : ""} />
            <KV k="XI" v={(wc.xi ? wc.xi.formation : "") + ", captain " + (wc.xi && wc.xi.capId ? nameOf(ctx, wc.xi.capId) : "—")} />
            {[1, 2, 3, 4].map(function (t) {
              const ids = byPos(ctx, wc.ids)[t];
              return (
                <Row key={t} cols="42px minmax(0,1fr)">
                  <span className="dim">{POS_NAME[t]}</span>
                  <span className="nm" style={{ whiteSpace: "normal" }}>{ids.map(function (id) { return nameOf(ctx, id); }).join(", ")}</span>
                </Row>
              );
            })}
            {wc.bank > 30 ? <div className="note note-w">{money(wc.bank)} is left unspent: nothing in the pool that fits three per club, the convergence rule and the starts test improved the fifteen.</div> : null}
            {wc.disagreement ? <div className="note">{wc.disagreement.note}</div> : null}
            {wc.relaxed ? <div className="note note-w">Eligibility was relaxed to fill the squad: {wc.relaxations.join("; ")}</div> : null}
            {premLocked ? <div className="note note-w">The premiums are locked, so this fifteen and the one on the landing card are the locked solve. Unlock to go back to the rule-pure answer.</div> : null}
            <Reveal id="pl-wc-how" label="How it was built" open={!!rev["pl-wc-how"]} onToggle={on.rev}>
              <div>Greedy seed on five-week xP per million, then one-swap and two-swap local search, under 2-5-5-3, the selling value, three per club and the convergence rule. Run again under the goals model; the fifteen shipped is equal-or-better under both.</div>
            </Reveal>
            <div className="dim"><Tier k="model" /> solver · <Tier k="T0" /> prices</div>
          </div>
        ) : <div className="note note-a">The solver could not build a legal fifteen from the snapshot.</div>}
        </Guard>
      </Section>

      <Section id="plan-opts" title="Three fifteens, priced" open={sec("plan-opts")} onToggle={on.sec}>
        <SolvedNote mc={props.mc} ctx={ctx} reveals={ui.reveals} where="plan-opts" />
        <div className="dim"><span className="tag tag-s">Classic</span> Three ways to build the wildcard fifteen, priced under one objective.</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-opts">
        {hidden ? pause : optRows.length ? (
          <div>
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 50px 58px 50px">
                <span>Fifteen</span><span className="rt">Weekly</span><span className="rt">Cost</span><span className="rt">Bank</span>
              </Row>
              {optRows.map(function (r) {
                return (
                  <Row key={r.key} cols="minmax(0,1fr) 50px 58px 50px">
                    <span className="nm" style={{ whiteSpace: "normal" }}>{r.v.label} {r.key === headKey ? <span className="tag tag-e">yours</span> : null}</span>
                    <span className="rt">{two(r.v.weekly)}</span>
                    <span className="rt">{money(r.v.cost)}</span>
                    <span className="rt dim">{money(r.v.bank)}</span>
                  </Row>
                );
              })}
            </div>
            <button className="btn" data-testid="wc-lock" aria-pressed={premLocked ? "true" : "false"} onClick={function () { on.rev("wc-lock"); }}>
              {premLocked ? "Unlock the premiums" : "Lock the premiums in"}
            </button>
            {headRow ? <KV k="Working answer" v={headRow.v.label + ", " + headRow.v.formation + ", captain " + (headRow.v.captain ? nameOf(ctx, headRow.v.captain) : "—")} /> : null}
            {headRow ? <div className="names" style={{ whiteSpace: "normal" }}>{headRow.v.ids.map(function (id) { return nameOf(ctx, id); }).join(", ")}</div> : null}
            {priced && wcOpts.deltas.lockedVsPure ? (
              <KV k="Locking changes" v={wcOpts.deltas.lockedVsPure.playersDiffer + " of the fifteen, " + money(wcOpts.deltas.lockedVsPure.cost) + " more spent"} />
            ) : null}
            {priced && wcOpts.deltas.writtenVsPure ? (
              <KV k="Written plan differs by" v={wcOpts.deltas.writtenVsPure.playersDiffer + " of the fifteen"} />
            ) : null}
            {priced ? (
              <div className="note note-w">
                On this snapshot the locked fifteen is worth {two(Math.abs(wcOpts.locked.weekly - wcOpts.pure.weekly))} points a week {wcOpts.locked.weekly >= wcOpts.pure.weekly ? "more" : "less"} than the rule-pure one and spends {money(Math.abs(wcOpts.locked.cost - wcOpts.pure.cost))} {wcOpts.locked.cost >= wcOpts.pure.cost ? "more" : "less"} of the budget, so rule six costs expected points here. That is a finding, not a licence to drop the rule: it exists to protect your rank in six mini-leagues against a field that already owns those players. Your written fifteen scores {two(Math.abs(wcOpts.pure.weekly - wcOpts.written.weekly))} a week {wcOpts.written.weekly >= wcOpts.pure.weekly ? "more" : "less"} than the rule-pure one.
              </div>
            ) : null}
            {wcOpts.locks.length
              ? <div className="dim">Rule six holds {wcOpts.locks.length} of the written fifteen out of the solver: {wcOpts.locks.map(function (l) { return l.web_name + " " + pc(l.rivalOwn); }).join(", ")}.</div>
              : <div className="dim">Nobody in the written fifteen is 60% rival-owned, so the rule and the plan agree and all three are the same solve.</div>}
            <Reveal id="pl-opt-how" label="How the three compare" open={!!rev["pl-opt-how"]} onToggle={on.rev}>
              {optRows.map(function (r) { return <div key={"how-" + r.key}>{r.v.label}: {r.v.how}.</div>; })}
              <div>All three are scored under one five-week objective and the same legality test, so the columns are comparable. Whichever one you take, the other two stay on this screen.</div>
            </Reveal>
            <div className="dim"><Tier k="model" /> one objective, one legality test · <Tier k="T0" /> prices, rival picks</div>
          </div>
        ) : <div className="note note-a">The three fifteens could not be priced from this snapshot{wcOpts && wcOpts.reasons.length ? ": " + wcOpts.reasons.join("; ") : "."}</div>}
        </Guard>
      </Section>

      <Section id="plan-cap" title="Captain" open={sec("plan-cap")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-cap">
        {expired ? pause : cap ? (
          <div>
            {cwNote ? <div className="note" data-testid="plan-cap-chipweek">{cwNote.cap}</div> : null}
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 42px 42px 46px">
                <span>Player</span><span className="rt">EV</span><span className="rt">Start</span><span className="rt">Rivals</span>
              </Row>
              {cap.table.slice(0, 6).map(function (r) {
                return (
                  <Row key={r.id} cols="minmax(0,1fr) 42px 42px 46px">
                    <span className="nm">{r.web_name} {r.eligible ? null : <span className="tag tag-d">out</span>}</span>
                    <span className="rt">{one(r.ev)}</span>
                    <span className="rt">{pc(r.pstart)}</span>
                    <span className="rt">{pc(r.capShareMax)}</span>
                  </Row>
                );
              })}
            </div>
            {cap.table.filter(function (r) { return !r.eligible && r.why !== "not an attacker"; }).length ? <div className="dim">Excluded: {cap.table.filter(function (r) { return !r.eligible && r.why !== "not an attacker"; }).map(function (r) { return r.web_name + " — " + r.why; }).join("; ")}</div> : null}
            <div className="dim">The eleven {wcXi ? "the wildcard leaves you with" : "you own today"}. Rivals is the highest share of your six leagues captaining him. <Tier k="model" /> EV · <Tier k="T0" /> rival picks</div>
          </div>
        ) : null}
        </Guard>
      </Section>

      <Section id="plan-xi" title="Best XI and bench" open={sec("plan-xi")} onToggle={on.sec}>
        <SolvedNote mc={props.mc} ctx={ctx} reveals={ui.reveals} where="plan-xi" />
        <div className="dim"><span className="tag tag-s">Classic</span> {bxWc ? "The eleven and the bench of the app's own wildcard fifteen." : "The eleven and the bench of your current fifteen."}</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-xi">
        {expired ? pause : bx ? (
          <div>
            <KV k="Formation" v={bx.formation} />
            {[1, 2, 3, 4].map(function (t) {
              const ids = byPos(ctx, bx.ids)[t];
              if (!ids.length) return null;
              return (
                <Row key={t} cols="42px minmax(0,1fr)">
                  <span className="dim">{POS_NAME[t]}</span>
                  <span className="nm" style={{ whiteSpace: "normal" }}>{ids.map(function (id) { return nameOf(ctx, id); }).join(", ")}</span>
                </Row>
              );
            })}
            <KV k="Bench order" v={benchOrder(ctx.squadIds, bx.ids, ctx).map(function (id) { return nameOf(ctx, id); }).join(", ")} />
            <div className="dim">Bench order is the chance a starter fails times what the sub scores when he plays. <Tier k="model" /></div>
          </div>
        ) : null}
        </Guard>
      </Section>

      <Section id="plan-time" title="Wildcard timing" open={sec("plan-time")} onToggle={on.sec}>
        <SolvedNote mc={props.mc} ctx={ctx} reveals={ui.reveals} where="plan-time" />
        <div className="dim"><span className="tag tag-s">Classic</span> When to play the wildcard, judged by the weekly gap it closes.</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-time">
        {expired ? pause : tim ? (
          <div>
            <KV k="Weekly gap to the best fifteen" v={one(tim.weeklyGap) + " pts"} />
            <KV k="Swaps needed" v={tim.swapsNeeded} />
            {tim.horizons.map(function (h) { return <KV key={h.label} k={h.label} v={one(h.sumDeficit) + " pts"} />; })}
            <Reveal id="pl-grid" label="Sensitivity grid" open={!!rev["pl-grid"]} onToggle={on.rev}>
              <div className="tbl">
                <Row head cols="52px repeat(6, 1fr)">
                  <span>Deficit</span>
                  {[0, 10, 20, 30, 45, 60].map(function (v) { return <span key={v} className="rt">{v}</span>; })}
                </Row>
                {[0.5, 0.75, 1, 1.25, 1.5].map(function (m) {
                  return (
                    <Row key={m} cols="52px repeat(6, 1fr)">
                      <span className="dim">{m}×</span>
                      {[0, 10, 20, 30, 45, 60].map(function (later) {
                        const cell = tim.grid.filter(function (g) { return g.deficitMult === m && g.laterValue === later; })[0];
                        const v = cell ? cell.nowAdvantageBy.gw19 : 0;
                        return <span key={later} className={"rt " + (v >= 0 ? "go" : "out")}>{Math.round(v)}</span>;
                      })}
                    </Row>
                  );
                })}
              </div>
              <div>Rows are how wrong the weekly deficit could be; columns are what a later window might be worth. Every cell is the now-advantage by the set-one expiry.</div>
            </Reveal>
            <div className="dim">{tim.note} <Tier k="model" /></div>
          </div>
        ) : null}
        </Guard>
      </Section>

      <Section id="plan-fb" title={fbV.title} open={sec("plan-fb")} onToggle={on.sec}>
        <div className="dim" data-testid="plan-fb-lead"><span className="tag tag-s">Classic</span> {fbV.lead}</div>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="plan-fb">
        {hidden ? pause : (
        <div>
          {fb.moves.map(function (m) {
            return (
              <Row key={m.out} cols="minmax(0,1fr) 16px minmax(0,1fr)">
                <span className="nm out">{nameOf(ctx, m.out)}</span>
                <span className="dim">to</span>
                <span className="nm go">{nameOf(ctx, m.in)}</span>
              </Row>
            );
          })}
          <KV k="Captain, vice" v={nameOf(ctx, fb.captain) + ", " + nameOf(ctx, fb.vice)} />
          {fbWeek ? (
            <div data-testid="plan-fb-week">
              {fbV.rows.map(function (r) { return <KV key={"fb-" + r.k} k={r.k} v={r.v} tone={r.tone} />; })}
              {fbV.note ? <div className="dim">{fbV.note}</div> : null}
            </div>
          ) : (
            <div>
              <KV k="Written fifteen costs" v={money(fbCost) + " of " + money(ctx.budget)} tone={fbCost <= ctx.budget ? "go" : "out"} />
              <div className="note">The written plan quotes {money(WEEKLY.classic.wildcard15_cost_written)} for that fifteen. Today it is {money(fbCost)} against a selling value of {money(ctx.budget)}{fbCost === WEEKLY.classic.wildcard15_cost_written ? "." : fbCost <= ctx.budget ? ": still affordable, but the price moved." : ": over it, because the price moved."}</div>
            </div>
          )}
          <div className="dim"><Tier k="T0" /> prices today · written plan from the weekly block</div>
        </div>
        )}
        </Guard>
      </Section>
    </div>
  );
}

/* E-180 / E-239 (E): what the plan-fb section says, from the weekly block. Three states:
   - a wildcard week: the fallback without the chip (the JSX prints the written fifteen's cost);
   - a transfer week with no chip: the written week's own transfers and its ledger (hits, free transfers, bank), as before;
   - a transfer week that plays a chip (the Free Hit): the no-chip alternative ("Without the Free Hit"), whose hits, free
     transfers and bank are worked out from its own moves (N1: a hit for each move past the free ones; the count after a normal
     week; the bank from the selling prices in the saved state), never the chip week's ledger, which kept the count and printed
     the Free Hit's bank. A bank that cannot be worked out is left out with a line saying why. */
function fbSectionView(W, ctx) {
  const out = { week: false, chip: null, title: "Fallback, without the chip", lead: "The transfers to make without playing the chip.", rows: [], note: "" };
  try {
    const C = W && W.classic ? W.classic : {}, fb = C.fallback && Array.isArray(C.fallback.moves) ? C.fallback : { moves: [] };
    out.week = C.plan !== "wildcard" && Number.isFinite(C.bank_after);
    if (!out.week) return out;
    const NAME = { freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
    const chip = typeof C.chip === "string" && NAME[C.chip] ? C.chip : null, next = Number(W.gw) + 1;
    const hitRow = function (h) { return { k: "Hits", v: h ? "−" + 4 * h + " (" + h + (h === 1 ? " transfer" : " transfers") + " over the free ones)" : "none", tone: h ? "out" : "go" }; };
    if (!chip) {
      out.title = "This week's transfers, no chip";
      out.lead = "The written plan plays no chip this week: these are its transfers, held to the same rules.";
      out.rows = [hitRow(Number(C.hits) || 0), { k: "Free transfers", v: C.ft_before + " now, " + C.ft_after + " into GW" + next }, { k: "Bank after", v: money(C.bank_after), tone: C.bank_after >= 0 ? "go" : "out" }];
      return out;
    }
    out.chip = chip;
    out.title = "Without the " + NAME[chip];
    out.lead = "The written plan plays the " + NAME[chip] + " this week. Without it, these are the transfers the plan would make, held to the same rules; the hits, free transfers and bank below are these moves' own.";
    const n = fb.moves.length, ftNow = Number(C.ft_before), cap = typeof FT_CAP === "number" ? FT_CAP : 5;
    if (Number.isFinite(ftNow) && ftNow >= 0) {
      out.rows.push(hitRow(Math.max(0, n - ftNow)));
      out.rows.push({ k: "Free transfers", v: ftNow + " now, " + Math.min(cap, Math.max(0, ftNow - n) + 1) + " into GW" + next });
    }
    const outs = fb.moves.map(function (m) { return m.out; }), sq = ctx && Array.isArray(ctx.squadIds) ? ctx.squadIds : [];
    const ok = n > 0 && ctx && ctx.state && Array.isArray(ctx.state.squad) && outs.every(function (id) { return sq.indexOf(id) >= 0 && ctx.els[id]; }) && fb.moves.every(function (m) { return ctx.els[m.in]; });
    const bank = ok ? bankAfter(ctx.state, fb.moves, ctx.elList) : NaN;
    if (Number.isFinite(bank)) out.rows.push({ k: "Bank after", v: money(bank) + (bank < 0 ? ", short by " + money(-bank) + ": confirm your squad's selling prices" : ""), tone: bank >= 0 ? "go" : "out" });
    else out.note = n ? "Bank after: not worked out, because a player sold here is not in the saved squad." : "";
  } catch (e) { out.rows = []; out.note = ""; }
  return out;
}

/* ------------------------------------------------------------------ tab: squad */

/* N2b (the manager, 31 Oct 2026): every gameweek shows an as-is, no-transfer eleven and bench beside the plan's, in both games. */
function asIsClassic(ctx, mc) {
  const viaPlan = asIsMc(ctx && Array.isArray(ctx.squadIds) ? ctx.squadIds : [], mc, true);
  if (viaPlan) return viaPlan;
  try {
    const sq = ctx.squadIds.slice();
    const bx = bestXI(sq, ctx), cp = captainPick(bx.ids, ctx);
    const rest = sq.filter(function (i) { return bx.ids.indexOf(i) < 0; });
    const gk2 = rest.filter(function (i) { return ctx.els[i].element_type === 1; });
    const order = (bx.bench || []).filter(function (i) { return rest.indexOf(i) >= 0 && gk2.indexOf(i) < 0; });
    const bench = order.concat(rest.filter(function (i) { return gk2.indexOf(i) < 0 && order.indexOf(i) < 0; }));
    return { ok: bx.ids.length === 11, formation: String(bx.formation || ""), xi: bx.ids.slice(), bench: bench, gk2: gk2, cap: cp.capId, vice: cp.viceId };
  } catch (e) { return { ok: false, formation: "", xi: [], bench: [], gk2: [], cap: null, vice: null }; }
}
/* E-239 (A): the Draft tab hands this the roster as player CODES (draftRoster(state, ctx).codes, as the league API and the saved
   state hold them), while the plan's engine table (mc.E.P) is keyed by element id. Each code is mapped to its element id first
   (draftEl), so the plan engine draws the eleven; before this the lookup found nothing and engine.js drew a worse one (since
   E-222). engine.js stays the fallback only, and there too the bench is outfield by expected points with the keeper last. */
function asIsDraftIds(codes, ctx) {
  try {
    const list = Array.isArray(codes) ? codes : [];
    const ids = list.map(function (c) { const r = draftEl(c, ctx); return r && typeof r.id === "number" && isFinite(r.id) ? r.id : null; });
    return ids.length && ids.every(function (x) { return x !== null; }) && ids.every(function (x, i) { return ids.indexOf(x) === i; }) ? ids : null;
  } catch (e) { return null; }
}
/* E-239 (A2, finding 31): which eleven the Draft tab's "Draft XI" section prints. It printed engine.js's head-to-head eleven
   while the "As is" panel, the claims sheet and the second view on the same tab stood on the plan engine's (about a point apart
   on 11 Dec 2026). Where the plan engine drew the as-is eleven (asIsDraft, model "plan") the section prints that one, with its
   bench in order, so one tab never names two best elevens; engine.js's eleven is the fallback only, as before. */
function draftXiView(asIs, quick) {
  try {
    if (asIs && asIs.ok === true && asIs.model === "plan" && Array.isArray(asIs.xi) && asIs.xi.length === 11)
      return { source: "plan", formation: String(asIs.formation || ""), ids: asIs.xi.slice(), bench: Array.isArray(asIs.bench) ? asIs.bench.slice() : [] };
    if (quick && Array.isArray(quick.ids) && quick.ids.length)
      return { source: "engine", formation: String(quick.formation || ""), ids: quick.ids.slice(), bench: Array.isArray(quick.benchIds) ? quick.benchIds.slice() : [] };
  } catch (e) { /* total */ }
  return { source: "none", formation: "", ids: [], bench: [] };
}
function asIsDraft(codes, ctx, mc) {
  const ids = asIsDraftIds(codes, ctx);
  const viaPlan = ids ? asIsMc(ids, mc, false) : null;
  if (viaPlan) return viaPlan;
  try {
    const r = draftXIBase(codes, ctx);
    const xp = function (id) { return ctx.xp && ctx.xp[id] && isFinite(ctx.xp[id].xp1) ? ctx.xp[id].xp1 : 0; };
    const isGk = function (id) { return ctx.els[id] && ctx.els[id].element_type === 1; };
    const out = r.benchIds.filter(function (id) { return !isGk(id); }).sort(function (a, b) { return xp(b) - xp(a); });
    return { ok: r.ids.length === 11, formation: String(r.formation || ""), xi: r.ids.slice(), bench: out.concat(r.benchIds.filter(isGk)), model: "engine" };
  } catch (e) { return { ok: false, formation: "", xi: [], bench: [] }; }
}

function TabSquad(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on;
  const sec = function (id) { return openOf(ui, "squad", id); };
  // 4D: the pitch is worked out only while its section is open, and once per snapshot and setting
  const pitchOpen = sec("sq-pitch"), pitchSet = planSetting(ctx, ui), pitchClock = ctx ? Number(ctx.now) : NaN;
  const pitch = React.useMemo(function () {
    return pitchOpen ? classicPitchView(props.mc, pitchClock, pitchSet) : null;
  }, [pitchOpen, props.mc, pitchClock, pitchSet.locked, pitchSet.overrides]);
  const ids = ctx.squadIds.slice().sort(function (a, b) {
    const ta = ctx.els[a].element_type, tb = ctx.els[b].element_type;
    return ta - tb || (ctx.xp[b] ? ctx.xp[b].xp5 : 0) - (ctx.xp[a] ? ctx.xp[a].xp5 : 0);
  });
  const moved = ids.filter(function (id) { return Number(ctx.els[id].cost_change_event) !== 0; });
  return (
    <div>
      <Section id="sq-fifteen" game="Classic" title="The fifteen" open={sec("sq-fifteen")} onToggle={on.sec}>
        {ids.map(function (id) {
          const el = ctx.els[id], x = ctx.xp[id], gs = ctx.gwStats[id] || { starts_last3: 0 }, fl = ctx.flags[id];
          const cls = classify(el, ctx);
          const tagc = cls === "EDGE" ? "tag-e" : cls === "DEAD" ? "tag-d" : cls === "SHARED" ? "tag-s" : "";
          /* first sight (30 Nov 2026): the selling price FPL's own transfer record gives (baked as MC.classic.sell, in £m), so a
             fresh device that seeded its purchase prices from the season start shows the true figure; the seeded one otherwise */
          const bs = props.mc && props.mc.MC && props.mc.MC.classic && props.mc.MC.classic.sell ? props.mc.MC.classic.sell[String(id)] : null;
          const sell = bs && typeof bs.sell === "number" && isFinite(bs.sell) && bs.sell > 0 ? Math.round(bs.sell * 10) : sellPrice(Number(el.now_cost), ctx.purchase[id]);
          return (
            <Row key={id} cols="minmax(0,1fr) 58px">
              <span className="nm">{el.web_name} <span className="dim">{POS_NAME[el.element_type]} {teamOf(ctx, id)}</span></span>
              <span className="rt">{money(el.now_cost)}</span>
              <span className="mini" style={{ gridColumn: "1 / -1" }}>
                <span>sell {money(sell)}</span>
                <span>{gs.starts_last3}/3 starts</span>
                <span>xp1 {one(x.xp1)}</span>
                <span>xp5 {one(x.xp5)}</span>
                <span className={"tag " + tagc}>{cls}</span>
                {fl.flagged ? <span className="tag tag-d">{fl.status}{fl.chance === null ? "" : " " + fl.chance + "%"}</span> : null}
              </span>
            </Row>
          );
        })}
        <div className="dim">EDGE is under a quarter of your rivals owning him, SHARED is seven in ten or more, DEAD is no start in three. <Tier k="model" /> xP · <Tier k="T0" /> prices</div>
      </Section>

      <Section id="sq-price" game="Classic" title="Price watch" open={sec("sq-price")} onToggle={on.sec}>
        {moved.length ? moved.map(function (id) {
          const el = ctx.els[id];
          const d = Number(el.cost_change_event);
          return (
            <Row key={id} cols="minmax(0,1fr) 54px">
              <span className="nm">{el.web_name}</span>
              <span className={"rt " + (d > 0 ? "go" : "out")}>{(d > 0 ? "+" : "") + (d / 10).toFixed(1)}</span>
              <span className="mini" style={{ gridColumn: "1 / -1" }}>
                <span>in {grp(el.transfers_in_event)}</span>
                <span>out {grp(el.transfers_out_event)}</span>
                <span>now {money(el.now_cost)}</span>
              </span>
            </Row>
          );
        }) : <div className="dim">No owned player has moved price this gameweek.</div>}
        <div className="dim">Prices change overnight on net transfers. Selling price is what you paid plus half of any rise. <Tier k="T0" /></div>
      </Section>

      <Section id="sq-confirm" game="Classic" title="Squad check" open={sec("sq-confirm")} onToggle={on.sec}>
        {ctx.block.block ? (
          <div>
            <BlockNote ctx={ctx} onConfirm={props.onConfirm} where="squad" />
            <div className="dim">Two moves were missed by name matching in three gameweeks; that is why this blocks.</div>
          </div>
        ) : (
          <div>
            <KV k="Saved fifteen" v="matches the entry" tone="go" />
            <KV k="Confirmed through" v={"GW" + ctx.state.confirmed_gw} />
            {/* E-245: the week after a Free Hit the squad he owns is the one he went back to, not that week's picks */}
            {ctx.revert ? <KV k={"After the GW" + ctx.revert.from + " Free Hit"} v={"back to the GW" + ctx.revert.to + " fifteen and its bank"} /> : null}
            <div className="dim">Nothing to confirm. The check runs again on every snapshot. <Tier k="T0" /></div>
          </div>
        )}
      </Section>
      <Section id="sq-pitch" game="Classic" title="Pitch view" open={sec("sq-pitch")} onToggle={on.sec}>
        {pitch ? (pitch.ok ? <PitchView game="Classic" caption={pitch.caption} xi={pitch.pitch.xi} subs={pitch.pitch.subs} /> : <div className="dim">{pitch.note}</div>) : null}
      </Section>
      <Section id="sq-asis" game="Classic" title="As is, no transfers" open={sec("sq-asis")} onToggle={on.sec}>
        {(function () {
          const v = sec("sq-asis") ? asIsClassic(ctx, props.mc) : null;
          if (!v) return null;
          const nm = function (i) { return ctx.els[i] ? ctx.els[i].web_name : "#" + i; };
          if (!v.ok) return <div className="dim">No legal eleven from the fifteen as it stands.</div>;
          return (
            <div>
              <KV k={"Starting eleven (" + v.formation + ")"} v={v.xi.map(nm).join(", ")} />
              <KV k="Captain, vice" v={nm(v.cap) + ", " + nm(v.vice)} />
              <KV k="Bench, in order" v={v.bench.map(nm).join(", ") + (v.gk2.length ? "; second keeper " + v.gk2.map(nm).join(", ") : "")} />
              <div className="dim">The fifteen you own today with no transfer, picked by the same rules as the plan (C1 rules 2 and 3). The plan's own eleven is on the Plan tab. <Tier k="model" /></div>
            </div>
          );
        })()}
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ tab: rivals */

/* 15 Oct 2026, the manager: "Make sure that a clear plan exists to win draft and all my mini leagues by the end of gw19".
   rivalsRouteView turns leagueRoute (engine) into the Rivals tab's route: the table, one verdict and a line per league.
   draftRouteView runs the ported engine's own titleRace (every Draft fixture left to the stop, each side's best eleven
   from today's rosters, a normal error of 13.5 a side) and says what first place takes. Neither shows a chance of
   winning: under eight gameweeks of data that number compounds a short edge into false certainty (E4, E-020), so the
   route is told in points, wins and average finishing places. Total: junk gives ok:false with a note. */
function draftRouteParams() { return { draws: DRAFT_ROUTE_DRAWS, seed: DRAFT_ROUTE_SEED }; }
function routeWord(n, sing, many) { const w = n === 1 ? sing : many; return typeof w === "string" ? w : ""; }   // total on junk (mc_full P05/P07): only a word comes back
// total on junk (mc_full P01, P07): only non-empty strings are joined; a non-list is "?" for chips and nothing for names
function strList(a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string" && x !== ""; }) : null; }
function chipList(a) { const xs = strList(a); return xs === null ? "?" : xs.length ? xs.join(" ") : "none"; }
function nameList(a) { const xs = strList(a) || []; return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]; }
function rivalsRouteView(ctx, opts) {
  const v = { ok: false, head: "", rows: [], verdict: "", lines: [], note: "" };
  try {
    const r = leagueRoute(ctx, opts);
    if (!r.ok) { v.note = r.note || "No league to route."; return v; }
    const m = r.mine || {};
    v.head = r.weeksLeft + routeWord(r.weeksLeft, " gameweek", " gameweeks") + " to GW" + r.end + "." +
      (r.planPerWeek !== null ? " The plan of record expects " + one(r.planPerWeek) + " a week to then (a model)" : "") +
      (m.pace !== null && m.pace !== undefined ? (r.planPerWeek !== null ? "; you have averaged " : " You have averaged ") + one(m.pace) : "") +
      (r.gamePace !== null ? " and the game " + one(r.gamePace) : "") + ". You hold " + (m.chipsLeft && m.chipsLeft.length === 4 ? "all four set-1 chips" : chipList(m.chipsLeft) + " of set 1") +
      "; the leaders hold " + r.chipsHeldByLeaders + " of their " + 4 * r.leagues.filter(function (x) { return x.leader && x.leader.chipsLeft; }).length + ".";
    const closeG = [], shortG = [], atPace = [];
    r.leagues.forEach(function (x) {
      const L = x.leader;
      v.rows.push({ k: x.name, gap: !x.started ? "—" : x.gap <= 0 ? "+" + Math.abs(x.gap) : String(x.gap), need: !x.started || !(x.gap > 0) ? "—" : one(x.need),
        pace: L && L.pace !== null ? one(L.pace) : "—", chips: L ? chipList(L.chipsLeft) : "—", lead: x.started && x.gap <= 0, started: x.started });
      if (!x.started || !L) { v.lines.push({ k: x.name, text: "No scores yet in this league, so there is no gap to close." }); return; }
      if (x.gap <= 0) { v.lines.push({ k: x.name, text: "You lead by " + Math.abs(x.gap) + "; the plan's expectation is what keeps it." }); return; }
      if (x.overtakeGw !== null) atPace.push(x.name);
      if (x.overtakeGwAtGame !== null) closeG.push({ n: x.name, gw: x.overtakeGwAtGame }); else if (r.planPerWeek !== null && r.gamePace !== null) shortG.push(x.name);
      v.lines.push({ k: x.name, text: x.gap + " behind with " + r.weeksLeft + " to play: " + one(x.need) + " a week more than the leader." +
        (L.pace !== null ? " The leader has averaged " + one(L.pace) + " (chips spent included; " + chipList(L.chipsLeft) + " left)." : " The leader's season is not in this build's data.") +
        (r.planPerWeek === null ? "" : (L.pace === null ? "" : " At that pace the plan " + (x.overtakeGw !== null ? "overtakes in GW" + x.overtakeGw : "ends " + one(x.shortAtEnd) + " short") + ".") +
          (r.gamePace === null ? "" : " If they fall back to the game's " + one(r.gamePace) + ", it " + (x.overtakeGwAtGame !== null ? "overtakes in GW" + x.overtakeGwAtGame : "still ends " + one(x.shortAtEndAtGame) + " short") + ".")) });
    });
    if (r.planPerWeek !== null) {
      const bits = [];
      bits.push(atPace.length ? "At the leaders' pace so far the plan's expected points alone overtake in " + nameList(atPace) + "." : "At the leaders' pace so far no league closes on expected points alone: they have scored above the plan's rate.");
      if (closeG.length) bits.push("If they fall back to the game's average, the plan takes " + nameList(closeG.map(function (c) { return c.n + " by GW" + c.gw; })) + ".");
      if (shortG.length) bits.push(nameList(shortG) + " need more than expected points: there, a choice level on expected points goes to the player and the captain fewer of that league own (Ownership and Captaincy below), and the chips you still hold are the swing.");
      v.verdict = bits.join(" ");
    }
    v.ok = true;
  } catch (e) { v.ok = false; v.note = "The route could not be read: " + (e && e.message ? e.message : String(e)); }
  return v;
}
function draftRouteView(mc, endGw) {
  const v = { ok: false, end: 0, rows: [], line: "", six: "", method: "", note: "" };
  try {
    const MC = mc && mc.MC, E = mc && mc.E;
    if (!MC || !E || typeof E.titleRace !== "function" || !MC.draft || !Array.isArray(MC.draft.standings) || !Array.isArray(MC.draft.matches)) { v.note = "The Draft league is not in this build's data."; return v; }
    const next = Number(MC.gw && MC.gw.next), me = MC.draft.me;
    const stop = E.CFG && Number(E.CFG.draftEndApi) > 0 ? Number(E.CFG.draftEndApi) : 38;
    const end = Math.min(Number(endGw) > 0 ? Number(endGw) : 19, stop);
    if (!(next >= 1) || next > end) { v.note = "No Draft fixture is left before GW" + end + "."; return v; }
    const race = E.titleRace(next, end, DRAFT_ROUTE_DRAWS, DRAFT_ROUTE_SEED);
    const now = {}; MC.draft.standings.forEach(function (s) { now[s.name] = Number(s.pts) || 0; });
    const mine = race.filter(function (x) { return x.name === me; })[0];
    if (!mine) { v.note = "Your Draft team is not in the league's table."; return v; }
    const others = race.filter(function (x) { return x.name !== me; }).sort(function (a, b) { return b.pts - a.pts; });
    const games = MC.draft.matches.filter(function (m) { return !m.fin && m.gw >= next && m.gw <= end && (m.a === me || m.b === me); });
    const top2 = others.slice(0, 2).map(function (x) { return x.name; });
    const sixes = games.filter(function (m) { return top2.indexOf(m.a === me ? m.b : m.a) >= 0; });
    const target = others.length ? others[0].pts : 0, myNow = now[me] || 0;
    const needW = Math.max(0, Math.ceil((target - myNow) / 3 - 1e-9)), expW = Math.max(0, (mine.pts - myNow) / 3);
    const strongest = others.slice().sort(function (a, b) { return b.strength - a.strength; })[0];
    v.end = end;
    v.rows = race.slice().sort(function (a, b) { return b.pts - a.pts || a.pos - b.pos; }).map(function (x) {
      return { k: x.name, now: String(now[x.name] || 0), exp: one(x.pts), pos: one(x.pos), mine: x.name === me };
    });
    v.line = "First at GW" + end + " takes about " + Math.ceil(target) + " league points, the most any rival is expected to reach (" + others[0].name + "). You have " + myNow +
      // the audit of 30 Nov: the expected figure is the total at the stop (league points held plus those from the matches left),
      // and a target beyond every remaining match is said to be out of reach, never "about 10 wins" from 7
      " and the model expects " + one(mine.pts) + " at GW" + end + ", " + one(mine.pts - myNow) + " of them from your " + games.length + routeWord(games.length, " match", " matches") + ": " +
      (needW > games.length ? "first is out of reach by GW" + end + ", since " + games.length + routeWord(games.length, " win", " wins") + " from " + games.length + " would reach " + (myNow + 3 * games.length) + ". "
        : "about " + needW + routeWord(needW, " win", " wins") + " needed against " + one(expW) + " expected. ") +
      "Your eleven is expected to score " + one(mine.strength) + " a week" + (strongest ? ", " + (mine.strength >= strongest.strength ? "the most in the league (next " + one(strongest.strength) + ")" : "against " + one(strongest.strength) + " for the strongest") : "") +
      ", so the deficit is the table, not the team.";
    v.six = sixes.length ? sixes.length + " of the " + games.length + (sixes.length === 1 ? " is" : " are") + " against the two teams expected to lead (" + sixes.map(function (m) { return "GW" + m.gw + " " + (m.a === me ? m.b : m.a); }).join(", ") +
      "): each is a six-point swing, so those weeks get the strongest eleven and every claim that helps it." : "";
    v.method = "Every Draft fixture to GW" + end + " played " + DRAFT_ROUTE_DRAWS.toLocaleString("en-GB") + " times by the engine, each side's best eleven from today's rosters: a claim or trade changes it. Points, wins and average places, never a chance of winning, until eight gameweeks of data (E4).";
    v.ok = true;
  } catch (e) { v.ok = false; v.note = "The race could not be run: " + (e && e.message ? e.message : String(e)); }
  return v;
}

// Each tab has a single visible planner. Its private data is held in memory
// only. A late response can never replace another opponent's report.
async function readOpponents(token, signal) {
  const headers = { "X-FPL-Preview": "opponents" };
  if (token) headers["X-FPL-Rival"] = token;
  const response = await fetch(token ? "/fpl/scout.json" : "/fpl/opponents.json", {
    headers, signal, mode: "same-origin", credentials: "same-origin", redirect: "error",
    cache: "no-store", referrerPolicy: "no-referrer"
  });
  if (!response.ok || response.status !== 200) throw new Error("No verified report");
  return response.json();
}

// Private rechecks only while the user is looking at the weekly decision.
// A missing feed can still support a dated, no-transfer comparison.
function useWeeklySnapshot(enabled, windowInfo) {
  const [sample, setSample] = React.useState(null);
  const [status, setStatus] = React.useState(enabled ? "Checking the published squad…" : "");
  const [retry, setRetry] = React.useState(0);
  const gw = windowInfo?.gw, end = windowInfo?.deadline;
  React.useEffect(function () {
    if (!enabled || !gw) return;
    let active = true, due = 0, pending = null, expiry = null;
    function offline() {
      if (pending) pending.abort();
      clearTimeout(expiry);
      pending = null;
      due = 0;
      setSample(null);
      setStatus("Offline. Showing a saved lineup.");
    }
    async function refresh() {
      if (!active || document.hidden || pending) return;
      if (navigator.onLine === false) { offline(); return; }
      if (Date.now() < due) return;
      if (Date.now() >= Date.parse(end)) {
        setSample(null);
        setStatus("The deadline has passed.");
        return;
      }
      const request = new AbortController();
      pending = request;
      const timer = setTimeout(() => request.abort(), 25000);
      setStatus("Checking the published squad…");
      try {
        const response = await fetch("/fpl/weekly.json", {
          headers:{"X-FPL-Preview":"weekly"}, mode:"same-origin", referrerPolicy:"no-referrer",
          credentials:"same-origin", redirect:"error", cache:"no-store", signal:request.signal
        });
        const next = response.ok && response.status === 200 ? await response.json() : null;
        if (!active || pending !== request) return;
        if (!weeklySampleValid(next,{gw,deadline:end},Date.now())) throw new Error("No verified squad");
        setSample(next);
        setStatus("");
        due = Date.parse(next.expires);
        clearTimeout(expiry);
        expiry = setTimeout(() => {
          if (!active) return;
          setSample(null);
          due = 0;
          refresh();
        }, Math.max(0,due-Date.now()));
      } catch (error) {
        if (!active || pending !== request) return;
        setSample(null);
        setStatus("Live data unavailable. Showing a saved lineup.");
        due = Date.now()+60000;
      } finally {
        clearTimeout(timer);
        if (pending === request) pending = null;
      }
    }
    refresh();
    const poll = setInterval(refresh,15000);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("online",refresh);
    window.addEventListener("offline",offline);
    return () => {
      active = false;
      if (pending) pending.abort();
      clearTimeout(expiry);
      clearInterval(poll);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("online",refresh);
      window.removeEventListener("offline",offline);
    };
  },[enabled,gw,end,retry]);
  return { sample, status, refresh:() => setRetry(n => n+1) };
}

function ownerWildcard(mc,now) {
  if (!privateEnabled("fpl-weekly")) return null;
  try {
    const note=document.querySelector('meta[name="fpl-reported-wildcard"]')?.content;
    return note ? wildcardReport(mc,JSON.parse(atob(note)),Math.max(Date.now(),now)) : null;
  } catch { return null; }
}

function WeeklyLaunch({mc, now, jump}) {
  const open=weeklyWindow(mc,now);
  if (!open) return null;
  const phase=mc.MC.gw.phases?.find(p=>open.gw>=p.start && open.gw<=p.stop);
  const reported=ownerWildcard(mc,now);
  return <div className="wk-launch">
    <b><small>{(phase?.name || "Gameweek") + " · GW" + open.gw + (reported?" · Wildcard 1 active":"")}</small>{reported ? "Maximise GW"+open.gw+" points" : phase?.start===open.gw && phase.stop===open.gw+4 ? "Maximise "+phase.name+" points" : "Maximise weekly points"}</b>
    <button className="btn-sm" data-weekly="classic" onClick={() => jump("plan-week","plan")}>Classic</button>
    <button className="btn-sm" data-weekly="draft" onClick={() => jump("df-week","draft")}>Draft</button>
  </div>;
}

function WeeklyClaimsPanel({market, baseline, name}) {
  if (!market) return null;
  return <div className="wk-decision" data-testid="weekly-claims">
    <div className="scout-kicker">{market.queued ? "Waiver priority " + market.pick : "Free agents"}</div>
    <strong>{market.queued ? "Submit by " : "Act before "}{sastDate(market.until)} SAST</strong>
    {market.claims.length ? <>
      <ol className="wk-claims">{market.claims.map(row=><li key={row.in}>
        <b>{name(row.in)}</b><strong>{"+"+row.gain.toFixed(2)}</strong>
        <small>{"Drop "+name(row.out)}</small>
        {row.backup ? <small>{"Backup · "+name(row.backup)+" (+"+row.backupGain.toFixed(2)+")"}</small> : null}
      </li>)}</ol>
      <div>{"If all first choices land, "+baseline.net.toFixed(2)+" → "}<strong>{market.net.toFixed(2)} pts</strong></div>
      <div className="dim">Each gain assumes the earlier moves succeed. Use the same drop for a backup. Check your roster after processing.</div>
      <details><summary>XI if all first choices land</summary>
        <p>{market.xi.map(name).join(", ")}</p><p>{"Bench · "+market.bench.map(name).join(", ")}</p>
      </details>
    </> : <p>No eligible swap improves the current XI.</p>}
    <div className="scout-source">{market.count + " eligible targets checked. Only your confirmed roster scores below."}</div>
  </div>;
}

function MonthlyBoard({E, phase, paths, source, report}) {
  const [key, setKey]=React.useState("");
  const [index, setIndex]=React.useState(0);
  if (!phase || typeof phase.name!=="string" || !phase.name.trim() ||
      !Number.isSafeInteger(phase.start) || !Number.isSafeInteger(phase.stop) ||
      phase.start<1 || phase.stop<phase.start || phase.stop>38 ||
      !Array.isArray(paths) || !paths.length || paths.some(p=>!Array.isArray(p?.weeks) ||
        p.weeks.length!==phase.stop-phase.start+1 || p.weeks[0]?.gw!==phase.start)) return null;
  const plan=paths.find(item=>item.key===key)||paths[0];
  const week=plan.weeks[index]||plan.weeks[0];
  const reference=paths.find(p=>p.key==="attack")||paths.reduce((a,b)=>a.total>=b.total?a:b);
  const delta=week.points-reference.weeks[index].points;
  const weeklyBest=Math.max(...paths.map(p=>p.weeks[index].points));
  const chipLabel={wildcard:"Wildcard 1",none:"No chip"};
  const afterWildcard=plan.weeks.slice(1);
  const allowance=Math.max(0,plan.weeks[0].free+afterWildcard.length-5);
  const used=afterWildcard.reduce((sum,w)=>sum+w.changes.length,0);
  const cash=value=>"£"+(value/10).toFixed(1)+"m";
  const fmt=v=>v.toFixed(2);
  const player=i=>E.P[i].n+" ("+E.P[i].t+")";
  const ep=i=>E.ep(E.P[i],week.gw);
  const start=i=>Math.max(...E.parts(E.P[i],week.gw).det.map(x=>x.pStart));
  const recent=i=>[1,2,3].filter(k=>E.P[i].h?.[phase.start-k]?.[5]>0).length;
  const thin=week.xi.concat(week.bench).filter(i=>recent(i)<2 || start(i)<.65);
  const lowCash=Math.min(...plan.weeks.map(w=>w.cash));
  const hold=source.attack.squads.month;
  const fixed=E.squadValue(hold.map(i=>E.P[i]),phase.start,phase.stop,true);
  return <section className="jan" data-testid="monthly-board">
    <div className="jan-hero">
      <div className="scout-kicker">{"GW"+week.gw+" · "+plan.label}</div>
      <div className="jan-total"><strong data-testid="week-score">{fmt(week.points)}</strong> projected points</div>
      <div data-testid="week-comparison">{Math.abs(delta)<.005 ? "Level with the January plan" :
        (delta>0?"+":"")+fmt(delta)+" vs the January plan"}{" in GW"+week.gw}</div>
      <div>{phase.name+" · "}<b data-testid="month-score">{fmt(plan.total)}</b>{" projected across GW"+phase.start+"–"+phase.stop}</div>
      <div className="jan-meta">{"Wildcard 1 only · No hits · "+plan.free+" free transfer"+(plan.free===1?"":"s")+" for GW"+(phase.stop+1)}</div>
    </div>
    <div className="jan-options" role="group" aria-label="January strategies">
      {paths.map(p=><button key={p.key} data-month={p.key} aria-pressed={p===plan} onClick={()=>setKey(p.key)}>
        <span>{p.label}</span><b>{fmt(p.weeks[index].points)}</b>
        <small>{weeklyBest-p.weeks[index].points<.005?"Top this GW":"−"+fmt(weeklyBest-p.weeks[index].points)+" this GW"}</small></button>)}
    </div>
    <div className="dim">{report ? "Free transfers only after GW"+phase.start+" through February. " :
      "Use the expiring Wildcard for GW"+phase.start+". No other chips through February. "}
      {plan.key==="priority" ? "Maximise each gameweek in deadline order. Later weeks break ties." :
        plan.key==="opening" ? "Maximise the opening week, then the remaining January total." :
        plan.key==="bank" ? "Roll every transfer after the Wildcard." :
        plan.key==="retain" ? "Keep Haaland all month." : "Maximise the January total."}
      {" Compare complete plans from GW"+phase.start+". Switching views does not change your squad."}</div>
    <div className="jan-tip" data-testid="ft-reserve">
      <b>{"February target · "+plan.free+" free transfers"}</b>
      <div>{"The Wildcard carries "+plan.weeks[0].free+" into GW"+(phase.start+1)+". Use at most "+allowance+
        (allowance===1?" move":" moves")+" by GW"+phase.stop+". This plan uses "+used+"."}</div>
    </div>
    <div className="jan-weeks" role="group" aria-label="Select gameweek">
      {plan.weeks.map((w,j)=><button key={w.gw} data-month-gw={w.gw} aria-pressed={w===week} onClick={()=>setIndex(j)}>
        <small>{"GW"+w.gw}</small><b>{w.points.toFixed(1)}</b><small>{w.chip==="wildcard"?"WC1":w.changes.length?w.changes.length+" FT":"Roll"}</small></button>)}
    </div>
    <article className="scout-report" aria-live="polite">
      <div className="scout-head"><div className="scout-kicker">{"GW"+week.gw+" · "+chipLabel[week.chip]}</div><b>{fmt(week.points)+" pts"}</b></div>
      <div className="scout-source">{sastDate(week.deadline)+" SAST · "+fmt(week.total)+" cumulative"}</div>
      <h3>{player(week.captain)+" ×2"}</h3>
      <div className="dim">{"Vice · "+player(week.vice)}</div>
      <div className="jan-summary">{week.chip==="wildcard" ?
        report ? "Review the full squad in FPL and check the transfer cost is zero before saving." :
        "Activate Wildcard 1 before confirming these changes. Save all four new chips for confirmed doubles and blanks." :
        week.changes.length ? "Use free transfers only. No chip." : "Roll the free transfer."}</div>
      <dl>
        <div><dt>Transfers</dt><dd>{week.chip==="wildcard" ? week.changes.length+(report?.moves===0 ? " proposed changes" : " changes on Wildcard 1") :
          week.changes.length+" of "+week.free+" free transfers"}{" · "+cash(week.cash)+" left"}</dd></div>
        <div data-testid="ft-balance"><dt>Free transfers</dt>
          <dd>{week.free+" → "+week.nextFree+" for GW"+(week.gw+1)}
            <small>{week.chip==="wildcard" ? "Wildcard moves leave your balance unchanged." :
              week.free===5 && !week.changes.length ? "Already at the five-transfer limit." :
              week.changes.length+" used · 1 added after the deadline"}</small>
          </dd>
        </div>
        {week.changes.length ? <div><dt>Out → in</dt><dd>{week.changes.map(m=><div className="wk-pair" key={m.in}>
          <span>{E.P[m.out].n+" → "}<b>{player(m.in)}</b></span><small>{cash(m.sell)+" → "+cash(m.buy)+" · "+(m.loss<=0?"+":"−")+fmt(Math.abs(m.loss))+" pts"}</small>
        </div>)}</dd></div> : null}
        {[1,2,3,4].map(role=><div key={role}><dt>{["","Goalkeeper","Defence","Midfield","Forwards"][role]}</dt>
          <dd>{week.xi.filter(i=>E.P[i].p===role).map(i=><div className="wk-player" key={i}>
            <span>{player(i)}{i===week.captain?" · C":i===week.vice?" · VC":""}
              <small>{E.parts(E.P[i],week.gw).det.map(d=>d.f.o+" ("+d.f.ha+")").join(" · ")+" · "+Math.round(100*start(i))+"% start"}</small>
            </span><b>{fmt(ep(i))}</b>
          </div>)}</dd></div>)}
        <div><dt>Bench order</dt><dd>{week.bench.map(player).join(", ")}</dd></div>
      </dl>
      {thin.length ? <div className="jan-tip">{"Check minutes for "+thin.map(i=>E.P[i].n).join(", ")+". Fewer than two recent starts or less than 65% projected to start."}</div> : null}
      <div className="scout-source">Individual projections exclude captain multipliers. Transfers are suggestions only.</div>
    </article>
    <details className="jan-calendar" open>
      <summary>All five deadlines and captains</summary>
      {plan.weeks.map((w,j)=><button key={w.gw} onClick={()=>setIndex(j)} aria-pressed={w===week}>
        <span><b>{"GW"+w.gw+" · "+chipLabel[w.chip]}</b><small>{sastDate(w.deadline)+" SAST"}</small></span>
        <span>{E.P[w.captain].n}<small>{fmt(w.points)+" pts"}</small></span></button>)}
    </details>
    <div className="jan-tip">{"Smallest cash buffer · "+cash(lowCash)+". "}Future prices and fitness can change. Recheck the official game before each deadline.</div>
    <details><summary>How the month was scored</summary>
      <p>Each GW ranks complete plans by the earliest difference in weekly points. January ranks by the five-week sum. The transfer figures compare each player’s remaining January points before captaincy. The most you can give up is five points per swap. Only the first Wildcard is used. It preserves your free transfers. Save the full second chip set for the confirmed Double and Blank Gameweek phase after February. Only plans with five free transfers for February qualify. We optimise all five lineups, captains and transfers together. We assume flat prices and preserve original selling discounts until a sale. No hits or extra chips.</p>
      <p>Only unflagged players with a recent start and at least a 50% start estimate in the selected week qualify. The projection excludes automatic substitutions and vice-captain cover.</p>
      <p>{Number.isFinite(fixed)?"The previous fixed Wildcard squad projected "+fmt(fixed)+" across the month with no further transfers or chips.":""} Recheck each deadline. Future lineups are provisional.</p>
    </details>
  </section>;
}

function WeeklyPoints({ctx, mc, game, locked}) {
  const draft = game === "draft", enabled = privateEnabled("fpl-weekly");
  const now = Number(ctx?.now), windowInfo = weeklyWindow(mc, now);
  const [choice, setChoice] = React.useState("");
  const [custom, setCustom] = React.useState(null);
  const [bold, setBold] = React.useState(false);
  const source = useWeeklySnapshot(enabled,windowInfo);
  const current = enabled ? Math.max(now,Date.now()) : now;
  const verified = weeklySampleValid(source.sample,windowInfo,current) ? source.sample : null;
  const checking = source.status.startsWith("Checking");
  const active=React.useMemo(()=>weeklyModel(mc,verified,MCEngine.create),[mc.MC,mc.E,verified]);
  const gw = windowInfo?.gw, model = active.MC, E = active.E;
  const form=active.attack, phase=model.gw.phases?.find(x=>x.start===gw);
  const [weeklyOnly,setWeeklyOnly]=React.useState(false);
  const report=draft ? null : ownerWildcard(mc,current);
  const paths=React.useMemo(()=>draft ? [] : monthlyOptions(active,verified,current,locked),[draft,active,verified,locked,gw]);
  const showMonth=paths.length>0 && !weeklyOnly;
  const benchmark = weeklyBenchmarks(mc,verified,draft,gw);
  const target = custom || benchmark.target;
  const plans = React.useMemo(function () {
    if (showMonth || !gw || (checking && !verified)) return null;
    return weeklyPlans(active,ctx,verified,draft,current,locked);
  }, [ctx, model, E, verified, draft, gw, checking, locked,showMonth]);
  const routes=(plans?.routes || []).filter(r=>!report || r.key==="wc" || r.key==="month");
  const route = routes.find(r => r.key === choice) || routes[0];
  const risk = React.useMemo(function () {
    if (!route) return null;
    return weeklyRisk(E,model.players,gw,route.candidates,{draft,target,captains:plans.caps});
  }, [plans,route,target]);
  const hi = benchmark.best, mine = benchmark.mine;
  const status = source.status || (verified ? "Sources checked " + sastDate(verified.checked) + " SAST" : "Saved squad only");
  const selected = risk && (bold ? risk.upside : risk.primary);
  const alternative = risk && risk.primary !== risk.upside;
  const chosen = selected?.candidate || route?.candidates[0];
  const fixed = v => v.toFixed(1);
  const score = v => v.toFixed(form ? 2 : 1);
  const signed = v => (v > 0.0049 ? "+" : "") + score(v);
  const regular = plans?.routes.find(r => r.key === "moves" || r.key === "hold")?.candidates[0];
  const own = plans?.owned || [];
  const starters = chosen?.xi || [], squad = starters.concat(chosen?.bench || []);
  const ins = squad.filter(n => !own.includes(n));
  const outs = own.filter(n => !squad.includes(n));
  const hold = plans?.routes.find(r => r.key === "hold")?.candidates[0];
  const wildcard = route?.key === "wc" || route?.key === "month";
  const month = form && chosen && !draft ? weeklyMonth(E,gw,form.through,chosen) : null;
  const compare = form && plans?.routes.find(r => r.key===(route?.key==="month"?"wc":"month"));
  const rival = month && compare ? weeklyMonth(E,gw,form.through,compare.candidates[0]) : null;
  const arms = React.useMemo(()=>form && chosen && !draft ? weeklyArmbands(E,gw,chosen,plans.caps) : [],[E,gw,chosen,form,draft,plans]);
  const fixture = id=>E.parts(E.P[id],gw).det.map(f=>f.f.o+" ("+f.f.ha+")").join(" · ");
  const compareWith = wildcard ? regular : hold;
  const outlook = !draft && chosen?.moves && compareWith ? weeklyOutlook(E,gw,chosen,compareWith) : null;
  const reference = wildcard ? "the best plan without a chip" : "holding";
  const name = id => E.P[id].n + " (" + E.P[id].t + ")";
  const ordered = list => list.slice().sort((a,b) => E.P[a].p-E.P[b].p);
  const moveList = list => ordered(list).map(name).join(", ");
  const hitRate = selected && selected.hits != null ? selected.hits + " of " + selected.n.toLocaleString("en-GB") +
    " simulations reached " + target + " points." : "";
  const setTarget = e => {
    e.preventDefault();
    const value = Number(e.currentTarget.elements.goal.value);
    if (Number.isInteger(value) && value >= 1 && value <= 999) setCustom(value);
  };
  return (
    <div className="scout weekly" data-testid="weekly-points">
      {!gw ? <div className="note">No open gameweek in this forecast. Refresh the model before planning changes.</div> : <>
        <div className="scout-head">
          <div><div className="scout-kicker">{form ? showMonth ? "Five gameweeks · No hits" : "GW"+gw+" · Maximise points" : (draft ? "Draft" : "Classic") + " · GW" + gw}</div>
            <h2>{form ? phase.name + (draft ? " · Draft" : " · Classic") : "Maximise weekly points"}</h2></div>
          {enabled ? <button className="btn-sm" onClick={source.refresh} disabled={checking}>Refresh</button> : null}
        </div>
        <div className="scout-source" role="status">{status}</div>
        {report ? <div className="wk-decision" data-testid="owner-wildcard">
          <strong>Wildcard 1 active</strong>
          <div>{"You reported "+report.moves+" confirmed transfers on "+sastDate(report.checked)+" SAST."}</div>
          <div className="dim">{"Changes below are relative to GW"+(report.gw-1)+". Finalise your squad by "+sastDate(report.deadline)+" SAST."}</div>
        </div> : null}
        {paths.length ? <div className="scout-modes" role="group" aria-label="Planning horizon">
          <button data-horizon="month" aria-pressed={showMonth} onClick={()=>setWeeklyOnly(false)}>{phase.name+" by GW"}</button>
          <button data-horizon="week" aria-pressed={!showMonth} onClick={()=>setWeeklyOnly(true)}>{"GW"+gw+" analysis"}</button>
        </div> : form && !draft ? <div className="note note-w">The full month could not be verified. Only the weekly comparison is available.</div> : null}
        {!draft && !showMonth && form ? <div className="jan-tip">Single-week comparison only. It does not apply the five-point player limit or check future transfers. Use the verified gameweek plan for moves.</div> : null}
        {showMonth ? <MonthlyBoard E={E} phase={phase} paths={paths} source={verified} report={report} /> : null}
        {draft && form && model.draft.league.redraft?.at && !model.draft.league.redraft.done ? <div className="jan-tip">{"Draft resets for GW"+model.draft.league.redraft.fromGw+". Redraft is scheduled for "+sastDate(model.draft.league.redraft.at)+" SAST. Recheck the new roster before projecting later weeks."}</div> : null}
        {plans?.reason ? <div className="note note-w">{plans.reason}</div> :
          report && plans && !route ? <div className="note note-w">The Wildcard squad needs a fresh check. Reconnect and refresh before making changes.</div> : null}
        {chosen ? <>
          {draft ? (plans.market ? <WeeklyClaimsPanel market={plans.market} baseline={hold} name={name} /> :
            form ? <div className="note">The market is closed or unverified. Refresh after the waiver run.</div> : null) : form ? <div className="wk-decision" data-testid="weekly-direction">
            <div className="scout-kicker">{wildcard ? "Wildcard · " + (route.key==="month"?"Whole month":"This week") : route.label}</div>
            <strong>{name(chosen.captain) + " captain · " + name(chosen.vice) + " vice"}</strong>
            <div>{chosen.moves + " transfers · no hit · £" + fixed((plans.budget-chosen.cost)/10) + "m left"}</div>
            {wildcard ? <div className="dim">{(report ? "Your Wildcard" : "Confirm the Wildcard is active before making these moves. It")+" expires at the GW"+verified.classic.wildcardEnd+" deadline on "+sastDate(plans.deadline)+" SAST. Check prices and team news first."}</div> : null}
          </div> : null}
          {routes.length > 1 ? <div className="wk-routes" role="group" aria-label="Compare strategies">
            {routes.map((r,i) => <button key={r.key} data-route={r.key} aria-pressed={r === route}
              onClick={() => {setChoice(r.key); setBold(false);}}>
              <span>{r.label}</span><b>{score(r.candidates[0].net)}</b><small>{r.key==="month" || r.key==="wc"?"Wildcard":r.key==="moves"?"No chip":"Current XI"}{!i?" · Best":""}</small>
            </button>)}
          </div> : null}
          <div className="dim">{draft ? "Best XI from this roster. No captain bonus." :
            form ? "Ranked by projected points this week, after transfer costs." :
            verified ? "Ranked by projected net points after transfer costs." :
            "Last saved fifteen. Live prices and squad checks are required for transfer comparisons."}</div>
          {alternative ? <div className="scout-modes" role="group" aria-label="Scoring approach">
            <button aria-pressed={!bold} onClick={() => setBold(false)}>Highest projection</button>
            <button aria-pressed={bold} onClick={() => setBold(true)}>Higher upside</button>
          </div> : null}
          <article className="scout-report wk-main">
            <div className="scout-head">
              <span className="scout-kicker">{alternative && bold ? "Higher upside" : route.label}</span>
              <span className="dim">{sastDate(plans.deadline) + " SAST"}</span>
            </div>
            <div className="wk-score"><strong>{score(chosen.net)}</strong> projected net points</div>
            {!draft && hold && route.key !== "hold" ? <div className="scout-summary">{signed(chosen.net-hold.net) + " vs holding"}</div> : null}
            {selected ? <>
              <div className="wk-band" aria-label="Simulated net score percentiles">
                {[[10,"Low",selected.p10],[50,"Median",selected.p50],[90,"High",selected.p90],[99,"Top 1%",selected.p99]].map(([pct,label,value]) =>
                  <div key={pct}><span>{label}</span><b>{value}</b><small>{"P"+pct}</small></div>)}
              </div>
              <div className="dim">{"The top 1% starts at the 99th percentile in these simulations."}</div>
              {alternative ? <div className="wk-trade">{signed(risk.upside.p99-risk.primary.p99) + " at P99 and " +
                signed(risk.upside.candidate.net-risk.primary.candidate.net) + " projected points with the higher-upside option."}</div> :
                <div className="dim">No separate option improved the high-end result in the second simulation.</div>}
            </> : <div className="dim">The scoring range could not be verified.</div>}
            {month ? <div className="wk-decision" data-testid="month-totals">
              <b>{phase.name + " · " + month.total.toFixed(2) + " projected pts"}</b>
              <div className="wk-series">{month.weeks.map(w=><div key={w.gw}><small>{"GW"+w.gw}</small><b>{fixed(w.points)}</b></div>)}</div>
              {rival ? <p>{signed(chosen.net-rival.weeks[0].points)+" this week, "+signed(month.total-rival.total)+" over "+phase.name+" vs the "+(compare.key==="month"?"month-first":"week-first")+" Wildcard."}</p> : null}
              <details><summary>Captain plan for the month</summary>
                {month.weeks.map(w=><div key={w.gw}>{"GW"+w.gw+" · "+name(w.captain)+" · "+w.points.toFixed(2)}</div>)}
                <p>No more transfers or chips. Later fixtures and lineups can change.</p>
              </details>
            </div> : null}
            {arms.length ? <details data-testid="weekly-armbands">
              <summary>Captain upside and second opinion</summary>
              <table className="wk-arms"><thead><tr><th>Player</th><th>Model</th><th>Solio</th><th>10+</th><th>15+</th></tr></thead>
                <tbody>{arms.map(a=><tr key={a.id}><td>{E.P[a.id].n}</td><td>{a.net.toFixed(2)}</td>
                  <td>{form.second?.points[a.id]?.toFixed(2) || "—"}</td>
                  <td>{fixed(a.ten*100)+"%"}</td><td>{fixed(a.fifteen*100)+"%"}</td></tr>)}</tbody></table>
              <p>Before doubling. The last two columns show the chance of reaching 10 or 15 points in 16,384 simulated matches. The first row is your selected captain.</p>
              {form.second ? <p>{"Solio Analytics checked "+sastDate(form.second.at)+" SAST. A dash means no matching projection."}</p> : null}
            </details> : null}
            {wildcard && !form && !report ? <div className="note note-w">{regular ? signed(chosen.net-regular.net) + " this week vs " + reference + ". " : ""}
              {"This Wildcard expires at the GW" + verified.classic.wildcardEnd + " deadline. These moves assume the Wildcard is active. Check the longer-term cost before deciding."}</div> : null}
            {outlook ? <details className="wk-outlook">
              <summary>{"GW" + gw + "–" + outlook.end + " · " + signed(outlook.gain) + " projected points vs " + reference}</summary>
              <p>Both squads stay unchanged after this week. The saved model picks a new XI and attacking captain each week. No further transfers or chips.</p>
              <dl>{outlook.changes.map((gain,i)=><div key={i}><dt>{"GW" + (gw+i)}</dt><dd>{signed(gain)}</dd></div>)}</dl>
            </details> : null}
            <dl>
              {!draft ? <>
                <div><dt>Captain</dt><dd><b>{name(chosen.captain)}</b>{" · " + fixed(2*E.ep(E.P[chosen.captain],gw)) + " with armband"}</dd></div>
                <div><dt>Vice-captain</dt><dd>{name(chosen.vice)}</dd></div>
                {verified ? <div><dt>Budget</dt><dd>{"£" + fixed((plans.budget-chosen.cost)/10) + "m left · " +
                  (wildcard ? "Wildcard" : Number.isInteger(plans.free) ? plans.free + " free transfers" : "Free transfers unverified")}</dd></div> : null}
                <div><dt>Moves</dt><dd>{chosen.moves + " transfers · " + chosen.hit + " points deducted"}</dd></div>
                {ins.length && form ? <div><dt>Changes</dt><dd>
                  {ordered(outs).map((out,i)=>{
                    const incoming=ordered(ins)[i];
                    const left=plans.details.get(out).cost, right=plans.details.get(incoming).cost;
                    return <div className="wk-pair" key={out}><span>{E.P[out].n+" → "}<b>{E.P[incoming].n}</b></span>
                      <small>{"£"+fixed(left/10)+"m → £"+fixed(right/10)+"m"}</small></div>;
                  })}
                  <small>Matched by position. Confirm all moves together and use your actual sale prices.</small>
                </dd></div> : ins.length ? <><div><dt>Out</dt><dd>{moveList(outs)}</dd></div><div><dt>In</dt><dd>{moveList(ins)}</dd></div></> : null}
              </> : null}
              {[1,2,3,4].map(role => <div key={role}>
                <dt>{["","Goalkeeper","Defence","Midfield","Forwards"][role]}</dt>
                <dd>{starters.filter(id => E.P[id].p === role).map(id =>
                  <div key={id} className="wk-player"><span>{name(id)}
                    {form ? <small>{fixture(id)+" · "+Math.round(100*plans.details.get(id).pStart)+"% start"}</small> : null}</span><b>{fixed(E.ep(E.P[id],gw))}</b></div>)}</dd>
              </div>)}
              <div><dt>Bench order</dt><dd>{chosen.bench.map(name).join(", ")}</dd></div>
            </dl>
            <div className="dim">{draft ? "Player projections use the common scoring model. Recheck waivers and your roster before lock." :
              "Player figures exclude the captain multiplier. Check your selling prices, transfers and injury news before acting."}</div>
          </article>
          {hi ? <div className="wk-target">
            <div className="scout-kicker">{"Target · " + target + " points"}</div>
            <div>{(draft ? "Draft league high " : "Official FPL high ") + hi.pts + " in GW" + hi.gw +
              " across " + benchmark.count + " completed weeks this season."}</div>
            {mine ? <div className="dim">{"Your best net score " + mine.pts + " in GW" + mine.gw + "."}</div> : null}
            <form key={target} onSubmit={setTarget}>
              <input aria-label="Target points" type="number" name="goal" inputMode="numeric" required min="1" max="999" step="1" defaultValue={target} />
              <button type="submit">Set target</button>
              {custom ? <button type="button" onClick={() => setCustom(null)}>Reset</button> : null}
            </form>
            {hitRate ? <div role="status" className="wk-hits">{hitRate}</div> : null}
            {selected?.hits === 0 ? <div className="dim">Rare scores can fall outside the sample.</div> : null}
          </div> : null}
          <details>
            <summary>How the scores were compared</summary>
            <p>Projected points include expected minutes. The range uses shared match outcomes and automatic substitutions. {draft ?
              "The Draft comparison changes starters and bench order only." :
              report ? "Only Wildcard squads are shown. The comparison uses the last public squad and current price checks." :
              form ? "Classic tests a hold and up to two free transfers. The Wildcard compares the strongest weekly squad with a month-long squad, keeping the designated forward and requiring three recent starts and a 75% start projection for buys. The live check rejects unaffordable or flagged lineups. No points chips are counted." :
              "Classic adds the captain bonus, with vice cover in simulations. The ordinary search considers up to two transfers. The separate Wildcard search is approximate. Points chips are excluded."}</p>
            {risk ? <p>{risk.count + " shortlisted options for this strategy. The upside check ranks the 99th percentile first, then the 90th. A separate set of 4,096 simulations checks the result. Penalty events, own goals and dismissals are omitted."}</p> : null}
            <p>Standings do not affect the ranking. A target measures how often a score was reached. The model cannot predict an all-time record or a guaranteed win.</p>
          </details>
        </> : null}
        <div className="scout-source">{"Forecast " + sastDate(model.asOf) + " SAST." +
          (form ? " Form through GW"+(gw-1)+". Team news assumptions from "+sastDate(model.intel.asOf)+" SAST." : "") +
          (verified ? " Official FPL inputs as of " + sastDate(verified.asOf) + " SAST. Recheck due by " + sastDate(verified.expires) + " SAST." : "") +
          (draft ? " Draft highs use saved league results." : " Private changes after the latest lock are unknown.")}</div>
      </>}
    </div>
  );
}

function useOpponentBoard(live, enabled) {
  const [board, setBoard] = React.useState(null);
  const [status, setStatus] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  const event = live.next_event, deadline = (live.events || []).find(e => e.id === event + 1)?.deadline_time;
  React.useEffect(function () {
    if (!enabled) return;
    let alive = true, controller = null, due = 0, expiry;
    function offline() {
      if (controller) controller.abort();
      controller = null;
      due = 0;
      clearTimeout(expiry);
      setBoard(null);
      setStatus("Offline");
    }
    async function check() {
      if (!alive || document.hidden || controller) return;
      if (navigator.onLine === false) { offline(); return; }
      if (Date.now() < due) return;
      if (!(Date.now() < Date.parse(deadline))) {
        setBoard(null);
        setStatus("Waiting for the next model");
        return;
      }
      const request = new AbortController();
      controller = request;
      const stop = setTimeout(() => request.abort(), 42000);
      setStatus("Checking competitions…");
      try {
        const data = await readOpponents(null, request.signal);
        if (!alive || controller !== request) return;
        const t = Date.now(), stamp = Date.parse(data.checked);
        if (data.event !== event || data.gw !== event + 1 || data.deadline !== deadline ||
            !(t < Date.parse(deadline) && stamp <= t + 60000 && t - stamp < 900000) ||
            !Array.isArray(data.leagues) || !data.leagues.every(l => l && Array.isArray(l.standings)) ||
            !Array.isArray(data.flagged) || !data.tokens) throw new Error("Invalid window");
        due = Math.min(stamp + 900000, Date.parse(deadline), Date.parse(data.expires));
        if (!(due > t)) throw new Error("Expired report");
        clearTimeout(expiry);
        expiry = setTimeout(() => {
          if (!alive) return;
          setBoard(null);
          due = 0;
          check();
        }, Math.max(0, due - Date.now()));
        setBoard(data);
        setStatus("");
      } catch (e) {
        if (!alive || controller !== request) return;
        setBoard(null);
        setStatus("Live check unavailable");
        due = Date.now() + 60000;
      } finally {
        clearTimeout(stop);
        if (controller === request) controller = null;
      }
    }
    check();
    const tick = setInterval(check, 10000);
    window.addEventListener("offline", offline);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      alive = false;
      if (controller) controller.abort();
      clearInterval(tick);
      clearTimeout(expiry);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [enabled, event, deadline, retry]);
  return { board, status, refresh: () => setRetry(n => n + 1) };
}

function useOpponentDetail(token, event) {
  const [state, set] = React.useState(null);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(function () {
    if (!token) return;
    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    set(null);
    // Allow arrow keys and text search to settle before opening a report.
    const start = setTimeout(async function () {
      try {
        const value = await readOpponents(token, controller.signal);
        if (value.event !== event || value.picks?.event !== event || value.old?.event !== event - 1 ||
            !Array.isArray(value.picks.picks) || value.picks.picks.length !== 15) throw new Error("Wrong week");
        if (alive) set({token, value});
      } catch (e) {
        if (alive) set({token, value: null});
      } finally { clearTimeout(timer); }
    }, 240);
    return () => { alive = false; clearTimeout(start); clearTimeout(timer); controller.abort(); };
  }, [token, event, retry]);
  const match = token && state?.token === token;
  return { detail: match ? state.value : null, pending: !!token && !match, retry: () => setRetry(n => n + 1) };
}

function OpponentPanel({ctx, initial}) {
  const live = ctx.live, me = live.entry?.id;
  const [mode, setMode] = React.useState(initial === "draft" ? "draft" : "classic");
  const [groupKey, setGroupKey] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [key, setKey] = React.useState("");
  const enabled = privateEnabled("fpl-opponents");
  const source = useOpponentBoard(live, enabled);
  const now = Math.max(ctx.now || 0, Date.now());
  const board = source.board && now < Date.parse(source.board.deadline) && now < Date.parse(source.board.expires) &&
    now - Date.parse(source.board.checked) < 900000 ? source.board : null;
  const next = (live.events || []).find(e => Date.parse(e.deadline_time) > now);
  const gw = board?.gw || next?.id || live.next_event;
  const active = next && gw <= live.next_event + 1;
  const outlook = React.useMemo(function () {
    const map = new Map(), flagged = new Set(board?.flagged || []);
    const teams = new Map((live.teams || []).map(t => [t.id, t.short_name]));
    if (active) for (const el of live.elements || []) {
      const ev = xpEvent(el, ctx, gw);
      map.set(el.id, { name: el.web_name, club: teams.get(el.team), pos: el.element_type, ev, draftEv: ev,
        fit: ev > 0 && !flagInfo(el).flagged && !flagged.has(el.id) });
    }
    return map;
  }, [ctx, board, gw, active]);
  const extra = { ...board, gw, now };
  const fixtures = mode === "cups" || mode === "h2h" ? knockoutOpponentPlans(live, extra, outlook) : null;
  const hasTables = !!board?.leagues.length;
  const classic = mode === "classic";
  const groups = classic ? (hasTables ? board.leagues : live.leagues || []).map(l => ({
    key: String(l.id), label: l.name, table: l, rows: l.standings.filter(t => t.entry !== me).map(t =>
      ({ key: String(t.entry), label: t.entry_name || "Unnamed team", rank: t.rank }))
  })) : mode === "draft" ? draftOpponentPlans(live, extra, outlook).groups :
    mode === "pools" ? poolOpponentPlans(live, extra, outlook).groups : fixtures[mode];
  const group = groups.find(g => g.key === groupKey) || groups[0];
  const rows = group?.rows || [];
  const needle = query.trim().toLowerCase();
  const found = needle ? rows.filter(r => r.label.toLowerCase().includes(needle) ||
    (r.rank && "#" + r.rank === (needle.startsWith("#") ? needle : "#" + needle))) : rows;
  const index = Math.max(0, found.findIndex(r => r.key === key));
  const current = found[index];
  const token = mode !== "draft" && current && board?.tokens[current.key];
  const {detail, pending, retry} = useOpponentDetail(token, board?.event);
  let row = current, about = group?.about;
  if (current && mode !== "draft" && /^[1-9][0-9]*$/.test(current.key)) {
    const id = Number(current.key);
    const table = group.table;
    // Compute squad analysis only for the visible team. The other leagues
    // supply labels and ranks, even when a league has thousands of members.
    const pair = table ? {...table, standings: table.standings.filter(t => t.entry === me || t.entry === id)}
      : {id: 1, standings: [{entry:me}, {entry:id, entry_name:current.label}]};
    const rivals = detail ? {[id]:detail.old} : live.rivals;
    const report = classicOpponentPlans({...live, leagues:[pair], rivals},
      {...extra, rivals:detail ? {[id]:detail.picks} : {}}, outlook).groups[0];
    const intel = report?.rows[0];
    if (classic) {
      row = intel;
      about = report?.about;
    } else if (intel && (detail || live.rivals?.[id])) {
      row = {...current, facts: current.facts.concat(intel.facts),
        actions: current.actions.concat(current.tag === "Next" ? intel.actions.slice(1) : [])};
    }
  }
  function reset(k) { setGroupKey(k); setQuery(""); setKey(""); }
  const date = iso => sastDate(iso) ? sastDate(iso) + " SAST" : "time unknown";
  const shown = board && (classic ? hasTables : mode === "draft" ? board.draft : mode === "pools" ? false : board.fixtures);
  const stamp = shown ? "Checked " + date(board.checked) : fixtures ? "" : "Saved " + date(live.fetched_at);
  const progress = board && classic ? board.leagues.length + " of " + board.expected + " tables verified" : "";
  const partial = board && hasTables && classic && board.leagues.length < board.expected;
  const warnings = fixtures ? (board?.fixtures?.coverage || []).filter(s => /incomplete|unavailable/i.test(s)) : [];
  const draws = mode === "cups" && fixtures?.pendingCups;
  const label = r => (r.rank ? "#" + r.rank + " · " : "") + r.label;
  return (
    <section className="scout" data-testid="scout" aria-label="Opponent planner">
      <div className="scout-head">
        <div><div className="scout-kicker">{active ? "GW" + gw + " · MATCHUPS" : "COMPETITIONS"}</div><h2>Team comparison</h2></div>
        {enabled ? <button className="btn-sm" onClick={source.refresh} disabled={source.status.startsWith("Checking")}>Refresh</button> : null}
      </div>
      <div className="scout-modes" role="group" aria-label="Competition type">
        {[["classic","Classic"],["draft","Draft"],["h2h","H2H"],["pools","Pools"],["cups","Cups"]].map(([k, name]) =>
          <button key={k} data-testid={"scout-" + k} aria-pressed={mode === k} onClick={() => { setMode(k); reset(""); }}>{name}</button>)}
      </div>
      <div className="scout-source" role="status" data-testid="scout-source">
        {[source.status, stamp, progress, board && shown ? "Refresh by " + date(board.expires) : ""].filter(Boolean).join(" · ")}
      </div>
      {board && !shown && (mode === "draft" || classic) ? <div className="note note-w">Current {classic ? "tables" : "rosters"} unavailable. Showing the saved snapshot.</div> : null}
      {partial ? <div className="note note-w">Some league pages could not be verified together. Only complete tables are listed.</div> : null}
      {warnings.length ? <div className="note note-w">{warnings.join(" ")}</div> : null}
      {group ? <>
        <label className="scout-label">Competition
          <select data-testid="scout-group" value={group.key} onChange={e => reset(e.target.value)}>
            {groups.map((g,i) => <option key={i} value={g.key}>{g.label + " (" + g.rows.length + ")"}</option>)}
          </select>
        </label>
        <div className="dim">{[about, group.table?.at ? "Standings " + date(group.table.at) : ""].filter(Boolean).join(" · ")}</div>
        {rows.length > 1 ? <label className="scout-label">Find a team
          <input type="search" placeholder="Team name or #rank" value={query} maxLength={90}
            onChange={e => {setQuery(e.target.value); setKey("");}} data-testid="scout-search" />
        </label> : null}
        {row ? <>
          <div className="scout-step">
            <button aria-label="Previous team" onClick={() => { if (index > 0) setKey(found[index-1].key); }}>‹</button>
            <select data-testid="scout-team" aria-label="Opponent" value={row.key} onChange={e => setKey(e.target.value)}>
              {found.map((r,i) => <option key={i} value={r.key}>{label(r)}</option>)}
            </select>
            <button aria-label="Next team" onClick={() => { if (index + 1 < found.length) setKey(found[index+1].key); }}>›</button>
          </div>
          <article data-testid="scout-report" className="scout-report">
            <div className="scout-head">
              <span className="scout-kicker">{row.tag}</span><span className="dim">{index+1} of {found.length}</span>
            </div>
            <h3>{row.label}</h3>
            <div className="scout-summary">{row.summary}</div>
            <ol>{row.actions.map((text,i) => <li key={i}>{text}</li>)}</ol>
            {token ? <div className="scout-source" data-testid="scout-detail" role="status">
              {pending ? "Checking published picks…" : detail ? "Picks checked " + date(detail.checked) :
                <>Latest picks unavailable. <button className="btn-sm" onClick={retry}>Retry</button></>}
            </div> : null}
            <dl>{row.facts.map(([name,value],i) => <div key={i}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
          </article>
        </> : <p role="status">No matching opponents. Clear the search or choose another competition.</p>}
      </> : <p>{source.status.startsWith("Checking") ? "Looking up fixtures…" : fixtures && !board?.fixtures ?
        "Open the private preview online to check published fixtures." : "No confirmed opponents for this competition."}</p>}
      {draws?.length ? <details><summary>Awaiting a draw · {draws.length}</summary><ul>{draws.map((s,i) => <li key={i}>{s}</li>)}</ul></details> : null}
      <div className="scout-source">{"Saved model " + date(live.fetched_at) + ". " +
        (mode === "draft" ? "Draft estimates use Classic projections without captain bonuses. " : "") +
        (board ? "Player flags checked " + date(board.asOf) + ". " : "") +
        "Future picks are unknown. Check team news before acting."}</div>
    </section>
  );
}

function TabRivals(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, plan = props.plan;
  const sec = function (id) { return openOf(ui, "rivals", id); };
  const me = ctx.live.entry ? Number(ctx.live.entry.id) : 0;
  /* Audit F-03: when the solved plan stands on the landing card, the rival checks read the plan of record (its fifteen,
     its buys, its captain and vice), so this tab and the landing never name two captains. Otherwise the app's own
     plan stands, as on the landing. */
  const lv = landingPlanView(props.mc, ctx, { locked: !!(ui.reveals || {})["wc-lock"], overrides: overrideCount(ctx) });
  const solvedW = lv.state === "solved" && props.mc && props.mc.PLAN && props.mc.PLAN.plan ? props.mc.PLAN.plan.weeks[0] : null;
  const rp = solvedW ? { solved: true, capId: lv.capId, viceId: lv.viceId, ids: lv.squadIds,
    buys: (Array.isArray(solvedW.in) ? solvedW.in : []).filter(function (id) { return !!ctx.els[id]; }) } : null;
  const buys = (rp ? rp.buys : plan.kind === "wildcard" ? plan.ids.filter(function (id) { return ctx.squadIds.indexOf(id) < 0; }) : (plan.tp ? plan.tp.moves.map(function (m) { return m.in; }) : [])).slice(0, rp ? 15 : 8);
  const capId = rp ? rp.capId : plan.capId, viceId = rp ? rp.viceId : plan.viceId;
  const simId = props.simLeague || (ctx.leagues[0] ? ctx.leagues[0].id : 0);
  const simIds = rp ? (rp.ids.length === 15 ? rp.ids : null) : plan.kind === "wildcard" && plan.ids.length === 15 ? plan.ids : null;
  const sim = sec("rv-sim") ? mcLeague(ctx, simId, { iters: 300, ids: simIds, capId: capId, viceId: viceId }) : null;
  // the route reads the plan of record's weekly rate only when that plan stands on the landing card (its hash is this data's)
  const PLW = solvedW && props.mc.PLAN.plan && Array.isArray(props.mc.PLAN.plan.weeks) ? props.mc.PLAN.plan.weeks.filter(function (w) { return w && isFinite(Number(w.epNet)); }) : [];
  const dv = sec("rv-december") ? decemberView(props.mc) : { ok: false, rows: [] };
  const route = sec("rv-route") ? rivalsRouteView(ctx, { end: PLW.length ? PLW[PLW.length - 1].gw : 19, planPerWeek: PLW.length ? PLW.reduce(function (a, w) { return a + Number(w.epNet); }, 0) / PLW.length : null }) : null;
  return (
    <div>
      <Section id="rv-scout" title="Opponent planner" open={sec("rv-scout")} onToggle={on.sec}>
        <OpponentPanel ctx={ctx} initial="classic" />
      </Section>
      <Section id="rv-december" game="Classic" title={(dv.ok ? dv.month : "The month") + ": who wins each league" + (dv.ok ? " (" + dv.whole + ")" : "")} open={sec("rv-december")} onToggle={on.sec}>
        {!dv.ok ? <div className="note" data-testid="rv-december-none">The month's race is made with each build; this build does not carry one for the plan on the landing card.</div> : (
          <div data-testid="rv-december">
            <div className="dim" data-testid="rv-december-lead">{dv.lead +
              (dv.cal ? " The chances mark your plan down for its record and widen every side's spread; ranges under How sure." : " Chances are as drawn, not calibrated: read them as optimistic.")}</div>
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 52px 52px">
                <span>League and main rival</span><span className="rt">They hold</span><span className="rt">They use chips</span>
              </Row>
              {dv.rows.map(function (r) {
                const tone = function (v) { return v === null ? "dim" : v >= 50 ? "go" : v >= 25 ? "" : "out"; };
                const hv = dv.cal ? r.heldCal.p : r.held, cv = dv.cal ? r.chipsCal.p : r.chips;
                return (
                  <Row key={"dec-" + r.id} cols="minmax(0,1fr) 52px 52px">
                    <span className="nmw">{r.name}<span className="nms">{"Rival to beat: " + r.rival + (r.rivalMean === null ? "" : ", about " + r.rivalMean) + (r.unread ? "; " + r.unread + (r.unread === 1 ? " rival" : " rivals") + " not read" : "")}</span></span>
                    <span className={"rt " + tone(hv)} data-testid="rv-december-held">{hv === null ? "—" : hv + "%"}</span>
                    <span className={"rt " + tone(cv)} data-testid="rv-december-chips">{cv === null ? "—" : cv + "%"}</span>
                  </Row>
                );
              })}
            </div>
            <div className="note">Each figure is your chance of the most points in that league over these weeks. Nobody can guarantee first: the right-hand column is the honest one, because rivals will play chips and make transfers.</div>
            {dv.cal ? (
              <Reveal id="rv-december-sure" label="How sure are these chances" open={!!ui.reveals["rv-december-sure"]} onToggle={on.rev}>
                <div data-testid="rv-december-sure">
                  {dv.calBasis ? <div data-testid="rv-december-basis">{dv.calBasis}</div> : null}
                  <div className="dim">{"Range: the chance across the likely eight in ten of that judgment. As drawn: the simulation's own figure, your plan scoring its full forecast." +
                    (dv.per4 ? " A 4% change in the level moves a \u2018they hold\u2019 chance by about " + (dv.per4.lo === dv.per4.hi ? dv.per4.lo : dv.per4.lo + " to " + dv.per4.hi) + " percentage points." : "")}</div>
                  {dv.rows.map(function (r) {
                    return <div key={"sure-" + r.id} data-testid="rv-december-sure-row">{r.name + ": they hold " + r.heldCal.p + "% (range " + r.heldCal.lo + " to " + r.heldCal.hi + "%, as drawn " + r.held + "%); they use chips " + r.chipsCal.p + "% (" + r.chipsCal.lo + " to " + r.chipsCal.hi + "%, as drawn " + r.chips + "%)."}</div>;
                  })}
                  <div className="dim">{"Limits: one month, " + dv.rows.length + " leagues that share players, and a judgment for the level, so these are adjusted figures, not yet tested ones. None has been scored; the forecast ledger scores them when the month's table closes."}</div>
                </div>
              </Reveal>
            ) : null}
            <Reveal id="rv-december-how" label="What moves these odds" open={!!ui.reveals["rv-december-how"]} onToggle={on.rev}>
              <div data-testid="rv-december-how">
                <div>{dv.chipsNote}</div>
                {dv.rows.map(function (r) {
                  return <div key={"lev-" + r.id}>{r.name + ": captain " + r.cap + (r.diffs.length ? "; your players few of them own: " + r.diffs.join(", ") : "") + "."}</div>;
                })}
                <div data-testid="rv-december-lever">{dv.lever}</div>
              </div>
            </Reveal>
          </div>
        )}
      </Section>

      {(function () {
        const fv = forecastView(props.mc, "classic");
        return fv.ok ? (
          <Section id="rv-forecast" game="Classic" title="Where you finish: GW19 and GW38 (forecast)" open={sec("rv-forecast")} onToggle={on.sec}>
            {sec("rv-forecast") ? <ForecastBlock fv={fv} testid="rv-forecast" /> : null}
          </Section>
        ) : null;
      })()}
      <Section id="rv-table" game="Classic" title="The six leagues" open={sec("rv-table")} onToggle={on.sec}>
        <div className="tbl">
          <Row head cols="minmax(0,1fr) 34px 40px 46px">
            <span>League</span><span className="rt">Size</span><span className="rt">Rank</span><span className="rt">Gap</span>
          </Row>
          {ctx.leagues.map(function (L) {
            const st = L.standings || [];
            const first = st[0] ? Number(st[0].total) : 0;
            const mine = st.filter(function (r) { return Number(r.entry) === me; })[0];
            /* Audit F-09: a league whose table has not started (rank 0, every total 0) has no rank, no gap and no move.
               1 Dec 2026: a table FPL is recalculating reads the same way (a team joined: place 0, every total 0), but the
               league had a place last gameweek, so the row names it as that and never as "no scores yet". */
            const unstarted = !Number(mine ? mine.rank : L.rank) || (st.length > 0 && st.every(function (r) { return !Number(r.total); }));
            const recalc = unstarted && Number(L.last_rank) > 0;
            const gap = mine && !unstarted ? first - Number(mine.total) : null;
            const dir = !unstarted && mine && Number(L.last_rank) ? Number(L.last_rank) - Number(mine.rank || L.rank) : 0;
            return (
              <Row key={L.id} cols="minmax(0,1fr) 34px 40px 46px">
                <span className="nm">{L.name}{unstarted ? <span className="dim">{recalc ? " · recalculating" : " · no scores yet"}</span> : null}</span>
                <span className="rt dim">{L.size}</span>
                <span className={"rt " + (dir > 0 ? "go" : dir < 0 ? "out" : "dim")}>{unstarted ? "—" : mine ? mine.rank : L.rank}</span>
                <span className="rt dim">{gap === null ? "—" : gap}</span>
              </Row>
            );
          })}
        </div>
        {(function () {
          const re = ctx.leagues.filter(function (L) {
            const st = L.standings || [], mine = st.filter(function (r) { return Number(r.entry) === me; })[0];
            return (!Number(mine ? mine.rank : L.rank) || (st.length > 0 && st.every(function (r) { return !Number(r.total); }))) && Number(L.last_rank) > 0;
          });
          return re.length ? (
            <div className="note note-w" data-testid="rv-table-recalc">{"FPL is recalculating " + (re.length === 1 ? "this table, so it shows" : "these tables, so they show") + " no place or gap until it has finished: " +
              re.map(function (L) { return L.name + " (you were " + (ordinalOf(L.last_rank) || "placed") + " after the last gameweek)"; }).join(", ") + "."}</div>
          ) : null;
        })()}
        <div className="dim">Gap is points behind the leader. Rank colour is the move since last gameweek. <Tier k="T0" /> standings</div>
      </Section>

      <Section id="rv-route" game="Classic" title="Route to first by GW19" open={sec("rv-route")} onToggle={on.sec}>
        {route && route.ok ? (
          <div data-testid="rv-route">
            <div className="dim" data-testid="rv-route-head">{route.head}</div>
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 36px 40px 44px">
                <span>League</span><span className="rt">Gap</span><span className="rt">Need</span><span className="rt">Pace</span>
              </Row>
              {route.rows.map(function (x) {
                return (
                  <Row key={x.k} cols="minmax(0,1fr) 36px 40px 44px">
                    <span className="nmw">{x.k}<span className="nms">{x.started ? "Leader's chips: " + x.chips : "No scores yet"}</span></span>
                    <span className={"rt " + (x.lead ? "go" : "")}>{x.gap}</span><span className="rt">{x.need}</span><span className="rt dim">{x.pace}</span>
                  </Row>
                );
              })}
            </div>
            {route.verdict ? <div className="note" data-testid="rv-route-verdict">{route.verdict}</div> : null}
            <Reveal id="rv-route-each" label="League by league" open={!!(ui.reveals || {})["rv-route-each"]} onToggle={on.rev}>
              {route.lines.map(function (l) { return <div key={l.k} className="dim" data-testid="rv-route-line"><b>{l.k}.</b> {l.text}</div>; })}
            </Reveal>
            <div className="dim">Need is the gap shared over the weeks left; Pace is the leader's points a week so far, net of hits; their chips are set 1, usable to GW19. <Tier k="T0" /> standings and histories · <Tier k="model" /> the plan's rate</div>
          </div>
        ) : <div className="dim">{route ? route.note : ""}</div>}
      </Section>

      <Section id="rv-own" game="Classic" title="Ownership of your fifteen" open={sec("rv-own")} onToggle={on.sec}>
        {ctx.squadIds.slice().sort(function (a, b) { return rivalOwnMax(b, ctx).max - rivalOwnMax(a, ctx).max; }).map(function (id) {
          const r = rivalOwnMax(id, ctx), cls = classify(ctx.els[id], ctx);
          const tagc = cls === "EDGE" ? "tag-e" : cls === "DEAD" ? "tag-d" : cls === "SHARED" ? "tag-s" : "";
          return (
            <Row key={id} cols="minmax(0,1fr) 48px 72px">
              <span className="nm">{nameOf(ctx, id)}</span>
              <span className="rt">{pc(r.max)}</span>
              <span className={"rt tag " + tagc}>{cls}</span>
            </Row>
          );
        })}
        <div className="dim">The highest share across your six leagues. <Tier k="T0" /> rival picks</div>
      </Section>

      <Section id="rv-buys" game="Classic" title="Convergence on the buys" open={sec("rv-buys")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="rv-buys">
        {buys.length ? buys.map(function (id) {
          const c = convergenceRisk(id, ctx);
          return (
            <Row key={id} cols="minmax(0,1fr) 52px 56px">
              <span className="nm">{nameOf(ctx, id)}</span>
              <span className="rt">{pc(c.max)}</span>
              <span className={"rt " + (c.risk ? "out" : "go")}>{c.risk ? "converge" : "clear"}</span>
            </Row>
          );
        }) : <div className="dim">No incoming player this week.</div>}
        <div className="dim">A buy owned by six in ten rivals or more is excluded: it cannot win a mini-league, it can only lose it. <Tier k="model" /></div>
        </Guard>
      </Section>

      <Section id="rv-cap" game="Classic" title="Captaincy against rivals" open={sec("rv-cap")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="rv-cap">
        {capId ? (
          <div>
            <KV k="Your captain" v={nameOf(ctx, capId)} />
            {ctx.leagues.map(function (L) {
              const share = (ctx.capShare[L.id] || {})[capId] || 0;
              return (
                <Row key={L.id} cols="minmax(0,1fr) 50px">
                  <span className="nm">{L.name}</span>
                  <span className={"rt " + (share >= 0.5 ? "out" : "go")}>{pc(share)}</span>
                </Row>
              );
            })}
            <div className="dim">A captain nobody else has is where a mini-league is won. <Tier k="T0" /> rival captains</div>
          </div>
        ) : <div className="dim">No captain is set.</div>}
        </Guard>
      </Section>

      <Section id="rv-sim" game="Classic" title="Simulation" open={sec("rv-sim")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="rv-sim">
        <select className="inp" data-testid="sim-league" value={String(simId)} aria-label="League to simulate"
          onChange={function (e) { props.onSimLeague(Number(e.target.value)); }}>
          {ctx.leagues.map(function (L) { return <option key={L.id} value={String(L.id)}>{L.name}</option>; })}
        </select>
        {sim && sim.medianRank === null ? (
          <div className="dim">{sim.note}</div>
        ) : sim ? (
          <div>
            <KV k="Rank now" v={sim.currentRank === null ? "—" : sim.currentRank} />
            <KV k="Median rank after the gameweek" v={one(sim.medianRank)} tone={sim.direction === "up" ? "go" : sim.direction === "down" ? "out" : ""} />
            <KV k="Band, one in ten either way" v={one(sim.rankBand[0]) + " to " + one(sim.rankBand[1])} />
            <KV k="Rivals simulated" v={sim.rivalsSimulated + " of " + sim.entries} />
            <div className="note">{sim.pWinNote}</div>
            <div className="dim">{simIds ? (rp ? "The solved plan's fifteen is simulated, with its captain, not the one you own today. " : "The app's own wildcard fifteen is simulated, not the one you own today. ") : ""}{sim.note} <Tier k="model" /> Monte Carlo</div>
          </div>
        ) : null}
        </Guard>
      </Section>
      <Section id="rv-survivor" game="Classic" title="Survivor league" open={sec("rv-survivor")} onToggle={on.sec}>
        {(function () {
          if (!sec("rv-survivor")) return null;
          /* 4 Dec 2026: while the current gameweek is still being played (its event not finished), its lowest score is not
             settled: the panel counts eliminations to the gameweek before it, and says this week's line is provisional. */
          const pv = survivorProvisional(ctx.live, me);
          const sv = survivorView(ctx.live, me, Number(ctx.live.next_event), solvedW ? Number(solvedW.epNet) : NaN, pv.settledTo);
          if (!sv) return null;
          if (!sv.ok) return <div className="dim">Champions League Survivor (lowest score after hits goes out each week from GW{SURVIVOR.from}). Its standings arrive with the next refresh. <Tier k="model" /></div>;
          const bt = sv.backtest || {};
          return (
            <div>
              <KV k="Still in" v={sv.alive + " of " + sv.total} />
              <KV k="You" v={sv.meAlive ? "alive" : "out"} tone={sv.meAlive ? "go" : "out"} />
              {pv.text ? <div className="note" data-testid="rv-survivor-provisional">{pv.text}</div> : null}
              <KV k={"Next week's risk" + (Number(ctx.live.next_event) < sv.from ? " (no eliminations before GW" + sv.from + ")" : "")} v={sv.band ? sv.band : "—"} tone={sv.band === "high" ? "out" : ""} />
              <div className="dim">A model, not a promise: your planned score against each alive rival's own form, shown as a band (low under 5%, high over 15%). Checked on the weeks played: Brier {bt.brier === null || bt.brier === undefined ? "—" : bt.brier.toFixed(3)} against {bt.naive === null || bt.naive === undefined ? "—" : bt.naive.toFixed(3)} for a flat guess, over {bt.weeks || 0} weeks; too few to steer anything. Ties: {sv.ties}. <Tier k="model" /></div>
            </div>
          );
        })()}
      </Section>
    </div>
  );
}

/* 4 Dec 2026: the survivor league while a gameweek is being played. settledTo is the last gameweek whose lowest score is
   settled (the current one once its event is finished, else the one before it); text is the one provisional line for the
   current gameweek, said only while it is unfinished and from the league's first elimination week, and never words anyone
   as out for it. */
function survivorProvisional(live, me) {
  const out = { settledTo: 0, live: false, text: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    if (!isO(live)) return out;
    const cur = Math.round(Number(live.current_event));
    if (!(cur >= 1 && cur <= 38)) return out;
    out.settledTo = cur;
    const ev = (Array.isArray(live.events) ? live.events : []).filter(function (e) { return isO(e) && Number(e.id) === cur; })[0];
    if (!ev || ev.finished === true) return out;
    out.live = true; out.settledTo = cur - 1;
    const from = isO(SURVIVOR) && Number(SURVIVOR.from) > 0 ? Number(SURVIVOR.from) : 1;
    if (cur < from || !isO(live.survivor) || !Array.isArray(live.survivor.members) || !live.survivor.members.length) return out;
    const full = survivorReplay(live.survivor.members, cur, from);
    const low = (Array.isArray(full.out) ? full.out : []).filter(function (o) { return o && o.gw === cur; });
    const mine = low.some(function (o) { return Number(o.entry) === Number(me); });
    out.text = "GW" + cur + " is still being played, so its line is provisional until the gameweek is finished: " +
      (low.length ? "on the scores so far " + low.length + (low.length === 1 ? " manager is" : " managers are") + " on the lowest score" + (mine ? ", you among them." : ", not you.")
        : "on the scores so far nobody is alone on the lowest score.");
    return out;
  } catch (e) { return { settledTo: 0, live: false, text: "" }; }
}

/* ------------------------------------------------------------------ tab: draft */

/* The written claims, checked against the snapshot: is the player out really out,
   is the player in really startable, and what is the gain in expected points. */
function checkClaims(claims, ctx, roster) {
  const own = {}; (Array.isArray(roster) ? roster : []).forEach(function (c) { own[c] = true; });
  return (Array.isArray(claims) ? claims : []).filter(function (c) { return c && typeof c === "object"; }).map(function (c, i) {
    const rOut = draftEl(c.out, ctx), rIn = draftEl(c.in, ctx);
    const evOut = draftEV(rOut, ctx), evIn = draftEV(rIn, ctx);
    const forced = !!rOut && (rOut.status !== "a" || evOut.starts_last3 === 0);
    const issues = [];
    if (!rOut) issues.push("player out not in the snapshot");
    if (!rIn) issues.push("player in not in the snapshot");
    if (rOut && !own[c.out]) issues.push("not on the saved roster");
    if (rIn && own[c.in]) issues.push("already on the roster");
    if (rIn && evIn.starts_last3 < 3) issues.push("incoming has " + evIn.starts_last3 + " of 3 starts");
    return {
      key: "claim-" + i, written: i + 1,
      outName: rOut ? rOut.web_name : codeName(ctx, c.out), inName: rIn ? rIn.web_name : codeName(ctx, c.in),
      gain: evIn.ev - evOut.ev, forced: forced, issues: issues, why: c.why || ""
    };
  }).sort(function (a, b) { return (b.forced - a.forced) || (b.gain - a.gain); })
    .map(function (c, i) { c.priority = i + 1; return c; });
}

/* ------------------------------------------------------------------ v110 §5 D3 · the Draft tab, ported

   The kit's vDraft, claimSheetHtml, draftPlanHtml, contestHtml and tradesHtml (the kit's ui.js 199–279), as data
   for TabDraft to draw. They read the ported engine and its blocks, props.mc = { MC, PLAN, PRE, E }:
   · the claims sheet is PRE.claims, built at build time by buildClaimSheet (fpl/CLAUDE.md Part N2: lodging order,
     backups for the same drop, flagged players held back, gains measured to the Draft horizon);
   · the waiver order is E.waiverOrder(), read from waiver_pick and never re-derived from the table (N2);
   · the Draft horizon is MC.draft.league.redraft, the unfinished draft's first gameweek minus one (N2, §7.12);
   · "how to get him" is E.howToGet, phase-aware: before waivers settle every unowned player is a claim (§7.4);
   · every trade and every claim is position for position (§7.3); a pair that is not is never shown;
   · everything here is Draft, and nothing is added to, netted against or compared with a Classic figure (§1.1);
   · every figure is read from the blocks or the engine when the panel draws, never typed (§1.7).
   Both helpers are total: junk in any slot returns an empty answer, never a throw. */

/* The Draft full assault (pipeline/draft_assault.cjs, folded into PRE by precompute.cjs; the manager's ask of 30 Nov 2026:
   "best possible draft squad for a full on assault to score the maximum points", free agents with trade asks apart). Shown
   only on this plan's PRE (one hash) and while no match price is typed on the Odds tab (it was worked on the built-in
   prices). Draft only: never added to a Classic figure (N3). */
/* 11 Dec 2026 (page review finding 1): the next-run claims the Draft assault collapsed (pipeline/draft_assault.cjs, best.collapsed):
   a claim the weekly plan would drop in the very week it lands, before he plays, for a free agent who scores more that week (the
   manager's rule, each gameweek's points first). The claims sheet, the landing's count, the checklist and Part M leave each one
   out and say why. Only a block built for the app's next gameweek, on this plan, counts. Total on junk: [] when anything is off. */
function draftCollapsedOf(mc) {
  const out = [];
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || !isO(mc.MC) || !isO(mc.MC.gw) || typeof mc.PRE.hash !== "string" || mc.PRE.hash !== mc.PLAN.hash) return out;
    const A = mc.PRE.draftAssault;
    if (!isO(A) || A.ok !== true || !isO(A.best) || !Array.isArray(A.best.collapsed) || Number(A.gw) !== Number(mc.MC.gw.next)) return out;
    A.best.collapsed.forEach(function (c) {
      if (!isO(c) || !fin(c.add) || !fin(c.drop) || !fin(c.gw) || !fin(c.by) || c.add === c.by) return;
      const ins = isO(c.instead) && fin(c.instead.add) && fin(c.instead.drop) ? { add: c.instead.add, drop: c.instead.drop, how: typeof c.instead.how === "string" ? c.instead.how : "" } : null;
      out.push({ add: c.add, drop: c.drop, gw: c.gw, by: c.by, byHow: typeof c.byHow === "string" ? c.byHow : "", instead: ins });
    });
  } catch (e) { return []; }
  return out;
}
/* 11 Dec 2026 (page review finding 2): the Draft "Quick check" panel is the app's older five-week engine. It carries the note the
   Classic quick panels carry (the instruction is elsewhere; this is a second opinion; where it disagrees, the instruction stands),
   and it never words its rows as signings while the claims sheet says nothing is to be signed. dv is draftTabView's output,
   wvPassed whether the week's waivers have run. Total on junk: the plain note. */
function draftQuickHead(dv, wvPassed) {
  const out = { head: "", scope: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const C = isO(dv) && isO(dv.claims) ? dv.claims : {};
    const st = typeof C.state === "string" ? C.state : "";
    const signN = Array.isArray(C.signLines) ? C.signLines.length : 0, nextN = Array.isArray(C.nextLines) ? C.nextLines.length : 0;
    const settledSheet = st === "signnow" || st === "nextonly", nothing = settledSheet && (!signN || !!C.signClosed), shown = settledSheet || st === "sheet" || st === "none";
    out.head = shown ? "The claims sheet above is the instruction" + (nothing ? ": it has nothing to sign now" + (nextN ? " and " + nextN + (nextN === 1 ? " claim" : " claims") + " for the next waiver run" : "") : "") +
      ". What follows is the app's older five-week engine, a second opinion; where it disagrees, the sheet stands." : "";
    out.scope = wvPassed === true
      ? (nothing ? "Waivers have settled. These rows are the older engine's swaps, not signings: the sheet above has nothing to sign now, so none of them is to be made."
        : settledSheet ? "Waivers have settled. Sign only what the sheet above lists; these rows are the older engine's view of the same free agents, and the next rebuild re-checks them."
        : "Waivers have settled, so these rows are signings now, if the player is still free; the next rebuild re-checks them.")
      : "A quick search on the app's own five-week engine. Where it differs from the claims sheet above, lodge the sheet: it is measured to the re-draft and checked against the rivals' claims.";
  } catch (e) { return { head: "", scope: "A quick search on the app's own five-week engine." }; }
  return out;
}
function draftAssaultView(mc, now, overrides) {
  const out = { ok: false, stale: false, note: "", processed: false, tonight: "", tonightDue: "", place: "", weekLine: "", xiWeeks: [], horizons: [], fifteen: [], moves: [], interim: [], held: [], xiNow: "", weekly: [], rivalOut: [], values: null, h2h: [], wins: null, race: null, trades: [], month: "", gw: 0, end: 0, dEnd: 0, model: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
    const sgn = function (x) { return (x >= 0 ? "+" : "−") + f1(Math.abs(x)); };
    const pc = function (x) { return fin(x) ? Math.round(x * 100) + "%" : "—"; };
    if (!isO(mc) || !isO(mc.PRE) || !isO(mc.PLAN) || !isO(mc.E) || !isO(mc.E.P) || !isO(mc.MC) || !isO(mc.MC.gw) || !isO(mc.MC.draft)) { out.note = "The full assault is made with each build; this build does not carry one."; return out; }
    if (typeof mc.PRE.hash !== "string" || mc.PRE.hash !== mc.PLAN.hash) { out.stale = true; out.note = "The full assault in this build was worked out for another plan, so it is hidden until the next rebuild."; return out; }
    const A = mc.PRE.draftAssault;
    if (!isO(A) || A.ok !== true || !isO(A.best) || !Array.isArray(A.best.roster)) { out.note = "The full assault is made with each build; this build does not carry one" + (isO(A) && typeof A.why === "string" ? " (" + A.why + ")" : "") + "."; return out; }
    if (fin(overrides) && overrides > 0) { out.note = "The full assault was worked on the built-in match prices, and " + overrides + (overrides === 1 ? " match price is" : " match prices are") + " typed on the Odds tab, so it is hidden until that is undone."; return out; }
    // the clock (the review of 30 Nov): the assault is a snapshot of one waiver phase, so it steps aside, with its own note,
    // once that phase is over: built for another gameweek; built before the run and the run's time has passed; built after
    // the run and the deadline has passed. The claims sheet below says what still applies.
    const nextGw = Number(mc.MC.gw.next), evs = isO(mc.MC.draft.events) ? mc.MC.draft.events : {}, ev = isO(evs[String(A.gw)]) ? evs[String(A.gw)] : {};
    const tNow = fin(now) ? now : NaN, wvMs = typeof ev.wv === "string" ? Date.parse(ev.wv) : NaN, dlMs = typeof ev.dl === "string" ? Date.parse(ev.dl) : NaN;
    const hide = function (why) { out.stale = true; out.note = why + ", so it is hidden until the next rebuild; the claims sheet below says what still applies."; return out; };
    if (Number(A.gw) !== nextGw) return hide("The full assault in this build was made for GW" + A.gw + " and the app is on GW" + nextGw);
    if (A.waiversProcessed !== true && isFinite(wvMs) && isFinite(tNow) && tNow >= wvMs) {
      out.stale = true;
      out.note = "Draft waivers for GW" + A.gw + " settled " + sastDate(ev.wv) + " SAST, and this full assault was worked out before them, so it is hidden until the next rebuild re-plans from the settled rosters. Check on the Draft site what landed, then sign any free agent still worth it before the GW" + A.gw + " deadline" + (typeof ev.dl === "string" ? ", " + sastDate(ev.dl) + " SAST" : "") + ".";
      return out;
    }
    if (A.waiversProcessed === true && isFinite(dlMs) && isFinite(tNow) && tNow >= dlMs) return hide("The GW" + A.gw + " deadline passed " + sastDate(ev.dl) + " SAST, and this full assault was worked out for that week");
    const P = mc.E.P, nm = function (id) { return isO(P[id]) && typeof P[id].n === "string" ? P[id].n : "?"; };
    const POS = { 1: "GK", 2: "DEF", 3: "MID", 4: "FWD" };
    out.gw = A.gw; out.end = A.monthEnd; out.dEnd = A.dEnd; out.month = typeof A.month === "string" ? A.month : "";
    out.processed = A.waiversProcessed === true;
    // the place: before the run, the run's own order; after it, the next run's place as a range until the gameweek
    // before it is played (E-205), never today's pick
    const pl = A.place;
    out.place = !isO(pl) || !fin(pl.min) || !fin(pl.max) || !fin(pl.of) || pl.min < 1 ? ""
      : !out.processed ? "You are " + ordinalOf(pl.min) + " of " + pl.of + " in the waiver order."
      : "Your place at the GW" + pl.run + " run: " + (pl.min === pl.max ? ordinalOf(pl.min) : ordinalOf(pl.min) + " to " + ordinalOf(pl.max)) + " of " + pl.of + (pl.min === pl.max ? "." : ", set by the table after GW" + pl.after + ".");
    // tonight's step: the claims sheet's own instruction and due time (the landing reads the same)
    const dcv = draftClaimsView(mc, now, fin(overrides) ? overrides : 0);
    out.signState = dcv.state === "signnow"; out.tonight = dcv.act || dcv.line || ""; out.tonightDue = dcv.due ? sastDate(dcv.due) : "";
    /* page review finding 5 (11 Dec 2026): after the run with nothing to sign, the step is the next run's, and the panel says nothing
       is signed this gameweek rather than writing "with the signings" over a roster that has none */
    out.noSign = out.processed && (dcv.state === "signnow" || dcv.state === "nextonly") && !(dcv.state === "signnow" && dcv.count > 0);
    out.stepHead = out.processed ? (out.noSign && dcv.nextCount ? "1. Next waiver run" : "1. Now") : "1. Next";   // E-263: the run can be days away, so never "tonight"
    out.noSignLine = out.noSign ? "Nothing to sign for GW" + A.gw + "." : "";
    if (out.noSign && out.tonightDue) out.tonight = out.tonight.replace(/, before the waiver run [^.]*\.$/, ".");   // the heading carries the run's time
    // the best fifteen, by position, each name labelled keep / claim / sign
    // each change tagged by how and when it is made: a claim at tonight's run, a signing now, or a claim at the next run
    const tagOf = function (m) { return m.when === "sign" ? "sign" : m.when === "next" ? "GW" + m.from + " run" : "claim"; };
    const mv = {}; (A.best.moves || []).forEach(function (m) { if (isO(m)) mv[m.add] = m; });
    // page review finding 5: when every change waits for the next run, the list is the fifteen after that run, so it is titled so
    const mvOk = (A.best.moves || []).filter(function (m) { return isO(m) && P[m.add] && P[m.drop]; });
    out.afterRun = mvOk.length && mvOk.every(function (m) { return m.when === "next"; }) && fin(mvOk[0].from) && mvOk.every(function (m) { return m.from === mvOk[0].from; }) ? mvOk[0].from : 0;
    out.moves = (A.best.moves || []).filter(function (m) { return isO(m) && P[m.add] && P[m.drop]; }).map(function (m) {
      return { add: nm(m.add), drop: nm(m.drop), tag: tagOf(m), land: fin(m.land) ? pc(m.land) : "" };
    });
    [1, 2, 3, 4].forEach(function (k) {
      const ids = A.best.roster.filter(function (id) { return isO(P[id]) && P[id].p === k; });
      out.fifteen.push({ pos: POS[k], names: ids.map(function (id) { return { n: nm(id), tag: mv[id] ? tagOf(mv[id]) : "" }; }) });
    });
    // a signing the next run swaps out again is in the plan for the weeks before that run only (the sheet's own "until")
    const inEnd = new Set(A.best.roster);
    // grouped by the run that swaps them out, so the run is named once (E-219: the week-first sheet keeps more of them)
    const byRun = {}, runOrder = [];
    (A.best.moves || []).filter(function (m) { return isO(m) && P[m.add] && P[m.drop] && !inEnd.has(m.add); }).forEach(function (m) {
      const nx = (A.best.moves || []).filter(function (x) { return isO(x) && x.drop === m.add; })[0], k = nx && fin(nx.from) ? String(nx.from) : "";
      if (!byRun[k]) { byRun[k] = []; runOrder.push(k); }
      byRun[k].push(nm(m.add) + " (" + tagOf(m) + ") for " + nm(m.drop));
    });
    out.interim = runOrder.map(function (k) { return (k ? "until the GW" + k + " run: " : "") + byRun[k].join("; "); });
    out.held = (Array.isArray(A.best.held) ? A.best.held : []).filter(function (h) { return isO(h) && P[h.add]; }).map(function (h) {
      return nm(h.add) + (P[h.drop] ? " for " + nm(h.drop) : "") + " (" + (typeof h.status === "string" ? h.status : "?") + (fin(h.chance) ? " " + h.chance + "%" : "") + ")";
    });
    out.rivalOut = (Array.isArray(A.rivalTaken) ? A.rivalTaken : []).filter(function (id) { return P[id]; }).map(nm);
    // the weekly signings, then the values (Draft points, each week's best eleven)
    out.weekly = (A.weekly || []).filter(isO).map(function (w) {
      // this week's line comes after tonight's claims, so it is an instant signing once they settle; later weeks go in as a
      // claim before that week's waivers or as a signing straight after them (the note under the list says so)
      const lead = w.gw !== A.gw ? "" : out.processed ? "sign now: " : "claim below the claims above, or sign after the waivers if still free: ";
      // each gain is measured over the look-ahead the plan kept (the review of 30 Nov), so the window is printed with it
      const L = fin(A.lookahead) && A.lookahead >= 1 ? A.lookahead : 1, hiW = Math.min(fin(A.dEnd) ? A.dEnd : w.gw, w.gw + L - 1);
      const win = hiW > w.gw ? " over GW" + w.gw + "–" + hiW : " in GW" + w.gw;
      const own = w.gw === A.gw ? (out.processed ? "the sign-now part above, nothing more this week" : "the claims above, nothing more this week") : "hold";
      return { gw: w.gw, text: Array.isArray(w.moves) && w.moves.length ? lead + w.moves.map(function (m) { return nm(m.add) + " for " + nm(m.drop) + " (" + sgn(m.gain) + win + ")"; }).join("; ") : own };
    });
    if (isO(A.values) && isO(A.values.month) && isO(A.values.toRedraft)) out.values = A.values;
    out.h2h = (A.h2h || []).filter(function (h) { return isO(h) && h.ok; }).map(function (h) { return { gw: h.gw, opp: String(h.opp || ""), now: pc(h.winNow), after: pc(h.winAssault) }; });
    out.wins = fin(A.winsNow) && fin(A.winsAssault) ? { now: A.winsNow, after: A.winsAssault } : null;
    out.race = isO(A.race) ? A.race : null;
    out.trades = (A.trades || []).filter(function (t) { return isO(t) && P[t.get] && P[t.give]; }).map(function (t) { return nm(t.get) + " from " + t.rival + " for " + nm(t.give) + " (" + sgn(t.mine) + " for you, " + sgn(t.theirs) + " for them, Draft points to GW" + A.dEnd + (fin(t.from) && t.from > A.gw ? " from GW" + t.from : "") + ")"; });
    out.tradesFlagged = fin(A.tradesFlagged) ? A.tradesFlagged : 0;
    out.model = typeof A.note === "string" ? A.note : "";
    out.lookahead = fin(A.lookahead) ? A.lookahead : null;
    const X0 = isO(A.xiNow) && Array.isArray(A.xiNow.xi) && A.xiNow.xi.length === 11 && A.xiNow.xi.every(function (id) { return P[id]; }) ? A.xiNow : null;
    // E-219: this gameweek with the signings, from the build's weekNow block (points of each week's best eleven, and the paired
    // win chance against this week's opponent)
    const W = isO(A.weekNow) ? A.weekNow : null;
    out.weekLine = W && fin(W.ptsHeld) && fin(W.ptsNow) && Number(W.gw) === Number(A.gw)
      ? (out.noSign && Math.abs(W.ptsHeld - W.ptsNow) < 0.05 ? "GW" + W.gw + ", nothing signed: " + f1(W.ptsNow) + " Draft points as is" : "GW" + W.gw + " with the signings: " + f1(W.ptsHeld) + " Draft points (" + f1(W.ptsNow) + " as is)") +
        (fin(W.winNow) && fin(W.winHeld) && typeof W.opp === "string" ? ", win chance as drawn " + pc(W.winNow) + " \u2192 " + pc(W.winHeld) + " against " + W.opp : "") + "." : "";
    // every gameweek to the re-draft (the manager's ask of 30 Nov 2026): the best eleven and the bench order of that week's
    // roster in the plan (A.rosterAt, so the sign-now lines and every later planned move count), by M.bestXI; Draft has no captain
    // each horizon alone (the manager's ask of 30 Nov 2026): as is, the plan, the most that window alone reaches, and what that
    // best gives up on the other two; the action rule stays this gameweek first
    out.horizons = [];
    if (isO(A.horizons) && Array.isArray(A.horizons.rows)) {
      const labOf = {}; A.horizons.rows.forEach(function (r) { if (isO(r)) labOf[r.key] = r.key === "week" ? "GW" + r.b : r.key === "redraft" ? "GW" + r.b : String(r.label || "").split(" ")[0]; });
      out.horizons = A.horizons.rows.filter(function (r) { return isO(r) && fin(r.asIs) && fin(r.plan) && fin(r.best) && isO(r.cost); }).map(function (r) {
        return { key: r.key, label: String(r.label || ""), asIs: f1(r.asIs), plan: f1(r.plan), best: f1(r.best), fromPlan: r.bestFrom === "plan",
          cost: Object.keys(r.cost).filter(function (k) { return fin(r.cost[k]); }).map(function (k) { return (labOf[k] || k) + " " + sgn(r.cost[k]); }).join(" · ") };
      });
    }
    out.xiWeeks = [];
    if (isO(A.rosterAt) && typeof mc.E.bestXI === "function") {
      for (let g = Number(A.gw); g <= Number(A.dEnd); g++) {
        const ids = Array.isArray(A.rosterAt[g]) ? A.rosterAt[g] : Array.isArray(A.end) ? A.end : null;
        const sq = ids ? ids.map(function (id) { return P[id]; }).filter(Boolean) : [];
        const bx = sq.length === 15 ? mc.E.bestXI(sq, g) : null;
        if (!bx) continue;
        const bo = bx.bench.concat(bx.benchGk ? [bx.benchGk] : []);
        out.xiWeeks.push({ gw: g, xi: bx.xi.map(function (p) { return p.id; }), bench: bo.map(function (p) { return p.id; }),
          text: "GW" + g + ": eleven " + bx.xi.map(function (p) { return p.n; }).join(", ") + "; bench in order " + bo.map(function (p) { return p.n + (p.p === 1 ? " (GK)" : ""); }).join(", ") });
      }
    }
    out.xiNow = X0 ? "GW" + X0.gw + " eleven with the fifteen: " + X0.xi.map(nm).join(", ") + (Array.isArray(X0.bench) && X0.bench.length ? "; bench in order " + X0.bench.filter(function (id) { return P[id] && P[id].p !== 1; }).concat(X0.bench.filter(function (id) { return P[id] && P[id].p === 1; }))
      .map(function (id) { return nm(id) + (P[id].p === 1 ? " (GK)" : ""); }).join(", ") : "") + "." : "";   // E-219: the outfield bench in order, then the keeper
    out.ok = true;
  } catch (e) { out.ok = false; out.note = "The full assault could not be read from this build."; }
  return out;
}

/* What df-claims, df-solved and df-trades show. now is the clock in ms (ctx.now); overrides is how many match prices
   the manager has typed on the Odds tab (state.market). The claims sheet, the solved roster and the trades were all
   worked out on the built-in prices, so any override hides them behind one note each; the waiver paragraph and the
   horizon do not depend on prices and stay. */
function draftTabView(mc, now, overrides) {
  const QUICK = " The app's own claim search below still works.";
  const view = {
    game: "draft", league: "", horizon: "", toHz: "the horizon", phase: "",
    claims: { state: "absent", note: "The Draft claims sheet is not in this build's data, so there is nothing to lodge from here until the next rebuild." + QUICK,
      head: "", why: "", lines: [], strip: [], stress: "", held: "", orderings: [], orderEnd: "", rivals: [], activity: "", runs: "",
      signHead: "", signLines: [], weekGw: "", nextGw: "", signEmpty: "", signClosed: "", nextHead: "", nextLines: [], nextEmpty: "", nextAt: "", nextIso: "", nextCount: 0, gainAll: null, collapsed: [] },
    solved: { state: "absent", note: "The best Draft roster is not solved for this data, so this panel stays empty until the next rebuild.", head: "", pairs: [], ifTaken: "", before: "" },
    trades: { state: "absent", note: "The Draft trade search is not in this build's data, so this panel stays empty until the next rebuild.", both: [], ask: [], more: "", when: "" }
  };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f0 = function (x) { const v = Number(x); return isFinite(v) ? String(Math.round(v)) : "—"; };
    const f1 = function (x) { const v = Number(x); return isFinite(v) ? (Math.round(v * 10) / 10).toFixed(1) : "—"; };
    const sgn = function (x) { const v = Number(x); return isFinite(v) ? (v >= 0 ? "+" : "−") + f1(Math.abs(v)) : "—"; };
    const pctS = function (x) { const v = Number(x); return isFinite(v) ? Math.round(Math.max(0, Math.min(1, v)) * 100) + "%" : "—"; };
    const ord = function (n) { const m = n % 100, s = m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"; return n + s; };
    const txt = function (s) { return typeof s === "string" && s.length > 0 && s.length < 200 ? s : ""; };
    // SAST is UTC+2 all year; the day and the date are written out, because a waiver run can be a week away.
    const sastDay = function (iso) {
      const t = typeof iso === "string" ? Date.parse(iso) : NaN;
      if (!isFinite(t)) return "";
      const d = new Date(t + 2 * 3600000);
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return days[d.getUTCDay()] + " " + d.getUTCDate() + " " + mons[d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.E) || !isO(mc.MC.draft) || !isO(mc.MC.gw)) return view;
    const MC = mc.MC, E = mc.E, D = MC.draft, P = isO(E.P) ? E.P : {}, POS = isO(E.POS) ? E.POS : {};
    const PLAN = isO(mc.PLAN) ? mc.PLAN : {}, PRE = isO(mc.PRE) ? mc.PRE : {};
    const pl = function (id) { const p = P[id]; return isO(p) && typeof p.n === "string" && [1, 2, 3, 4].indexOf(p.p) >= 0 ? p : null; };
    const name = function (id) { const p = pl(id); return p ? p.n : "id " + f0(id); };
    const posOf = function (id) { const p = pl(id); return p && typeof POS[p.p] === "string" ? POS[p.p] : ""; };
    const same = function (a, b) { const x = pl(a), y = pl(b); return !!x && !!y && x.p === y.p; };
    const next = Number(MC.gw.next);
    if (!fin(next)) return view;
    const lg = isO(D.league) ? D.league : {};
    view.league = txt(lg.name);

    // the Draft horizon, read from the league's own draft settings (N2): the unfinished draft's first gameweek minus one
    const rd = isO(lg.redraft) ? lg.redraft : null;
    const cfgEnd = isO(E.CFG) && fin(E.CFG.draftEnd) ? E.CFG.draftEnd : null;
    const hz = rd && fin(rd.fromGw) ? rd.fromGw - 1 : cfgEnd;
    view.horizon = hz === null ? "The Draft horizon is not in this build's data."
      : "Draft horizon GW" + hz + (rd && fin(rd.fromGw) && sastDay(rd.at)
        ? ": the league re-drafts " + sastDay(rd.at) + " SAST, effective GW" + rd.fromGw + "."
        : ", from the league's settings.");
    const toHz = hz === null ? "the horizon" : "GW" + hz;
    view.toHz = toHz;

    // the waiver phase, with the full order (N2: reverse standings read from waiver_pick; rounds; nobody moves down)
    let order = [];
    try { order = typeof E.waiverOrder === "function" ? E.waiverOrder() : []; } catch (e) { order = []; }
    order = (Array.isArray(order) ? order : []).filter(function (s) { return txt(s) !== ""; });
    const me = txt(D.me), at = order.indexOf(me) + 1;
    const evs = isO(D.events) ? D.events : {}, ev = isO(evs[String(next)]) ? evs[String(next)] : {};
    const gwEv = Array.isArray(MC.gw.events) ? MC.gw.events.filter(function (e) { return isO(e) && Number(e.id) === next; })[0] : null;
    const wv = sastDay(ev.wv), dl = sastDay(ev.dl) || (gwEv ? sastDay(gwEv.dl) : "");
    const list = order.map(function (s, i) { return (i + 1) + ". " + s; }).join(", ");
    const place = at > 0 ? " You are " + ord(at) + " of " + order.length + "." : "";
    // E-205 (27 Nov 2026): after the run, today's waiver_pick is the order of the run just gone, never the next run's
    const placeWas = at > 0 ? " You were " + ord(at) + " of " + order.length + " there." : "";
    // what the paragraph says about the next run follows the sheet's own next run (27 Nov 2026, the fix-round review): a range
    // only while it is one, the exact place once the table fixes it, and nothing about an order after the re-draft
    const nxP = isO(PRE.claims) && isO(PRE.claims.next) ? PRE.claims.next : null, noNext = isO(PRE.claims) && PRE.claims.next === null;
    const nextOrderS = noNext ? " The next waiver run falls after the re-draft."
      : " The next run's order is set by the table after GW" + next + ", bottom first" +
        (!nxP || !nxP.placeKnown ? "." : nxP.placeMin !== nxP.placeMax ? ", so your place there is a range until GW" + next + " is played."
          : ", so you pick " + ord(nxP.placeMin) + " of " + nxP.of + " there.");
    const until = dl ? "until the GW" + next + " deadline, " + dl + " SAST" : "until the GW" + next + " deadline";
    const processed = D.waiversProcessed === true;
    // one predicate for "the run has happened" on a build made before it (the audit of 30 Nov): the clock is past the run's
    // time and the data still says the run is to come. Every Draft panel reads it the same way.
    const tPh = fin(now) ? now : NaN, wvPh = typeof ev.wv === "string" ? Date.parse(ev.wv) : NaN;
    const runPassed = !processed && isFinite(wvPh) && isFinite(tPh) && tPh >= wvPh;
    view.runPassed = runPassed;
    const plannedC = isO(PRE.claims) && Array.isArray(PRE.claims.sheet) ? PRE.claims.sheet.filter(function (q) { return isO(q) && pl(q.add) && pl(q.drop); }) : [];
    view.phase = runPassed
      ? "Draft waivers for GW" + next + " settled " + wv + " SAST, after this build was made. Check on the Draft site what landed" +
        (plannedC.length ? " (the claim" + (plannedC.length === 1 ? " was " : "s were led by ") + name(plannedC[0].add) + " for " + name(plannedC[0].drop) + ")" : "") +
        "; anyone still unclaimed can be signed instantly " + until + ", and the next rebuild re-plans from the settled rosters." +
        (list ? " The order at the run: " + list + "." + placeWas + nextOrderS : "")
      : processed
      ? "Draft waivers for GW" + next + " have settled. Anyone unclaimed can be signed instantly " + until + "; anyone dropped since is locked until the next waiver run." +
        (list ? " The order at the run just gone: " + list + "." + placeWas + nextOrderS : "")
      : (wv ? "Draft waivers settle " + wv + " SAST. Until then every move is a claim" : "Until Draft waivers settle every move is a claim") +
        (list ? ", and claims settle in rounds in this order: " + list + "." + place : ".") +
        " Once they settle, anyone unclaimed can be signed instantly " + until + ".";

    const count = fin(overrides) && overrides > 0 ? overrides : 0;
    const hiddenBy = count ? count + (count === 1 ? " match price is" : " match prices are") + " overridden on the Odds tab" : "";
    const hashOk = !(typeof PRE.hash === "string" && typeof PLAN.hash === "string" && PRE.hash !== PLAN.hash);

    // (1) the claims sheet, in lodging order
    const C = isO(PRE.claims) ? PRE.claims : null;
    const sheet = C && Array.isArray(C.sheet) ? C.sheet.filter(function (q) { return isO(q) && pl(q.add) && pl(q.drop) && same(q.add, q.drop); }) : [];
    const wvMs = typeof ev.wv === "string" ? Date.parse(ev.wv) : NaN, t = Number(now);
    // E-203: after the week's waiver run the build writes two parts (PRE.claims.now and .next) instead of a claims sheet
    const twoPart = processed && !!C && C.phase === "free" && Array.isArray(C.now) && (C.next === null || (isO(C.next) && Array.isArray(C.next.claims)));
    const dlMs = typeof ev.dl === "string" ? Date.parse(ev.dl) : (gwEv && typeof gwEv.dl === "string" ? Date.parse(gwEv.dl) : NaN);
    // the fix of 30 Nov 2026: a sheet of the other phase, or an empty week-first sheet, draws this phase's own words, never a
    // half-read sheet (a settled two-part sheet handed to the pre-run panel printed its lines with no GW figure)
    const ckN = function (c) { return isO(c) && fin(c.agents) && fin(c.pairs) ? " (" + c.agents + " players, " + c.pairs + " swaps checked)" : ""; };
    const otherPhase = !!C && hashOk && !processed && C.phase === "free";
    const wfEmpty = !!C && hashOk && !processed && !otherPhase && C.rule === "week-first" && Array.isArray(C.sheet) && !sheet.length && !(isFinite(wvMs) && isFinite(t) && t >= wvMs);
    if (otherPhase) {
      view.claims.state = "mismatch";
      view.claims.note = "The Draft sheet in this build was written after a waiver run, but the league data in it says the GW" + next + " run is still to come, so the sheet is hidden until the next rebuild." + QUICK;
    } else if (wfEmpty && !count) {
      view.claims.state = "none";
      view.claims.note = "No claim to lodge before the GW" + next + " waiver run: no fit player in the waiver pool raises GW" + next + "'s best eleven, or is worth a move by " + toHz + " at no cost to it" + ckN(C.checked) + "." + QUICK;
    } else if (!C || !hashOk || (!twoPart && !sheet.length)) {
      if (C && !hashOk) view.claims.note = "The Draft claims sheet in this build was made from a different plan, so it is hidden until the next rebuild." + QUICK;
    } else if (count) {
      view.claims.state = "hidden";
      view.claims.note = "The Draft claims sheet was worked out on the built-in match prices, and " + hiddenBy + ", so it is hidden until that is undone or the build is refreshed." + QUICK;
    } else if (twoPart) {
      // every line is checked against the block before it is drawn: a sign-now player must be signable and his drop owned,
      // a next-run player must be locked, and the run's time and the place must be the league's own
      let owned = [];
      try { owned = typeof E.draftRoster === "function" ? E.draftRoster().map(function (p) { return isO(p) ? p.id : null; }) : []; } catch (e) { owned = []; }
      const howF = function (p) { try { return typeof E.howToGet === "function" ? E.howToGet(p) : ""; } catch (e) { return ""; } };
      const nowL = C.now.filter(isO), nxL = C.next ? C.next.claims.filter(isO) : [];
      const nev = C.next && isO(evs[String(C.next.gw)]) ? evs[String(C.next.gw)] : {};
      const distinct = function (a, k) { const s0 = {}; return a.every(function (q) { const v = q[k]; if (s0[v]) return false; s0[v] = true; return true; }); };
      // a sign-now player must be a free agent nobody owns, you included, and each next-run drop must be on the roster the
      // signings leave (21 Nov 2026, the pre-ship review: the first version let an owned player through)
      const nowAdds = nowL.map(function (q) { return q.add; }), nowDrops = nowL.map(function (q) { return q.drop; });
      const rosterAfter = owned.filter(function (id) { return nowDrops.indexOf(id) < 0; }).concat(nowAdds);
      const okNow = nowL.length === C.now.length && distinct(nowL, "add") && distinct(nowL, "drop") && nowL.every(function (q) {
        const a = pl(q.add); return !!a && same(q.add, q.drop) && howF(a) === "free" && a.ds === "a" && a.st === "a" && owned.indexOf(q.add) < 0 && owned.indexOf(q.drop) >= 0 && fin(q.gain);
      });
      // the place is a range (waiverPlaceRange): the league orders each run by the table after the gameweek before it
      const nx0 = C.next;
      const intIn = function (v, lo, hi) { return fin(v) && Math.floor(v) === v && v >= lo && v <= hi; };
      const okNext = !nx0 || (nxL.length === nx0.claims.length && distinct(nxL, "add") && distinct(nxL, "drop") && typeof nx0.wv === "string" && nx0.wv === nev.wv &&
        nx0.of === order.length && intIn(nx0.placeMin, 1, order.length) && intIn(nx0.placeMax, nx0.placeMin, order.length) && nx0.orderAfter === nx0.gw - 1 && typeof nx0.placeKnown === "boolean" &&
        nxL.every(function (q) { const a = pl(q.add); return !!a && same(q.add, q.drop) && a.ds === "l" && a.st === "a" && nowAdds.indexOf(q.add) < 0 && rosterAfter.indexOf(q.drop) >= 0 && fin(q.gain); }));
      const nwvMs = nx0 && typeof nx0.wv === "string" ? Date.parse(nx0.wv) : NaN;
      const pastDl = isFinite(dlMs) && isFinite(t) && t >= dlMs;
      // after the deadline the sign-now part is closed, but the next run's claims still apply until that run (the review:
      // hiding them left nothing to lodge between Saturday and the Thursday run, with no rebuild in between)
      // page review finding 1: a claim the assault collapsed (the weekly plan drops him on arrival) is not lodged; it is named apart
      const COL = nx0 ? draftCollapsedOf(mc).filter(function (c) { return c.gw === nx0.gw; }) : [];
      const nxS = nxL.filter(function (q) { return !COL.some(function (c) { return c.add === q.add && c.drop === q.drop; }); });
      const claimsLive = !!nx0 && nxS.length > 0 && isFinite(nwvMs) && isFinite(t) && t < nwvMs;
      if (!okNow || !okNext) {
        view.claims.state = "stale";
        view.claims.note = "The Draft sheet in this build no longer matches the league's ownership, so it is hidden until the next rebuild." + QUICK;
      } else if (pastDl && !claimsLive) {
        view.claims.state = "stale";
        // the audit of 30 Nov: with no claim waiting for a run still ahead, say so, with the run's time and the place, rather
        // than pointing at a rebuild that only comes after that run
        const nwvS = nx0 && typeof nx0.wv === "string" ? sastDay(nx0.wv) : "", rangeS = nx0 && fin(nx0.placeMin) && fin(nx0.placeMax) ? (nx0.placeMin === nx0.placeMax ? ord(nx0.placeMin) : ord(nx0.placeMin) + " to " + ord(nx0.placeMax)) + " of " + nx0.of : "";
        view.claims.note = nx0 && isFinite(nwvMs) && isFinite(t) && t < nwvMs
          ? "The GW" + next + " deadline has passed, so the sign-now part is closed. Nobody locked is worth a claim at the next waiver run, " + nwvS + " SAST" + (rangeS ? ", where you pick " + rangeS : "") + "; the next rebuild comes after that run." + QUICK
          : "The GW" + next + " deadline has passed, so this Draft sheet is out of date until the next rebuild." + QUICK;
      } else {
        view.claims.state = pastDl ? "nextonly" : "signnow";
        const kept = function (q) { return fin(q.until) ? " · to GW" + q.until : ""; };
        // E-219 (the manager's rule of 30 Nov 2026, "GW13 points above all"): each line carries its points this gameweek
        // (week) beside its points to the horizon (gain); a line that loses Draft points to the horizon is marked "costs later"
        const line = function (q, i, g) { return { key: g + i + "-" + f0(q.add), n: String(i + 1), add: name(q.add), drop: name(q.drop), pos: posOf(q.add) + (g === "sn" ? kept(q) : ""), gain: sgn(q.gain),
          week: fin(q.gainWeek) ? sgn(q.gainWeek) : "—", later: fin(q.gain) && q.gain < 0,
          // E-228: the line's own certainty entry id (Draft only, N3)
          cid: fin(q.add) && fin(q.drop) ? (g === "sn" ? "d-signnow-" : "d-claim-") + q.add + "-" + q.drop : "" }; };
        const anyKept = nowL.some(function (q) { return fin(q.until); });
        const ck = function (c, who) { return isO(c) && fin(c.agents) && fin(c.pairs) ? "Every fit " + who + " checked (" + c.agents + " players, " + c.pairs + " swaps). " : ""; };
        const rankS = function (w) { return "Ranked by GW" + w + " points first; points to " + toHz + " only break ties; a line marked \u2018costs later\u2019 gains GW" + w + " but loses Draft points to " + toHz + "."; };
        view.claims.weekGw = next;
        // E-315 (31 Dec 2026): a sign-now list decided by hand (pipeline/intel.js signings; an empty one means sign nobody) says so, with its
        // date and reason, and names what the app's own rule would have signed beside it
        const saidS = function (s) { return typeof s === "string" && s.length > 0 && s.length < 600; };
        const SR = isO(C.signRecord) && saidS(C.signRecord.at) && saidS(C.signRecord.why) ? C.signRecord : null;
        const ownS = SR && Array.isArray(SR.own) ? SR.own.filter(function (q) { return isO(q) && pl(q.add) && pl(q.drop) && fin(q.gainWeek) && fin(q.gain); }) : [];
        const sameS = ownS.length === nowL.length && ownS.every(function (q, i) { return q.add === nowL[i].add && q.drop === nowL[i].drop; });
        const handS = SR ? "Decided by hand on " + SR.at + ". " + SR.why + " " + (sameS ? "The app's own rule gives the same answer." : !ownS.length ? "The app's own rule would sign nobody."
          : "The app's own rule, GW" + next + " points first, would sign " + ownS.map(function (q) { return name(q.add) + " for " + name(q.drop) + " (" + sgn(q.gainWeek) + " in GW" + next + ", " + sgn(q.gain) + " to " + toHz + ")"; }).join(", then ") + ".") : "";
        view.claims.byHand = SR ? SR.at : "";
        view.claims.signHead = SR && nowL.length ? "Sign before the GW" + next + " deadline" + (dl ? ", " + dl + " SAST" : "") + ", in this order. " + handS
          : nowL.length ? "Sign before the GW" + next + " deadline" + (dl ? ", " + dl + " SAST" : "") + ", in this order, each line on the roster the lines above leave. " +
          ck(C.checked, "free agent") + rankS(next) + (anyKept ? " A line marked \u201cto GW" + (next) + "\u201d is swapped out again by a claim below." : "") : "";
        view.claims.signLines = nowL.map(function (q, i) { return line(q, i, "sn"); });
        // the manager's rule (30 Nov 2026, "hyperfocus on the best 11 and bench order"): the best eleven and the bench order for this
        // gameweek on the roster the signings leave (M.bestXI: the outfield bench by expected points, best first, then the keeper)
        view.claims.signXi = "";
        try {
          const sq = rosterAfter.map(function (id) { return E.P[id]; }).filter(Boolean), bx0 = sq.length === 15 && typeof E.bestXI === "function" ? E.bestXI(sq, next) : null;
          // E-236: the field roster's eleven after any Solio Analytics tie-break (Draft, by solioKey; otherwise bestXI's)
          const bx = (function () {
            if (!bx0) return null;
            const T = solioFieldLine(mc, "draft", "field", next, "-", rosterAfter, null);
            if (!T) return bx0;
            const P_ = function (id) { return E.P[id]; };
            return { xi: T.xi.map(P_), bench: T.bench.map(P_), benchGk: T.gk2.length ? P_(T.gk2[0]) : null, form: [2, 3, 4].map(function (k) { return T.xi.filter(function (id) { return E.P[id] && E.P[id].p === k; }).length; }).join("-") };
          })();
          if (bx) {
            const bo = bx.bench.concat(bx.benchGk ? [bx.benchGk] : []);
            view.claims.signXiIds = { xi: bx.xi.map(function (p) { return p.id; }), bench: bo.map(function (p) { return p.id; }) };
            view.claims.signXi = "GW" + next + (nowL.length ? " eleven after the signings (" : " eleven, nothing signed (") + bx.form + "): " + bx.xi.map(function (p) { return p.n; }).join(", ") +
              "; bench in order " + bo.map(function (p) { return p.n + (p.p === 1 ? " (GK)" : ""); }).join(", ") + ".";
          }
        } catch (e) { view.claims.signXi = ""; }
        // the fix of 30 Nov 2026: the empty part follows the gameweek-first rule (E-219) and says how many it checked
        view.claims.signEmpty = SR ? "Sign nobody before the GW" + next + " deadline. " + handS
          : "Nothing to sign now: no fit free agent raises GW" + next + "'s best eleven, or is worth a move by " + toHz + " at no cost to it" + ckN(C.checked) + ".";
        view.claims.signNone = SR ? "Sign nobody before the GW" + next + " deadline." : "Nothing to sign now: no fit free agent raises GW" + next + (isO(C.checked) && fin(C.checked.agents) ? " (" + C.checked.agents + " checked)" : "") + ".";
        view.claims.signClosed = pastDl ? "The GW" + next + " deadline has passed, so the sign-now lines are closed." + (nowL.length ? " The claims below assume you made " +
          (nowL.length === 1 ? "that signing" : "those " + nowL.length + " signings") + "; if you did not, a drop below may not be on your roster." : "") : "";
        if (fin(C.valueAfter) && fin(C.valueNow) && nowL.length) view.claims.gainAll = C.valueAfter - C.valueNow;
        if (nx0) {
          view.claims.nextAt = sastDay(nx0.wv); view.claims.nextIso = typeof nx0.wv === "string" ? nx0.wv : "";
          const placeS = nx0.placeMin === nx0.placeMax ? ord(nx0.placeMin) : ord(nx0.placeMin) + (nx0.placeMax === nx0.placeMin + 1 ? " or " : " to ") + ord(nx0.placeMax);
          const whereS = function (verb) { return !nx0.placeKnown ? "where your place is not known yet" : "where you " + verb + " " + placeS + " of " + nx0.of; };
          view.claims.nextHead = nxS.length ? "Locked until the next waiver run, " + view.claims.nextAt + " SAST, " + whereS("claim") +
            (nx0.placeKnown && nx0.placeMin !== nx0.placeMax ? " (the order is the table after GW" + nx0.orderAfter + ", bottom first, so it moves with that gameweek's results)" : "") +
            ". Lodge these as claims before then, in this order." + (nowL.length ? " Each drop assumes the signings above are done." : "") + " " +
            ck(isO(C.nextChecked) ? C.nextChecked : nx0.checked, "locked player") + rankS(nx0.gw) + " Points to " + toHz + " count from GW" + nx0.gw + ", on today's flags." : "";
          view.claims.nextGw = nx0.gw;
          view.claims.nextEmpty = "Nobody locked is worth a claim at the next waiver run, " + view.claims.nextAt + " SAST, " + whereS("pick") +
            (nx0.placeKnown && nx0.placeMin !== nx0.placeMax ? " (the order is the table after GW" + nx0.orderAfter + ", bottom first)" : "") + ".";
        } else {
          view.claims.nextEmpty = "The next waiver run falls after the re-draft, so there is nothing to claim for this roster.";
        }
        view.claims.nextLines = nxS.map(function (q, i) { return line(q, i, "nr"); });
        view.claims.nextCount = nxS.length;
        view.claims.collapsed = COL.filter(function (c) { return nxL.some(function (q) { return q.add === c.add && q.drop === c.drop; }); }).map(function (c) {
          const how = function (h) { return h === "free" ? ", a free agent," : h === "waiver" ? ", a claim," : ""; };
          return name(c.add) + " for " + name(c.drop) + " is not claimed: the week-by-week plan would replace " + name(c.add) + " with " + name(c.by) + how(c.byHow) + " in GW" + c.gw +
            " before he plays, because " + name(c.by) + " scores more that week. " + (c.instead ? "It signs " + name(c.instead.add) + " for " + name(c.instead.drop) + " in GW" + c.gw + " instead" : "It keeps " + name(c.drop) + " instead") + " (the manager's rule: each gameweek's points first).";
        });
        const hb = Array.isArray(C.heldBack) ? C.heldBack.filter(function (h) { return isO(h) && pl(h.add) && pl(h.drop); }) : [];
        view.claims.held = hb.length ? "Held back because flagged: " + hb.map(function (h) {
          return name(h.add) + " for " + name(h.drop) + (txt(h.status) ? ", status " + h.status : "") + (fin(h.chance) ? " at " + Math.round(h.chance) + "%" : "") +
            (h.how === "waiver" ? ", locked until the next waiver run" : ", a free agent") + (fin(h.gain) ? ", " + sgn(h.gain) + (fin(h.from) ? " from GW" + h.from : "") : "");
        }).join("; ") + ". Each is priced on the roster both parts leave. Re-check once the team news is in." : "";
        const s1 = [];
        if (fin(C.valueNow)) s1.push({ k: "Roster today", v: f0(C.valueNow), sub: "Draft points to " + toHz });
        if (fin(C.valueAfter) && nowL.length) s1.push({ k: "After signing", v: f0(C.valueAfter), sub: fin(C.valueNow) ? sgn(C.valueAfter - C.valueNow) : "" });
        view.claims.strip = s1;
      }
    } else if (processed || (isFinite(wvMs) && isFinite(t) && t >= wvMs)) {
      view.claims.state = "stale";
      view.claims.note = "Draft waivers for GW" + next + (wv ? " settled " + wv + " SAST" : " have settled") + ", and this sheet was built for that run, so it is hidden until the next rebuild." + QUICK;
    } else {
      view.claims.state = "sheet";
      const landed = Array.isArray(C.landed) ? C.landed : [], lost = Array.isArray(C.lost) ? C.lost : [];
      const land = isO(C.land) ? C.land : {};
      // E-229: the Lands column reads the record of lodged claims where the scorecard carries it (landOddsView)
      const LO = landOddsView(mc);
      // certain by rule: he picks first in this run and the line is the first on his list (the scorecard's own definition)
      const landOf = function (q, i) { return landOddsText(LO, land[q.add], { backup: q.kind === "backup", byRule: at === 1 && i === 0 && q.kind !== "backup" }); };
      view.claims.landNote = LO.ok ? "Lands column: the record of claims lodged, not the model's own odds. Of " + LO.n + " lodged claims that were not certain by rule, " + LO.landed + " landed (95% range " +
        Math.round(LO.lo * 100) + " to " + Math.round(LO.hi * 100) + "%)" + (LO.bModel !== null ? "; the model's odds for them scored worse than that flat rate (Brier " + LO.bModel + " against " + LO.bFlat + ")" : "") +
        ". A claim is certain by rule only when you pick first and it is first on your list" + (LO.mcOf ? "; the model's own certainties were not (" + LO.mcN + " of " + LO.mcOf + " landed)" : "") +
        ". A backup carries no figure: it is reached only if its first choice is taken. The expected-week figures above still weigh each claim by the model's own odds." : "";
      const runs = fin(C.runs) && C.runs > 0 ? C.runs : null;
      view.claims.runs = runs ? grp(runs) : "";
      // the audit of 30 Nov: a line's gain is the player's points against the drop's; the totals count each week's best eleven,
      // so the two can differ by a little (+9.2 on the line, +9.1 in the totals on 30 Nov)
      // E-225 (the manager's rule of 30 Nov 2026, "GW13 points above all"): a week-first sheet ranks its first choices by this
      // gameweek's best eleven, the horizon only breaking ties, and adds the backups that raise the expected week
      const WF = C.rule === "week-first";
      view.claims.wf = WF;
      view.claims.weekGw = next;
      // E-250 (16 Dec 2026): a nine-claim sheet took the open claims panel past the 500-word gate. The instruction stays in
      // view; how the list is built, and the stress paragraph the rows and the strip already summarise, sit one tap away.
      // E-263: a list decided by hand says so before the instruction, in the closed panel too
      // E-263 (22 Dec 2026): a list decided by hand says so, with its date and reason, and what the app's own list would expect beside it
      const said = function (s) { return typeof s === "string" && s.length > 0 && s.length < 600; };
      const RC = WF && isO(C.record) && said(C.record.at) && said(C.record.why) ? C.record : null, own = RC && isO(RC.own) && Array.isArray(RC.own.list) && fin(RC.own.weekExpected) ? RC.own : null;
      const sameList = !!own && own.list.length === sheet.length && own.list.every(function (q, i) { return isO(q) && q.add === sheet[i].add && q.drop === sheet[i].drop; });
      view.claims.byHand = RC ? RC.at : "";
      view.claims.head = (RC ? "Decided by hand, " + RC.at + ". " : "") + "Lodge them in exactly this order.";
      const ownMean = own && fin(own.meanValue) && fin(C.meanValue) ? ", and " + f1(own.meanValue) + " to " + toHz + ", against " + f1(C.meanValue) : "";
      view.claims.why = RC
        ? "Decided by hand on " + RC.at + ". " + RC.why + (!own ? "" : sameList ? " The app's own search gives the same list."
            : " The app's own search gives another list and expects " + f1(own.weekExpected) + " GW" + next + " points from it, against " + (fin(C.weekExpected) ? f1(C.weekExpected) : "no figure") + " from this one" + ownMean + ". It counts no automatic substitution and no signing after the run.") +
          " \u2018costs later\u2019 marks a line that loses Draft points to " + toHz + "."
        : WF
        ? "First choices raise GW" + next + "'s best eleven most; points to " + toHz + " only break ties. A backup is added only if it raises the expected GW" + next + " points" +
          (runs ? " over " + grp(runs) + " simulated waiver runs" : "") + "; \u2018costs later\u2019 marks a line that loses Draft points to " + toHz + "."
        : "Gain: the player's Draft points to " + toHz + " less the drop's; the totals count each week's best eleven, so they can differ by a little." +
        (LO.ok ? " Chance: the record of lodged claims, not the model's own odds." : runs ? " Chance: how often it lands in " + grp(runs) + " simulated waiver runs." : "") + " Label: what happens under the stress test, every rival lodging the moves the model rates best for them.";
      view.claims.weekLine = WF && fin(C.weekExpected) && fin(C.weekNow) && fin(C.weekIfAll)
        ? "GW" + next + " expected " + f1(C.weekExpected) + " with these claims (" + f1(C.weekNow) + " as is, " + f1(C.weekIfAll) + " if every first choice lands)." : "";
      let nL = 0, nT = 0, nR = 0;
      view.claims.lines = sheet.map(function (q, i) {
        const worst = landed.indexOf(q.add) >= 0 ? "lands" : lost.indexOf(q.add) >= 0 ? "goes to a rival" : "not reached";
        if (worst === "lands") nL++; else if (worst === "goes to a rival") nT++; else nR++;
        return { key: "cl" + i + "-" + f0(q.add), n: String(i + 1), add: name(q.add), drop: name(q.drop), pos: posOf(q.add), gain: sgn(q.gain),
          chance: landOf(q, i).text, chanceKind: landOf(q, i).kind, chanceNum: landOf(q, i).num, chanceDen: landOf(q, i).den, worst: worst, tone: worst === "lands" ? "go" : worst === "goes to a rival" ? "out" : "dim",
          backupFor: q.kind === "backup" && pl(q.of) ? name(q.of) : "", backup: q.kind === "backup",
          week: fin(q.gainWeek) ? sgn(q.gainWeek) : "—", later: fin(q.gain) && q.gain < 0 };
      });
      const s0 = [];
      if (WF && fin(C.meanValue) && fin(C.valueNow)) s0.push({ k: "To " + toHz + ", expected", v: f0(C.meanValue), sub: sgn(C.meanValue - C.valueNow) + " on " + f0(C.valueNow) + " today" });
      else if (fin(C.valueNow)) s0.push({ k: "Roster today", v: f0(C.valueNow), sub: "Draft points to " + toHz });
      if (fin(C.meanValue) && !WF) s0.push({ k: "Expected after claims", v: f0(C.meanValue), sub: (fin(C.valueNow) ? sgn(C.meanValue - C.valueNow) + ", " : "") + (fin(C.p10) && fin(C.p90) ? f0(C.p10) + " to " + f0(C.p90) : "") });
      if (fin(C.valueStress)) s0.push({ k: "Stress scenario", v: f0(C.valueStress), sub: "every rival's best moves" });
      const all = fin(C.valueAll) ? C.valueAll : C.allFirst;
      if (fin(all)) s0.push({ k: "Every first choice", v: f0(all), sub: WF ? "to " + toHz + ", the ceiling" : "the ceiling" });
      view.claims.strip = s0;
      const NAMES = { firsts: "all first choices, then backups", paired: "each backup under its first choice" };
      const kept = NAMES[C.strategy] || txt(C.strategy), other = C.strategy === "firsts" ? NAMES.paired : C.strategy === "paired" ? NAMES.firsts : "";
      view.claims.stress = "Stress test, the league's own processing with every rival lodging the moves the model rates best for them: " +
        nL + " of " + sheet.length + " claims land, " + nT + (nT === 1 ? " goes" : " go") + " to a rival first and " + nR + (nR === 1 ? " is" : " are") + " not reached." +
        (WF ? (fin(C.valueStress) ? " Under it this list ends on " + f1(C.valueStress) + " Draft points to " + toHz + (fin(C.weekStress) ? " and " + f1(C.weekStress) + " in GW" + next : "") +
          (fin(C.altValue) ? "; the first choices alone end on " + f1(C.altValue) + " to " + toHz : "") + "." : "")
        : kept && fin(C.valueStress) ? " This order (" + kept + ") ends on " + f1(C.valueStress) + " Draft points to " + toHz +
          (other && fin(C.altValue) ? ", against " + f1(C.altValue) + " with " + other : "") + "." : "");
      const held = Array.isArray(C.held) ? C.held.filter(function (h) { return isO(h) && pl(h.add) && pl(h.drop); }) : [];
      view.claims.held = held.length ? "Held back because flagged: " + held.map(function (h) {
        return name(h.add) + " for " + name(h.drop) + (txt(h.status) ? ", status " + h.status : "") + (fin(h.chance) ? " at " + Math.round(h.chance) + "%" : "");
      }).join("; ") + ". Re-check the team news before lodging." : "";
      // E-263: on a list decided by hand the app's own list is a row of its own (the sheet's record, never one of C.orderings, whose best is the
      // lodged one by rule), and the closing sentence no longer says that the lodged list is the one with the most expected points
      const ownRow = own && !sameList ? [{ name: "the app's own list", mean: own.weekExpected, p10: own.weekP10, p90: own.weekP90 }] : [];
      view.claims.orderEnd = !WF ? "The stress test above decides the order lodged."
        : !RC ? "The list lodged is the one with the most expected GW" + next + " points."
        : "The list lodged was decided by hand" + (ownRow.length && fin(C.weekExpected) && own.weekExpected > C.weekExpected ? "; the app's own list expects more GW" + next + " points, and the reason it is not lodged is under \u201cHow this list is built\u201d." : ".");
      view.claims.orderings = (Array.isArray(C.orderings) ? C.orderings : []).concat(ownRow).filter(function (o) { return isO(o) && txt(o.name) && fin(o.mean); })
        .slice().sort(function (a, b) { return b.mean - a.mean; })
        .map(function (o, i) { return { key: "or" + i, name: o.name.replace(/, lodged$/, ""), mean: f1(o.mean), range: fin(o.p10) && fin(o.p90) ? (WF ? f1(o.p10) + " to " + f1(o.p90) : f0(o.p10) + " to " + f0(o.p90)) : "—", kept: o.name === kept || (WF && /lodged/.test(o.name)) }; });
      const R = isO(C.rivals) ? C.rivals : {};
      view.claims.rivals = Object.keys(R).filter(function (k) { return txt(k) && k !== me && Array.isArray(R[k]); }).map(function (k, i) {
        return { key: "rv" + i, team: k, wants: R[k].filter(function (id) { return pl(id); }).map(name).join(", ") || "nothing the model rates" };
      });
      const act = isO(D.activity) ? D.activity : {};
      const busy = Object.keys(act).filter(function (k) { return txt(k) && k !== me && isO(act[k]) && fin(act[k].claims) && fin(act[k].runs); })
        .sort(function (a, b) { return act[b].claims - act[a].claims; }).slice(0, 3);
      view.claims.activity = busy.length ? "Busiest in the league's own waiver log: " + busy.map(function (k) { return k + ", " + act[k].claims + " claims in " + act[k].runs + " runs"; }).join("; ") + "." : "";
    }

    // (2) the best roster to the re-draft, solved (the Draft half of PLAN)
    const A = isO(PLAN.draft) && PLAN.draft.ok === true && Array.isArray(PLAN.draft.pairs) ? PLAN.draft : null;
    if (A && count) {
      view.solved.state = "hidden";
      view.solved.note = "The best Draft roster was solved on the built-in match prices, and " + hiddenBy + ", so it is hidden until that is undone or the build is refreshed.";
    } else if (A) {
      view.solved.state = "solved";
      const pairs = A.pairs.filter(function (q) { return isO(q) && pl(q.add) && pl(q.drop) && same(q.add, q.drop); });
      const last = Array.isArray(A.weeks) && fin(A.weeks[A.weeks.length - 1]) ? A.weeks[A.weeks.length - 1] : hz;
      view.solved.before = view.runPassed ? "Worked out before the GW" + next + " waiver run settled " + wv + " SAST: what landed is not in this build, and the next rebuild solves again from the settled rosters."
        // the audit of 30 Nov: after the run the solve does not see the lock, so the sheet above is what to act on
        : processed && pairs.some(function (q) { const a = pl(q.add); return a && a.ds === "l"; }) ? "After the run this is the best fifteen as if nobody were locked. Act on the sheet above: it signs free agents now and claims a locked player at the next run, each with the drop that costs least then." : "";
      view.solved.head = pairs.length + (pairs.length === 1 ? " claim, " : " claims, ") + (fin(A.value) && fin(A.base) ? sgn(A.value - A.base) + " Draft points to GW" + last + " (" + f0(A.base) + " to " + f0(A.value) + ")." : "to GW" + last + ".");
      view.solved.pairs = pairs.map(function (q, i) {
        const a = pl(q.add);
        return { key: "sp" + i, add: name(q.add), drop: name(q.drop), pos: posOf(q.add),
          flag: a && a.st !== "a" ? "flagged, status " + String(a.st) + ", so held back from the sheet" : a && processed && a.ds === "l" ? "locked until the next waiver run" : "" };
      });
      const B = isO(PLAN.draftIfTaken) && PLAN.draftIfTaken.ok === true && Array.isArray(PLAN.draftIfTaken.pairs) && Array.isArray(PLAN.draftIfTaken.excluded) && PLAN.draftIfTaken.excluded.length ? PLAN.draftIfTaken : null;
      if (B && fin(B.value) && fin(B.base)) {
        const ex = B.excluded.filter(function (id) { return pl(id); }).map(name);
        const bp = B.pairs.filter(function (q) { return isO(q) && pl(q.add) && pl(q.drop) && same(q.add, q.drop); });
        view.solved.ifTaken = "If " + (txt(PLAN.draftAhead) || "the team ahead of you") + " take " + (ex.length > 1 ? ex.slice(0, -1).join(", ") + " and " + ex[ex.length - 1] : ex.join("")) +
          " first, the next-best fifteen is worth " + sgn(B.value - B.base) + (bp.length ? ": " + bp.map(function (q) { return name(q.add) + " for " + name(q.drop); }).join(", ") : "") + ".";
      }
    }

    // (3) trades, position for position, "both gain" apart from "ask"
    const T = isO(PRE.trades) ? PRE.trades : null;
    if (T && count) {
      view.trades.state = "hidden";
      view.trades.note = "The Draft trade search was run on the built-in match prices, and " + hiddenBy + ", so it is hidden until that is undone or the build is refreshed.";
    } else if (T && Array.isArray(T.both) && Array.isArray(T.ask)) {
      view.trades.state = "trades";
      // flags before trades (the audit of 30 Nov): a flagged player is named with his status and chance on the row
      const line = function (x, i, g) {
        const a = pl(x.get), flag = a && a.st !== "a" ? " (" + a.st + (fin(a.cop) ? " " + Math.round(a.cop) + "%" : "") + ")" : "";
        return { key: g + i, rival: txt(x.rival), get: name(x.get) + flag, give: name(x.give), pos: posOf(x.get), mine: sgn(x.mine), theirs: sgn(x.theirs) };
      };
      // the league's trade time: once the next gameweek's has passed, a trade agreed now counts from the week after
      const tFrom = [].concat(T.both, T.ask).filter(isO).map(function (x) { return x.from; }).filter(fin)[0];
      const evT = isO(D.events) ? D.events : {}, trNow = isO(evT[String(next)]) ? evT[String(next)].tr : null, trNext = isO(evT[String(next + 1)]) ? evT[String(next + 1)].tr : null;
      view.trades.when = fin(tFrom) && tFrom > next && typeof trNow === "string"
        ? "GW" + next + "'s trade time passed " + sastDay(trNow) + " SAST, so a trade agreed now counts from GW" + tFrom + (typeof trNext === "string" ? " (its trade time is " + sastDay(trNext) + " SAST)" : "") + "; the gains are measured from then."
        : typeof trNow === "string" ? "Trades for GW" + next + " close " + sastDay(trNow) + " SAST." : "";
      const ok = function (x) { return isO(x) && txt(x.rival) && x.rival !== me && pl(x.get) && pl(x.give) && same(x.get, x.give) && fin(x.mine) && fin(x.theirs); };
      const both = T.both.filter(ok), ask = T.ask.filter(ok);
      view.trades.both = both.slice(0, 4).map(function (x, i) { return line(x, i, "tb"); });
      view.trades.ask = ask.slice(0, 3).map(function (x, i) { return line(x, i, "ta"); });
      const more = Math.max(0, both.length - 4) + Math.max(0, ask.length - 3);
      view.trades.more = more ? "These lead on the two sides' combined change; " + more + (more === 1 ? " more swap passes" : " more swaps pass") + " the same screen." : "";
    }
  } catch (e) {
    view.claims.state = "absent"; view.solved.state = "absent"; view.trades.state = "absent";
  }
  return view;
}

/* The free agents, ranked by Draft points to the horizon, each with the phase-aware "how to get him" (E.howToGet:
   before waivers settle every unowned player is a claim; afterwards an available player signs instantly and one
   dropped since the last run is locked until the next, §7.4). limit caps the rows. */
function draftPoolView(mc, limit, now) {
  const view = { game: "draft", rows: [], total: "", head: "", toHz: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    if (!isO(mc) || !isO(mc.MC) || !isO(mc.E) || !isO(mc.MC.draft) || !isO(mc.MC.gw)) return view;
    const MC = mc.MC, E = mc.E, POS = isO(E.POS) ? E.POS : {};
    const next = Number(MC.gw.next), end = isO(E.CFG) ? Number(E.CFG.draftEnd) : NaN;
    if (!isFinite(next) || !isFinite(end) || typeof E.waiverPool !== "function" || typeof E.epRange !== "function" || typeof E.howToGet !== "function") return view;
    const n = Number(limit), cap = isFinite(n) && n >= 1 ? Math.min(40, Math.floor(n)) : 12;
    const processed = MC.draft.waiversProcessed === true;
    // after the run's time on a build made before it (the audit of 30 Nov), nobody can be claimed for this run any more
    const evP = isO(MC.draft.events) && isO(MC.draft.events[String(next)]) ? MC.draft.events[String(next)] : {}, wvP = typeof evP.wv === "string" ? Date.parse(evP.wv) : NaN;
    const runPassed = !processed && isFinite(wvP) && typeof now === "number" && isFinite(now) && now >= wvP;
    const pool = (function () { try { const v = E.waiverPool(); return Array.isArray(v) ? v : []; } catch (e) { return []; } })()
      .filter(function (p) { return isO(p) && typeof p.n === "string" && [1, 2, 3, 4].indexOf(p.p) >= 0; });
    const ranked = pool.map(function (p) { let h = NaN; try { h = Number(E.epRange(p, next, end)); } catch (e) { h = NaN; } return { pl: p, h: h }; })
      .filter(function (x) { return isFinite(x.h); }).sort(function (a, b) { return b.h - a.h; });
    view.total = String(ranked.length);
    view.toHz = "GW" + end;
    const lg = isO(MC.draft.league) && typeof MC.draft.league.name === "string" && MC.draft.league.name.length < 200 ? MC.draft.league.name : "";
    view.head = "From this build's Draft data" + (lg ? " for " + lg : "") + ", ranked by expected points to GW" + end + ", with how each one can be had " +
      (processed ? "now that waivers have settled." : runPassed ? "as this build saw them before the waiver run; who is still free after it is not known until the next rebuild." : "before waivers settle.");
    view.rows = ranked.slice(0, cap).map(function (x, i) {
      const p = x.pl;
      let how = "";
      try { how = E.howToGet(p) === "waiver" ? (processed ? "locked until next waivers" : runPassed ? "sign if still free" : "waiver claim") : "sign now"; } catch (e) { how = ""; }
      const cop = Number(p.cop);
      return { key: "fh" + i + "-" + String(p.id), rank: String(i + 1), name: p.n, pos: typeof POS[p.p] === "string" ? POS[p.p] : "", team: typeof p.t === "string" ? p.t : "",
        pts: String(Math.round(x.h)), how: how, flag: p.st && p.st !== "a" ? String(p.st) + (isFinite(cop) && p.cop !== null ? " " + Math.round(cop) + "%" : "") : "" };
    });
  } catch (e) { view.rows = []; view.total = ""; view.head = ""; view.toHz = ""; }
  return view;
}

function TabDraft(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, state = props.state, mc = props.mc;
  /* v110 D3: the ported engine, the solved plan and the build-time Draft answers arrive as props.mc = { MC, PLAN, PRE, E },
     made once in App. PRE may be absent: the panels then say the sheet is not in this build's data. */
  const isMcObj = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!isMcObj(mc) || !isMcObj(mc.MC) || !isMcObj(mc.PLAN) || !isMcObj(mc.E) || typeof mc.E.waiverOrder !== "function") {
    throw new TypeError("TabDraft: props.mc must be the { MC, PLAN, PRE, E } object App builds");
  }
  const sec = function (id) { return openOf(ui, "draft", id); };
  const npD = nextPlanView(mc, "draft", ctx ? Number(ctx.now) : NaN), npR = nextPlanView(mc, "redraft", ctx ? Number(ctx.now) : NaN);
  const decD = sec("df-december") ? decemberView(mc) : { ok: false, draft: [] };
  /* E-229: the month's head-to-heads print the calibrated chance where the certainty block carries the match (d-h2h-<gw>; the
     manager's side is option a), and the note says which figure the column holds. Unless every match has one the drawn
     figure prints for all, named as drawn, so one column never mixes the two. */
  const decH = (function () {
    const out = { rows: [], cal: false, wins: null, winsRaw: null };
    if (!decD.ok || !Array.isArray(decD.draft) || !decD.draft.length) return out;
    let all = true, sum = 0, sumRaw = 0, rawOk = true;
    out.rows = decD.draft.map(function (m) {
      // p is the manager's own chance (a tie as half), whichever side the entry favours; it is rounded down, never up
      const e = certaintyEntry(mc, "d-h2h-" + m.gw);
      const cal = e ? Math.min(99, Math.max(1, Math.floor(e.p * 100 + 1e-9))) : null;
      if (cal === null) all = false; else sum += e.p;
      if (e && typeof e.pRaw === "number" && isFinite(e.pRaw) && e.pRaw >= 0 && e.pRaw <= 1) sumRaw += e.pRaw; else rawOk = false;
      return { gw: m.gw, opp: m.opp, raw: m.win, cal: cal, me: m.me, them: m.them };
    });
    out.cal = all; out.wins = all ? Math.round(sum * 10) / 10 : null; out.winsRaw = all && rawOk ? Math.round(sumRaw * 10) / 10 : null;
    return out;
  })();
  const pool = ctx.draft.hasPool;
  const rosterInfo = draftRoster(state, ctx);
  const roster = rosterInfo.codes;
  const complete = rosterInfo.complete || state.draft.roster_complete === true;
  const checked = checkClaims(WEEKLY.draft.claims, ctx, roster);
  const engine = sec("df-waivers") ? draftWaivers(state, ctx) : [];
  const free = sec("df-pool") ? draftPool(ctx) : [];
  const order = pool ? waiverOrder(ctx) : null;
  const xi = sec("df-xi") ? draftXI(roster, ctx) : null;
  const xiShown = sec("df-xi") ? draftXiView(asIsDraft(roster, ctx, props.mc), xi) : null;   // E-239 (A2): the plan engine's eleven where the block carries it
  const h2h = sec("df-h2h") ? h2hProjection(ctx, { codes: roster }) : null;
  const race = sec("df-route") ? draftRouteView(mc, 19) : null;
  const audit = sec("df-watch") ? watchlistAudit(state.draft.watchlist, ctx) : null;
  const wHours = ctx.draft.waiversTime ? (msOf(ctx.draft.waiversTime) - ctx.now) / 3600000 : null;
  // the run has happened: settled in the data, or past the run's time on a build made before it (the audit of 30 Nov)
  const wvPassed = (isMcObj(mc) && isMcObj(mc.MC) && isMcObj(mc.MC.draft) && mc.MC.draft.waiversProcessed === true) || (wHours !== null && wHours <= 0);
  const saved = state.draft.league_input || (state.draft.league_id === null ? (state.draft.entry_id === null ? "" : String(state.draft.entry_id)) : String(state.draft.league_id));
  /* v110 D3: every build-time Draft answer (the claims sheet, the solved roster, the trades) was worked out on the built-in
     match prices, so a price typed on the Odds tab (state.market, carried into ctx.state) hides each behind its own note.
     The free agents are ranked live by the engine, which App has already given the typed prices. */
  const mktOf = function (s) { return s && typeof s === "object" && s.market && typeof s.market === "object" && !Array.isArray(s.market) ? s.market : null; };
  const mkt = mktOf(ctx && ctx.state) || mktOf(state) || {};
  const mktCount = Object.keys(mkt).reduce(function (n, g) { return n + (mkt[g] && typeof mkt[g] === "object" ? Object.keys(mkt[g]).length : 0); }, 0);
  const mktKey = (function () { try { return JSON.stringify(mkt); } catch (e) { return ""; } })();
  const dRev = ui && ui.reveals && typeof ui.reveals === "object" ? ui.reveals : {};
  const dOpen = sec("df-claims") || sec("df-solved") || sec("df-trades"), poolOpen = sec("df-pool");
  const clock = ctx ? Number(ctx.now) : NaN;
  const dav = sec("df-assault") ? draftAssaultView(mc, clock, mktCount) : { ok: false, note: "" };
  const dfTitle = (function () {
    const settledPre = isMcObj(mc.MC.draft) && mc.MC.draft.waiversProcessed === true && isMcObj(mc.PRE) && isMcObj(mc.PRE.claims) && mc.PRE.claims.phase === "free";
    if (!settledPre) {
      const nx0 = Number(mc.MC.gw && mc.MC.gw.next), ev0 = isMcObj(mc.MC.draft) && isMcObj(mc.MC.draft.events) && isMcObj(mc.MC.draft.events[String(nx0)]) ? mc.MC.draft.events[String(nx0)] : {};
      const wv0 = typeof ev0.wv === "string" ? Date.parse(ev0.wv) : NaN;
      return isFinite(wv0) && isFinite(clock) && clock >= wv0 ? "Waivers have settled: what still applies" : "Claims to lodge, in this order";
    }
    const nx = Number(mc.MC.gw && mc.MC.gw.next), evs = isMcObj(mc.MC.draft) && isMcObj(mc.MC.draft.events) ? mc.MC.draft.events : {};
    const e = isMcObj(evs[String(nx)]) ? evs[String(nx)] : {}, dlT = typeof e.dl === "string" ? Date.parse(e.dl) : NaN;
    return isFinite(dlT) && isFinite(clock) && clock >= dlT ? "Claims for the next waiver run" : "Sign now, then claims for the next run";
  })();
  const dv = React.useMemo(function () {
    return dOpen ? draftTabView(mc, clock, mktCount) : null;
  }, [dOpen, mc, clock, mktCount]);
  // page review finding 2: the quick check reads the sheet's own state, so it never words a row as a signing the sheet does not make
  const qHead = sec("df-waivers") ? draftQuickHead(dv || draftTabView(mc, clock, mktCount), wvPassed) : { head: "", scope: "" };
  /* E-228: the Draft certainty entries this tab prints (Draft only, N3), each drawn only behind something closed at first paint:
     one per head-to-head the assault lists (its note lists those and no other), one per two-part sheet line that is drawn (its
     own note in df-claims). The pre-run sheet has no entries: the pipeline writes them for the two-part sheet only. */
  const h2hSure = (function () {
    const out = { ids: [], byGw: {}, labels: {}, cert: null };
    if (!dav.ok || !dRev["df-assault-h2h"] || !Array.isArray(dav.h2h)) return out;
    out.cert = certaintyBlock(mc);
    if (!out.cert) return out;
    dav.h2h.forEach(function (h) { const id = "d-h2h-" + h.gw, e = certaintyEntry(mc, id); if (e && !out.byGw[h.gw]) { out.byGw[h.gw] = e; out.ids.push(id); out.labels[id] = "GW" + h.gw + " v " + h.opp; } });
    return out;
  })();
  const sheetSure = (function () {
    const out = { ids: [], byId: {}, labels: {}, cert: null };
    if (!dv || !(dv.claims.state === "signnow" || dv.claims.state === "nextonly")) return out;
    out.cert = certaintyBlock(mc);
    if (!out.cert) return out;
    const add = function (c) { if (!c || typeof c.cid !== "string" || !c.cid || out.byId[c.cid]) return; const e = certaintyEntry(mc, c.cid); if (e) { out.byId[c.cid] = e; out.ids.push(c.cid); out.labels[c.cid] = c.add + " for " + c.drop; } };
    if (!dv.claims.signClosed) (dv.claims.signLines || []).forEach(add);
    (dv.claims.nextLines || []).forEach(add);
    return out;
  })();
  const pv = React.useMemo(function () {
    return poolOpen ? draftPoolView(mc, 12, clock) : null;
  }, [poolOpen, mc, mktKey, clock]);
  const poolTable = pv && pv.rows.length ? (
    <div className="dfv" data-testid="df-pool-horizon">
      <div className="dim">{pv.head}</div>
      <div className="tbl">
        <Row head cols="22px minmax(0,1fr) 40px minmax(0,92px)">
          <span>#</span><span>Player</span><span className="rt">{"To " + pv.toHz}</span><span>How to get him</span>
        </Row>
        {pv.rows.map(function (x) {
          return (
            <Row key={x.key} cols="22px minmax(0,1fr) 40px minmax(0,92px)">
              <span className="dim">{x.rank}</span>
              <span className="dfln">{x.name} <span className="dim">{x.pos} {x.team}</span>{x.flag ? " " : null}{x.flag ? <span className="tag tag-d">{x.flag}</span> : null}</span>
              <span className="rt">{x.pts}</span>
              <span className={"dfhow " + (x.how === "sign now" ? "go" : "dim")}>{x.how}</span>
            </Row>
          );
        })}
      </div>
      <div className="dim"><Tier k="T0" /> ownership and waiver phase · <Tier k="model" /> Draft points to the horizon</div>
    </div>
  ) : null;
  const [txt, setTxt] = React.useState(saved);
  const typed = txt.trim();
  const parsed = draftLeagueInput(typed);
  const changed = typed !== saved;
  return (
    <div>
      <Section id="df-week" title="Maximise this gameweek" game="Draft" open={sec("df-week")} onToggle={on.sec}>
        <WeeklyPoints ctx={ctx} mc={mc} game="draft" />
      </Section>
      <Section id="df-scout" title="Opponent planner" open={sec("df-scout")} onToggle={on.sec}>
        <OpponentPanel ctx={ctx} initial="draft" />
      </Section>
      {pool ? null : (
        <div className="note note-w">Roster is {roster.length} of 15 and the free agents are unknown. Save the draft league id and both read from the API.</div>
      )}
      {pool && !complete ? (
        <div className="note note-w">The league answers, but your fifteen is {roster.length} of 15.</div>
      ) : null}

      <Section id="df-assault" game="Draft" title="Full assault: the best fifteen" open={sec("df-assault")} onToggle={on.sec}>
        {!dav.ok ? (dav.stale ? <div className="note" data-testid="df-assault-stale">{dav.note}</div> : <div className="note" data-testid="df-assault-none">{dav.note}</div>) : (
          <div data-testid="df-assault">
            {dav.tonight ? <div className="panel" data-testid="df-assault-tonight">{dav.noSignLine ? <div className="dfln" data-testid="df-assault-nosign">{dav.noSignLine}</div> : null}<div className="panel-k">{(dav.stepHead || (dav.processed ? "1. Now" : "1. Next")) + (dav.tonightDue ? ", by " + dav.tonightDue + " SAST" : "")}</div><div className="panel-v">{dav.tonight}{dav.place ? <span className="dim">{" " + dav.place}</span> : null}</div>{dav.processed && dav.weekLine && dav.signState ? <div className="dim" data-testid="df-assault-week">{dav.weekLine}</div> : null}</div> : null}
            <div className="panel" data-testid="df-assault-fifteen">
              <div className="panel-k">{(dav.afterRun ? "2. The fifteen after the GW" + dav.afterRun + " run" : "2. The fifteen to field") + (dav.moves.length ? " (" + dav.moves.length + (dav.moves.length === 1 ? " change)" : " changes)") : " (no change)")}</div>
              {dav.fifteen.map(function (r) {
                return <div key={"f-" + r.pos} className="dfln"><b>{r.pos}</b>{" "}{r.names.map(function (x, i) { return <span key={i}>{i ? ", " : ""}{x.n}{x.tag ? <span className="go">{" (" + x.tag + ")"}</span> : null}</span>; })}</div>;
              })}
              {dav.held.length ? <div className="dim">{"Held back (flagged): " + dav.held.join(", ")}</div> : null}
            </div>
            {dav.values ? (
              <div className="tbl" data-testid="df-assault-values">
                <Row head cols="minmax(0,1fr) 56px 56px 56px"><span>Draft points</span><span className="rt">As is</span><span className="rt">Fifteen</span><span className="rt">Weekly</span></Row>
                <Row cols="minmax(0,1fr) 56px 56px 56px"><span>{"GW" + dav.gw + "–" + dav.end}</span><span className="rt dim">{dav.values.month.asIs.toFixed(1)}</span><span className="rt">{dav.values.month.best.toFixed(1)}</span><span className="rt go">{dav.values.month.weekly.toFixed(1)}</span></Row>
                <Row cols="minmax(0,1fr) 56px 56px 56px"><span>{"To GW" + dav.dEnd + " (re-draft)"}</span><span className="rt dim">{dav.values.toRedraft.asIs.toFixed(1)}</span><span className="rt">{dav.values.toRedraft.best.toFixed(1)}</span><span className="rt go">{dav.values.toRedraft.weekly.toFixed(1)}</span></Row>
              </div>
            ) : null}
            {dav.horizons && dav.horizons.length ? (
              <Reveal id="df-assault-horizons" label="Each horizon alone" open={!!dRev["df-assault-horizons"]} onToggle={on.rev}>
                <div className="tbl" data-testid="df-horizons">
                  <Row head cols="minmax(0,1fr) 42px 46px 46px 66px"><span>Draft points</span><span className="rt">As is</span><span className="rt">Your plan</span><span className="rt">Best</span><span className="rt">Its cost</span></Row>
                  {dav.horizons.map(function (h) {
                    return (
                      <Row key={"hz-" + h.key} cols="minmax(0,1fr) 42px 46px 46px 66px">
                        <span>{h.label}</span><span className="rt dim">{h.asIs}</span><span className="rt">{h.plan}</span><span className="rt">{h.best + (h.fromPlan ? "*" : "")}</span><span className="rt dim">{h.cost}</span>
                      </Row>
                    );
                  })}
                  <div className="dim">{"The action rule stays GW" + dav.gw + " first (your answer of 30 Nov: GW" + dav.gw + " points above all; GW" + dav.dEnd + " only breaks ties). Best is what each horizon alone would choose from fit free agents; its cost is what that choice gives up on the other rows." + (dav.horizons.some(function (h) { return h.fromPlan; }) ? " * The plan itself: its week-by-week signings beat any one set." : "") + " Trades are never counted."}</div>
                </div>
              </Reveal>
            ) : null}
            <Reveal id="df-assault-weekly" label="3. Week by week: who to sign" open={!!dRev["df-assault-weekly"]} onToggle={on.rev}>
              <div data-testid="df-assault-weekly">
                {dav.xiNow ? <div className="dfln" data-testid="df-assault-xi">{dav.xiNow}</div> : null}
                {dav.interim.length ? <div className="dim">{"For this week only, " + dav.interim.join("; ") + "."}</div> : null}
                {dav.xiWeeks && dav.xiWeeks.length ? <div data-testid="df-assault-xiweeks"><div className="dim">{"Best eleven and bench order each week, on that week's roster in the plan (Draft points, no captain):"}</div>{dav.xiWeeks.map(function (w) { return <div key={"xw-" + w.gw} className="dfln" data-gw={w.gw}>{w.text}</div>; })}</div> : null}
                {dav.weekly.map(function (w) { return <div key={"w-" + w.gw} className="dfln"><b>{"GW" + w.gw}</b>{" " + w.text}</div>; })}
                <div className="dim">{"Each line from next week goes in as a claim before that week's waivers settle, or as a signing straight after them if the player is still free. Each week's signings are the free agents that add most over the next " + (dav.lookahead || 1) + (dav.lookahead === 1 ? " week" : " weeks") + " (the look-ahead that scores most to the re-draft, searched from 1 to 6 weeks and the whole run), so a later line can swap one out again; a player you drop goes to waivers, so nobody is signed back. " + dav.model + (dav.rivalOut.length ? " Left out: " + dav.rivalOut.join(", ") + ", whom the waiver model expects rivals to claim at this run (from each rival's four likeliest claims)." : "")}</div>
              </div>
            </Reveal>
            <Reveal id="df-assault-h2h" label="Head-to-heads, today's roster against the assault" open={!!dRev["df-assault-h2h"]} onToggle={on.rev}>
              <div data-testid="df-assault-h2h">
                {h2hSure.ids.length ? <div className="dim" data-testid="df-h2h-cal">{"The win chances on each match line are the raw simulation; the line under each is the same match, today's roster, after calibration on the record."}</div> : null}
                {dav.h2h.map(function (h) {
                  const ce = h2hSure.byGw[h.gw] || null;
                  return [<div key={"h-" + h.gw} className="dfln">{"GW" + h.gw + " v " + h.opp + ": win " + h.now + " → " + h.after}</div>,
                    ce ? <CertaintyLine key={"hs-" + h.gw} entry={ce} testid="df-h2h-sure" lead="After calibration:" scale={h2hSure.cert.scale} /> : null];
                })}
                {dav.wins ? <div>{"Wins expected, as drawn: " + dav.wins.now.toFixed(1) + " → " + dav.wins.after.toFixed(1) + "."}</div> : null}
                {dav.race ? <div>{"League to GW" + dav.race.to + ", simulated and not calibrated, today's roster against the fifteen held (the race does not see the weekly signings): first " + racePc(dav.race.firstNow) + " → " + racePc(dav.race.firstBest) + ", top three " + racePc(dav.race.top3Now) + " → " + racePc(dav.race.top3Best) + "."}</div> : null}
                {h2hSure.ids.length ? (
                  <Reveal id="df-sure" label="How sure are these calls?" open={!!dRev["df-sure"]} onToggle={on.rev}>
                    <CertaintyNote cert={h2hSure.cert} testid="df-sure" game="draft" ids={h2hSure.ids} labels={h2hSure.labels} />
                  </Reveal>
                ) : null}
              </div>
            </Reveal>
            {dav.trades.length ? (
              <Reveal id="df-assault-trades" label="Trade asks (need the rival's yes; not counted above)" open={!!dRev["df-assault-trades"]} onToggle={on.rev}>
                <div data-testid="df-assault-trades">{dav.trades.map(function (t, i) { return <div key={"t" + i} className="dfln">{t}</div>; })}{dav.tradesFlagged ? <div className="dim">{dav.tradesFlagged + (dav.tradesFlagged === 1 ? " ask for a flagged player is" : " asks for flagged players are") + " left out; the Trades panel names them with their status."}</div> : null}</div>
              </Reveal>
            ) : null}
          </div>
        )}
      </Section>

      <Section id="df-claims" title={dfTitle} open={sec("df-claims")} onToggle={on.sec}>
        {dv ? (
          <div className="dfv" data-testid="df-claims">
            <div className="dim" data-testid="df-horizon"><span className="tag">Draft</span> {dv.horizon}</div>
            <div className="note" data-testid="df-phase">{dv.phase}</div>
            {dv.claims.state === "signnow" || dv.claims.state === "nextonly" ? (
              <div className="dfv">
                <div className="tbl" data-testid="df-signnow">
                  <div className="panel-v"><span className="tag">Draft</span> <b>Sign now</b></div>
                  {dv.claims.signClosed ? <div className="note note-w" data-testid="df-signnow-closed">{dv.claims.signClosed}</div> : null}
                  {dv.claims.signHead && !dv.claims.signClosed ? <div className="dim">{dv.claims.signHead}</div> : null}
                  {dv.claims.signClosed ? null : dv.claims.signLines.length ? (
                    <div>
                      <Row head cols="20px minmax(0,1fr) 44px 52px"><span>#</span><span>Sign: add for drop</span><span className="rt">{"GW" + dv.claims.weekGw}</span><span className="rt">{"To " + dv.toHz}</span></Row>
                      {dv.claims.signLines.map(function (c) {
                        const row = (
                          <Row key={c.key} cols="20px minmax(0,1fr) 44px 52px">
                            <span className="dim">{c.n}</span>
                            <span className="dfln"><span className="go">{c.add}</span> <span className="dim">for</span> <span className="out">{c.drop}</span> <span className="dim">{c.pos}</span>{c.later ? <span className="out" data-testid="df-costs-later">{" costs later"}</span> : null}</span>
                            <span className="rt" data-testid="df-sign-week">{c.week}</span>
                            <span className="rt" data-testid="df-sign-hz">{c.gain}</span>
                          </Row>
                        ), ce = sheetSure.byId[c.cid] || null;
                        return ce ? [row, <CertaintyLine key={c.key + "-s"} entry={ce} testid="df-sign-sure" scale={sheetSure.cert.scale} />] : row;
                      })}
                    </div>
                  ) : <div className="dim">{dv.claims.signEmpty}</div>}
                  {dv.claims.signXi && !dv.claims.signClosed ? <div className="dfln" data-testid="df-signnow-xi">{dv.claims.signXi}</div> : null}
                </div>
                <div className="tbl" data-testid="df-nextrun">
                  <div className="panel-v"><span className="tag">Draft</span> <b>Cannot be signed this week</b></div>
                  {dv.claims.nextHead ? <div className="dim">{dv.claims.nextHead}</div> : null}
                  {dv.claims.nextLines.length ? (
                    <div>
                      <Row head cols="20px minmax(0,1fr) 44px 52px"><span>#</span><span>Claim: add for drop</span><span className="rt">{"GW" + dv.claims.nextGw}</span><span className="rt">{"To " + dv.toHz}</span></Row>
                      {dv.claims.nextLines.map(function (c) {
                        const row = (
                          <Row key={c.key} cols="20px minmax(0,1fr) 44px 52px">
                            <span className="dim">{c.n}</span>
                            <span className="dfln"><span className="go">{c.add}</span> <span className="dim">for</span> <span className="out">{c.drop}</span> <span className="dim">{c.pos}</span>{c.later ? <span className="out">{" costs later"}</span> : null}</span>
                            <span className="rt">{c.week}</span>
                            <span className="rt">{c.gain}</span>
                          </Row>
                        ), ce = sheetSure.byId[c.cid] || null;
                        return ce ? [row, <CertaintyLine key={c.key + "-s"} entry={ce} testid="df-claim-sure" scale={sheetSure.cert.scale} />] : row;
                      })}
                    </div>
                  ) : <div className="dim">{dv.claims.nextEmpty}</div>}
                  {(dv.claims.collapsed || []).map(function (t, i) { return <div key={"col" + i} className="dim" data-testid="df-nextrun-collapsed">{t}</div>; })}
                </div>
                {sheetSure.ids.length ? (
                  <Reveal id="df-claims-sure" label="How sure are these lines?" open={!!dRev["df-claims-sure"]} onToggle={on.rev}>
                    <CertaintyNote cert={sheetSure.cert} testid="df-claims-sure" game="draft" ids={sheetSure.ids} labels={sheetSure.labels} />
                  </Reveal>
                ) : null}
                {dv.claims.held ? <div className="note note-w" data-testid="df-held">{dv.claims.held}</div> : null}
                {dv.claims.strip.length ? (
                  <div className="pstrip">
                    {dv.claims.strip.map(function (c) {
                      return (
                        <div className="pst" key={c.k}>
                          <span className="pst-k">{c.k}</span>
                          <span className="pst-v">{c.v}</span>
                          <span className="pst-s">{c.sub}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : dv.claims.state !== "sheet" ? <div className="note note-w" data-testid="df-claims-note">{dv.claims.note}</div> : (
              <div className="dfv">
                {dv.claims.weekLine ? <div className="panel-v" data-testid="df-claims-week">{dv.claims.weekLine}</div> : null}
                <div className="dim">{dv.claims.head}</div>
                <div className="tbl" data-testid="df-sheet">
                  {dv.claims.wf ? (
                    <Row head cols="20px minmax(0,1fr) 44px 50px 52px">
                      <span>#</span><span>Claim: add for drop</span><span className="rt">{"GW" + dv.claims.weekGw}</span><span className="rt">{"To " + dv.toHz}</span><span className="rt">Lands</span>
                    </Row>
                  ) : (
                    <Row head cols="20px minmax(0,1fr) 46px 54px">
                      <span>#</span><span>Claim: add for drop</span><span className="rt">Gain</span><span className="rt">Chance</span>
                    </Row>
                  )}
                  {dv.claims.lines.map(function (c) {
                    return dv.claims.wf ? (
                      <Row key={c.key} cols="20px minmax(0,1fr) 44px 50px 52px">
                        <span className="dim">{c.n}</span>
                        <span className="dfln"><span className="go">{c.add}</span> <span className="dim">for</span> <span className="out">{c.drop}</span></span>
                        <span className="rt" data-testid="df-claim-week">{c.week}</span>
                        <span className="rt" data-testid="df-claim-hz">{c.gain}</span>
                        <span className="rt" data-testid="df-claim-land">{c.chance}</span>
                        <span className="mini">
                          <span>{c.pos}</span>
                          {c.backup ? <span data-testid="df-claim-backup">{c.backupFor ? "backup for " + c.backupFor : "backup"}</span> : null}
                          {c.later ? <span className="out" data-testid="df-claim-later">costs later</span> : null}
                          <span className={c.tone}>{"worst case: " + c.worst}</span>
                        </span>
                      </Row>
                    ) : (
                      <Row key={c.key} cols="20px minmax(0,1fr) 46px 54px">
                        <span className="dim">{c.n}</span>
                        <span className="dfln"><span className="go">{c.add}</span> <span className="dim">for</span> <span className="out">{c.drop}</span></span>
                        <span className="rt">{c.gain}</span>
                        <span className="rt">{c.chance}</span>
                        <span className="mini">
                          <span>{c.pos}</span>
                          <span className={c.tone}>{"worst case: " + c.worst}</span>
                          {c.backupFor ? <span>{"backup for " + c.backupFor}</span> : null}
                        </span>
                      </Row>
                    );
                  })}
                  {dv.claims.held ? <div className="note note-w">{dv.claims.held}</div> : null}
                </div>
                <div className="pstrip" data-testid="df-strip">
                  {dv.claims.strip.map(function (c) {
                    return (
                      <div className="pst" key={c.k}>
                        <span className="pst-k">{c.k}</span>
                        <span className="pst-v">{c.v}</span>
                        <span className="pst-s">{c.sub}</span>
                      </div>
                    );
                  })}
                </div>
                <Reveal id="df-how" label="How this list is built, and the stress test" open={!!dRev["df-how"]} onToggle={on.rev}>
                  <div data-testid="df-how-body">
                    {dv.claims.why ? <div className="dim" data-testid="df-claims-why">{dv.claims.why}</div> : null}
                    <div className="dim" data-testid="df-stress">{dv.claims.stress}</div>
                  </div>
                </Reveal>
                <Reveal id="df-orderings" label={dv.claims.wf ? dv.claims.orderings.length + " claim lists compared on GW" + dv.claims.weekGw + " points" + (dv.claims.runs ? ", " + dv.claims.runs + " simulated waiver runs each" : "") : dv.claims.orderings.length + " orderings of the same Draft claims" + (dv.claims.runs ? ", " + dv.claims.runs + " simulated waiver runs each" : "")}
                  open={!!dRev["df-orderings"]} onToggle={on.rev}>
                  <div className="tbl" data-testid="df-orderings-list">
                    <Row head cols="minmax(0,1fr) 66px 80px"><span>Ordering</span><span className="rt">Expected</span><span className="rt">Range</span></Row>
                    {dv.claims.orderings.map(function (o) {
                      return (
                        <Row key={o.key} cols="minmax(0,1fr) 66px 80px">
                          <span className="dfln">{o.name}{o.kept ? " " : null}{o.kept ? <span className="tag tag-e">lodged</span> : null}</span>
                          <span className="rt">{o.mean}</span>
                          <span className="rt">{o.range}</span>
                        </Row>
                      );
                    })}
                    <div>{"Each rival is active as often as the league's own log shows and picks from the moves the model rates best for them; every " + (dv.claims.wf ? "list" : "ordering") + " meets the same rival behaviour. " + dv.claims.orderEnd}</div>
                    {dv.claims.landNote ? <div className="dim" data-testid="df-land-note">{dv.claims.landNote}</div> : null}
                  </div>
                </Reveal>
                <Reveal id="df-rivals" label="What the model has each rival claiming" open={!!dRev["df-rivals"]} onToggle={on.rev}>
                  <div data-testid="df-rivals-list">
                    {dv.claims.rivals.map(function (r) {
                      return (
                        <Row key={r.key} cols="minmax(0,120px) minmax(0,1fr)">
                          <span className="dfln">{r.team}</span>
                          <span className="dfln">{r.wants}</span>
                        </Row>
                      );
                    })}
                    {dv.claims.activity ? <div>{dv.claims.activity}</div> : null}
                  </div>
                </Reveal>
              </div>
            )}
            <div className="dim"><Tier k="T0" /> order and times · <Tier k="model" /> points and chances</div>
          </div>
        ) : null}
      </Section>

      {npD.ok ? <Section id="df-next" game="Draft" title={npD.title} open={sec("df-next")} onToggle={on.sec}>
        {sec("df-next") ? <NextPlanPanel view={npD} check={lockedCheck(mc, "draft", ctx.now)} rev={ui.reveals} onRev={on.rev} /> : null}
      </Section> : null}
      {npR.ok ? <Section id="df-redraft" game="Draft" title={npR.title} open={sec("df-redraft")} onToggle={on.sec}>
        {sec("df-redraft") ? <NextPlanPanel view={npR} rev={ui.reveals} onRev={on.rev} /> : null}
      </Section> : null}

      <Section id="df-december" game="Draft" title={(decD.ok ? decD.month : "The month") + " head-to-heads"} open={sec("df-december")} onToggle={on.sec}>
        {!decD.ok || !decD.draft.length ? <div className="note">The month's head-to-heads are made with each build; this build does not carry them.</div> : (
          <div data-testid="df-december">
            <div className="tbl">
              <Row head cols="40px minmax(0,1fr) 52px 64px">
                <span>GW</span><span>Opponent</span><span className="rt">Win</span><span className="rt">Points</span>
              </Row>
              {decH.rows.map(function (m) {
                const w = decH.cal ? m.cal : m.raw;
                return (
                  <Row key={"dd-" + m.gw} cols="40px minmax(0,1fr) 52px 64px">
                    <span>{m.gw}</span><span className="nm">{m.opp}</span>
                    <span className={"rt " + (w === null ? "dim" : w >= 60 ? "go" : w >= 40 ? "" : "out")} data-testid="df-december-win">{w === null ? "—" : w + "%"}</span>
                    <span className="rt dim">{m.me === null ? "—" : m.me + "–" + m.them}</span>
                  </Row>
                );
              })}
            </div>
            <div className="dim" data-testid="df-december-note">{(decH.cal
              ? "Win: your chance of coming out ahead after calibration on the record (a tie counts half), rounded down. About " + decH.wins.toFixed(1) + " wins expected from " + decH.rows.length + (decH.winsRaw === null ? "" : ", " + decH.winsRaw.toFixed(1) + " as drawn on the same count")
              : "Win: as drawn, not calibrated. About " + (decD.wins === null ? "—" : decD.wins) + " wins expected from " + decD.draft.length) +
              "; your current Draft roster against each opponent's, simulated. Draft only; never added to Classic."}</div>
          </div>
        )}
      </Section>

      <Section id="df-solved" title="Best roster to the re-draft, solved" open={sec("df-solved")} onToggle={on.sec}>
        {!dv ? null : dv.solved.state !== "solved" ? <div className="note note-w" data-testid="df-solved-note">{dv.solved.note}</div> : (
          <div className="dfv" data-testid="df-solved">
            {dv.solved.before ? <div className="note note-w" data-testid="df-solved-before">{dv.solved.before}</div> : null}
            <div className="panel-v"><span className="tag">Draft</span> <b>{dv.solved.head}</b></div>
            <div className="dim">The optimiser picks the best fifteen from your roster and every claimable player, re-picking the best eleven every gameweek to the re-draft. In head to head that is also what raises the chance of winning each week.</div>
            {dv.solved.pairs.length ? (
              <div>
                {dv.solved.pairs.map(function (q) {
                  return (
                    <Row key={q.key} cols="minmax(0,1fr) 40px">
                      <span className="dfln"><span className="go">{q.add}</span> <span className="dim">for</span> <span className="out">{q.drop}</span></span>
                      <span className="rt dim">{q.pos}</span>
                      {q.flag ? <span className="mini"><span className="warnt">{q.flag}</span></span> : null}
                    </Row>
                  );
                })}
              </div>
            ) : <div className="dim">No change beats your current fifteen.</div>}
            {dv.solved.ifTaken ? <div className="dim">{dv.solved.ifTaken}</div> : null}
            <div className="dim"><Tier k="model" /> Draft optimiser, solved at build time</div>
          </div>
        )}
      </Section>

      <Section id="df-waivers" title="Quick check: the app's own claim search" open={sec("df-waivers")} onToggle={on.sec}>
        <KV k={"GW" + ctx.nextEvent + " waivers process"} v={ctx.draft.waiversTime ? sastText(ctx.draft.waiversTime) + ", " + leftLine(wHours) : "unknown"} tone={wHours !== null && wHours < 6 ? "out" : ""} />
        {pool ? <KV k={wvPassed ? "Your place at the run just gone" : "Your claim order"} v={order && order.mine ? order.mine.position + " of " + order.mine.of : "not known"} /> : null}
        {qHead.head ? <div className="note" data-testid="df-waivers-head">{qHead.head}</div> : null}
        {pool ? <div className="dim" data-testid="df-waivers-scope">{qHead.scope}</div> : null}
        {pool ? (
          <div>
            {engine.length ? engine.slice(0, 8).map(function (c) {
              return (
                <Row key={"e-" + c.out + "-" + c.in} cols="22px minmax(0,1fr) 46px">
                  <span className="dim">{c.priority}</span>
                  <span className="nm"><span className="out">{c.outName}</span> <span className="dim">to</span> <span className="go">{c.inName}</span></span>
                  <span className="rt">{one(c.gain)}</span>
                  <span className="mini" style={{ gridColumn: "1 / -1" }}>
                    <span className={c.forced ? "out" : "dim"}>{c.forced ? "forced" : "upgrade"}</span>
                    <span>{c.why}</span>
                  </span>
                </Row>
              );
            }) : <div className="dim">No claim clears the bar: nothing in the free agents beats what you have.</div>}
            <div className="dim">Claimed from the league's own free agents. <Tier k="T0" /> ownership · <Tier k="model" /> five-week xP</div>
            {checked.some(function (c) { return c.issues.length; }) ? (
              <div className="note">Written claims to re-check: {checked.filter(function (c) { return c.issues.length; }).map(function (c) { return c.inName + " for " + c.outName + " (" + c.issues.join("; ") + ")"; }).join(" · ")}.</div>
            ) : null}
            <Reveal id="df-written" label="The written claims, checked" open={!!ui.reveals["df-written"]} onToggle={on.rev}>
              <div className="dim">A five-week check on the app's own engine. The claims sheet above is measured to the re-draft, so a claim can lose points here and gain them there.</div>
              {checked.slice().sort(function (a, b) { return a.written - b.written; }).map(function (c) {
                return <div key={c.key}>{c.written}. {c.outName} to {c.inName}, {one(c.gain)} over five weeks{c.issues.length ? " — " + c.issues.join("; ") : c.gain < 0 ? " — available, but loses points over five weeks" : " — available"}</div>;
              })}
            </Reveal>
          </div>
        ) : (
          <div>
            {checked.map(function (c) {
              return (
                <Row key={c.key} cols="22px minmax(0,1fr) 46px">
                  <span className="dim">{c.priority}</span>
                  <span className="nm"><span className="out">{c.outName}</span> <span className="dim">to</span> <span className="go">{c.inName}</span></span>
                  <span className="rt">{one(c.gain)}</span>
                  <span className="mini" style={{ gridColumn: "1 / -1" }}>
                    <span className={c.forced ? "out" : "dim"}>{c.forced ? "forced" : "upgrade"}</span>
                    {c.priority === c.written ? null : <span>written {c.written}</span>}
                    {c.issues.length ? <span className="warnt">{c.issues.join("; ")}</span> : <span>{c.gain < 0 ? "available, loses points over five weeks" : "available"}</span>}
                  </span>
                </Row>
              );
            })}
            <div className="note">Free agents cannot be listed without the draft league id: the check above proves the players leaving are out and the players arriving start, not that they are unclaimed.</div>
            <Reveal id="df-eng" label="What the engine would claim" open={!!ui.reveals["df-eng"]} onToggle={on.rev}>
              {engine.length ? engine.slice(0, 6).map(function (c) {
                return <div key={c.out + "-" + c.in}>{c.priority}. {c.outName} to {c.inName}, {one(c.gain)} — {c.why}</div>;
              }) : <div>No claim clears the bar.</div>}
              <div>This ranking treats every player not on your roster as available, which the pool is not. Read it as an ordering, not a list.</div>
            </Reveal>
            <div className="dim">Forced replacements first, then the largest gain. <Tier k="model" /> five-week xP · <Tier k="T0" /> draft status</div>
          </div>
        )}
      </Section>

      <Section id="df-pool" title="Free agents" open={sec("df-pool")} onToggle={on.sec}>
        {pool ? (
          <div>
            <KV k="Unclaimed and available" v={free.length} />
            {poolTable}
            <Reveal id="df-pool-app" label="The app's own five-week ranking, with the three-start rule" open={!!dRev["df-pool-app"]} onToggle={on.rev}>
            <div data-testid="df-pool-app">
            {free.slice(0, 12).map(function (p, i) {
              return (
                <Row key={"fa-" + p.code} cols="22px minmax(0,1fr) 34px 46px">
                  <span className="dim">{i + 1}</span>
                  <span className="nm">{p.web_name} <span className="dim">{POS_NAME[p.element_type]} {teamOf(ctx, p.id)}</span></span>
                  <span className={"rt " + (p.eligible ? "go" : "dim")}>{p.starts_last3}/3</span>
                  <span className="rt">{one(p.ev)}</span>
                </Row>
              );
            })}
            <div className="dim">Ranked on five-week xP times P(start). The three-start column is the watchlist rule: a name earns its place by starting the last three. <Tier k="T0" /> ownership and starts</div>
            </div>
            </Reveal>
          </div>
        ) : (
          <div>
          <div className="dim">The pool is unknown until a draft league id is saved. Nothing is listed rather than a guess at who is unclaimed.</div>
          {poolTable}
          </div>
        )}
      </Section>

      <Section id="df-trades" title="Trades, position for position" open={sec("df-trades")} onToggle={on.sec}>
        {!dv ? null : dv.trades.state !== "trades" ? <div className="note note-w" data-testid="df-trades-note">{dv.trades.note}</div> : (
          <div className="dfv" data-testid="df-trades">
            <div className="dim">{"A rival accepts only a swap that helps their side too. Every swap here is like for like, and both sides' changes are Draft points to " + dv.toHz + "."}</div>
            <div className="panel-k">Both sides gain</div>
            {dv.trades.both.length ? dv.trades.both.map(function (x) {
              return (
                <Row key={x.key} cols="minmax(0,1fr) 40px">
                  <span className="dfln">Get <span className="go">{x.get}</span> from {x.rival} for <span className="out">{x.give}</span></span>
                  <span className="rt dim">{x.pos}</span>
                  <span className="mini"><span>{"you " + x.mine + ", they " + x.theirs}</span></span>
                </Row>
              );
            }) : <div className="dim">No swap gains both sides on these numbers.</div>}
            <div className="panel-k">Worth asking, at a small cost to them</div>
            {dv.trades.ask.length ? dv.trades.ask.map(function (x) {
              return (
                <Row key={x.key} cols="minmax(0,1fr) 40px">
                  <span className="dfln">Get <span className="go">{x.get}</span> from {x.rival} for <span className="out">{x.give}</span></span>
                  <span className="rt dim">{x.pos}</span>
                  <span className="mini"><span>{"you " + x.mine + ", they " + x.theirs}</span></span>
                </Row>
              );
            }) : <div className="dim">No swap is worth asking for on these numbers.</div>}
            {dv.trades.ask.length ? <div className="dim">They lose a little on paper, so lead with why the swap fits their squad.</div> : null}
            {dv.trades.more ? <div className="dim">{dv.trades.more}</div> : null}
            {dv.trades.when ? <div className="dim" data-testid="df-trades-when">{dv.trades.when}</div> : null}
            <div className="dim"><Tier k="model" /> Draft points to {dv.toHz}, searched against every rival at build time</div>
          </div>
        )}
      </Section>


      <Section id="df-matches" game="Draft" title="Matches to win, GW by GW" open={sec("df-matches")} onToggle={on.sec}>
        {sec("df-matches") ? <MatchesDraft view={matchupsView(mc)} rev={dRev} onRev={on.rev} /> : null}
      </Section>
      <Section id="df-h2h" title="Head to head" open={sec("df-h2h")} onToggle={on.sec}>
        {(function () {
          /* Audit F-05: the build-time head-to-head (the ported engine, tens of thousands of draws) is the figure of record
             when it was made on this build's data and for this gameweek; the phone's 400-draw check sits behind a reveal. */
          const PRE = mc && mc.PRE, PL = mc && mc.PLAN;
          const ph = PRE && PL && typeof PRE.hash === "string" && PRE.hash === PL.hash && PRE.h2h && typeof PRE.h2h === "object" &&
            Number(PRE.h2h.gw) === Number(ctx.nextEvent) && PRE.h2h.me && PRE.h2h.them ? PRE.h2h : null;
          if (!ph) return null;
          const pct = function (x) { const v = Number(x); return isFinite(v) ? Math.round(v * 100) + "%" : "—"; };
          return (
            <div data-testid="df-h2h-pre">
              <div className="dim"><span className="tag tag-d">Draft</span> {"GW" + ph.gw + ", worked out when the app was built."}</div>
              {h2h && h2h.ok && h2h.opponent ? <KV k="Opponent" v={h2h.opponent.name} /> : null}
              <KV k="Projected" v={one(ph.me.mean) + " against " + one(ph.them.mean)} />
              <KV k={certaintyEntry(mc, "d-h2h-" + ph.gw) ? "Win, draw, lose, as drawn" : "Win, draw, lose"} v={pct(ph.win) + ", " + pct(ph.draw) + ", " + pct(ph.lose)} tone={ph.win >= ph.lose ? "go" : "out"} />
              {(function () {
                const ce = certaintyEntry(mc, "d-h2h-" + ph.gw);
                if (!ce) return null;
                /* E-229: where the entry carries an outside check of the same match (basis.alt: the same draws with an outside
                   measurement of how much of an edge to credit), it is printed beside the figure, for the side the line names */
                const a = ce.basis && typeof ce.basis.alt === "object" && ce.basis.alt ? ce.basis.alt : null;
                const okA = !!a && [a.p, a.lo, a.hi].every(function (x) { return typeof x === "number" && isFinite(x) && x >= 0 && x <= 1; }) && a.lo <= a.hi;
                const fa = ce.favours === "a", pcA = function (x) { return Math.min(99, Math.max(1, Math.round((fa ? x : 1 - x) * 100))); };
                return [<CertaintyLine key="hs" entry={ce} testid="df-h2h-pre-sure" lead="After calibration:" />,
                  okA ? <div key="ha" className="dim" data-testid="df-h2h-alt">{"An outside check on whole elevens puts it at about " + pcA(a.p) + "% (" + pcA(fa ? a.lo : a.hi) + " to " + pcA(fa ? a.hi : a.lo) + "%); this record cannot yet tell the two apart."}</div> : null];
              })()}
              <div className="dim">{"Your score: tenth to ninetieth " + ph.me.p10 + " to " + ph.me.p90 + "; theirs " + ph.them.p10 + " to " + ph.them.p90 + ", over " + Number(ph.draws || ph.n).toLocaleString("en-GB") + " draws."} <Tier k="model" /> Monte Carlo</div>
              <div className="note">{ph.me.mean < ph.them.mean ? "Behind on the projection: the eleven takes the higher ceiling." : ph.me.mean > ph.them.mean ? "Ahead on the projection: the eleven takes the steadier floor." : "Level: the eleven is simply the highest expected points."}</div>
            </div>
          );
        })()}
        {h2h && h2h.ok && mc && mc.PRE && mc.PRE.h2h && mc.PLAN && mc.PRE.hash === mc.PLAN.hash && Number(mc.PRE.h2h.gw) === Number(ctx.nextEvent) ? (
          <Reveal id="df-h2h-quick" label={"The phone's quick check, " + h2h.iters + " draws"} open={!!dRev["df-h2h-quick"]} onToggle={on.rev}>
            <KV k={"GW" + h2h.gw + " opponent"} v={h2h.opponent.name} />
            <KV k="Projected" v={one(h2h.mine.mean) + " against " + one(h2h.theirs.mean)} />
            <KV k="Margin" v={(h2h.margin >= 0 ? "+" : "") + one(h2h.margin)} tone={h2h.margin >= 0 ? "go" : "out"} />
            <div className="dim">The older engine, run on the phone; where it disagrees with the figures above, those stand. <Tier k="model" /> Monte Carlo</div>
          </Reveal>
        ) : h2h && h2h.ok ? (
          <div>
            <KV k={"GW" + h2h.gw + " opponent"} v={h2h.opponent.name} />
            <KV k="Projected" v={one(h2h.mine.mean) + " against " + one(h2h.theirs.mean)} />
            <KV k="Margin" v={(h2h.margin >= 0 ? "+" : "") + one(h2h.margin)} tone={h2h.margin >= 0 ? "go" : "out"} />
            <div className="dim">Tenth to ninetieth of the margin {one(h2h.marginDist.q10)} to {one(h2h.marginDist.q90)}, over {h2h.iters} draws that share each fixture between the two teams. <Tier k="model" /> Monte Carlo</div>
            <div className="note">{h2h.lean === "up" ? "Behind on the projection: the eleven takes the higher ceiling." : h2h.lean === "down" ? "Ahead on the projection: the eleven takes the steadier floor." : "Level: the eleven is simply the highest expected points."}</div>
          </div>
        ) : (
          <div className="dim">{pool ? (h2h && h2h.note ? h2h.note : "No head-to-head fixture for this gameweek.") : "No head-to-head fixture without the draft league id: this week's opponent comes from the league's own fixture list."}</div>
        )}
      </Section>

      <Section id="df-route" title="Route to the top by GW19" open={sec("df-route")} onToggle={on.sec}>
        {(function () {
          /* the finishing forecast (30 Nov 2026) sits in the route, behind its own reveal: the Draft first paint is at the
             500-word gate, so it takes no section header of its own there */
          const fv = forecastView(props.mc, "draft");
          return fv.ok ? (
            <Reveal id="df-forecast-r" label="Where you finish: GW19 and GW38 (forecast)" open={!!dRev["df-forecast-r"]} onToggle={on.rev}>
              <ForecastBlock fv={fv} testid="df-forecast" />
            </Reveal>
          ) : null;
        })()}
        {race && race.ok ? (
          <div data-testid="df-route">
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 40px 52px 48px">
                <span>Team</span><span className="rt">Now</span><span className="rt">{"GW" + race.end}</span><span className="rt">Finish</span>
              </Row>
              {race.rows.map(function (x) {
                return (
                  <Row key={x.k} cols="minmax(0,1fr) 40px 52px 48px">
                    <span className={"nm" + (x.mine ? " go" : "")}>{x.k}</span><span className="rt dim">{x.now}</span><span className="rt">{x.exp}</span><span className="rt dim">{x.pos}</span>
                  </Row>
                );
              })}
            </div>
            <div className="note" data-testid="df-route-line">{race.line}</div>
            {race.six ? <div className="dim" data-testid="df-route-six">{race.six}</div> : null}
            <div className="dim">{race.method} <Tier k="model" /> Monte Carlo</div>
          </div>
        ) : <div className="dim">{race ? race.note : ""}</div>}
      </Section>

      <Section id="df-xi" title="Draft XI" open={sec("df-xi")} onToggle={on.sec}>
        {xiShown && xiShown.source !== "none" ? (
          <div data-testid={"df-xi-" + xiShown.source}>
            <KV k="Formation" v={xiShown.formation} />
            {[1, 2, 3, 4].map(function (t) {
              const ids = byPos(ctx, xiShown.ids)[t];
              if (!ids.length) return null;
              return (
                <Row key={t} cols="42px minmax(0,1fr)">
                  <span className="dim">{POS_NAME[t]}</span>
                  <span className="nm" style={{ whiteSpace: "normal" }}>{ids.map(function (id) { return nameOf(ctx, id); }).join(", ")}</span>
                </Row>
              );
            })}
            {xiShown.source === "plan" ? <KV k="Bench, in order" v={xiShown.bench.map(function (id) { return nameOf(ctx, id); }).join(", ")} /> : null}
            {xiShown.source === "plan"
              ? <div className="dim">The best legal eleven on this gameweek's expected points from the roster as it stands: the same eleven as "As is, no signings" on this tab.</div>
              : <div className="dim">The eleven from the roster as it stands. The claims above change it.</div>}
            {xiShown.source === "plan" || !xi || xi.lean === "none" ? (
              <div className="note">Head to head is won by beating one opponent, not the field: when you are behind, pick the higher ceiling; when you are ahead, pick the steadier floor. No captain in this league.</div>
            ) : (
              <div className="note">{xi.note}. No captain in this league.</div>
            )}
            <div className="dim">Draft scoring gives a keeper ten for a goal where the classic game gives six; everything else matches. <Tier k="T0" /> draft rules</div>
          </div>
        ) : <div className="dim">The roster does not yet make a legal eleven.</div>}
      </Section>

      <Section id="df-watch" title="Watchlist audit" open={sec("df-watch")} onToggle={on.sec}>
        {audit && (audit.keep.length + audit.drop.length + audit.unknown.length) ? (
          <div>
            {audit.detail.map(function (d) {
              return (
                <Row key={d.code} cols="minmax(0,1fr) 54px">
                  <span className="nm">{d.name || "code " + d.code}</span>
                  <span className={"rt " + (d.verdict === "KEEP" ? "go" : "out")}>{d.verdict}</span>
                </Row>
              );
            })}
            <div className="dim">On the list only if he started the last three. <Tier k="T0" /> starts</div>
          </div>
        ) : (
          <div>
            <div className="dim">The watchlist is empty. The rule stands: a name earns its place by starting the last three matches. Forty-four names once held twelve starters.</div>
          </div>
        )}
      </Section>

      <Section id="df-league" title="Draft league" open={sec("df-league")} onToggle={on.sec}>
        <KV k="Saved" v={saved === "" ? "none" : saved} />
        {pool ? <KV k="Reading" v={((ctx.draft.league || {}).name || "league " + ctx.draft.leagueId) + ", " + ctx.draft.entries.length + " teams"} /> : null}
        {pool && ctx.draft.me ? <KV k="Your team" v={(ctx.draft.entryById[ctx.draft.me.leagueEntryId] || {}).name || ctx.draft.me.leagueEntryId} /> : null}
        <input className="inp" data-testid="draft-league" placeholder="League address, league id, or your entry id"
          aria-label="Draft league" value={txt} onChange={function (e) { setTxt(e.target.value); }}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done"
          onKeyDown={function (e) {
            if (e.key !== "Enter" || (e.nativeEvent && e.nativeEvent.isComposing)) return;
            e.preventDefault();
            if (changed) props.onLeague(typed === "" ? null : typed);
            e.currentTarget.blur();
          }} />
        {typed && !parsed.ok ? <div className="note note-w">{parsed.note}</div> : null}
        {typed && parsed.ok ? <div className="dim">Read as {parsed.kind === "entry" ? "entry" : parsed.kind === "league" ? "league" : "number"} {parsed.id}: {parsed.note}</div> : null}
        {changed ? (
          <button className="btn btn-go" data-testid="draft-league-save"
            onClick={function () { props.onLeague(typed === "" ? null : typed); }}>
            {typed === "" ? "Clear" : "Save"}
          </button>
        ) : null}
        <div className="dim">It is the number in the address when you open the league in the draft app. Your own entry number works too.</div>
        <div className="dim">With it the roster, the free agents, the claim order and this week's opponent come from the draft API instead of being typed in. The next refresh of the snapshot picks it up.</div>
      </Section>
      <Section id="df-asis" game="Draft" title="As is, no signings" open={sec("df-asis")} onToggle={on.sec}>
        {(function () {
          const v = sec("df-asis") ? asIsDraft(roster, ctx, props.mc) : null;
          if (!v) return null;
          const nm = function (i) { return ctx.els[i] ? ctx.els[i].web_name : "#" + i; };
          if (!v.ok) return <div className="dim">No legal eleven from the roster as it stands.</div>;
          return (
            <div>
              <KV k={"Starting eleven (" + v.formation + ")"} v={v.xi.map(nm).join(", ")} />
              <KV k="Bench, in order" v={v.bench.map(nm).join(", ")} />
              {(function () {
                const pp = draftPitchPeople(v, ctx);
                return pp ? <PitchView game="Draft" caption={"Draft as is, no signings, " + v.formation} xi={pp.xi} subs={pp.subs} /> : null;
              })()}
              <div className="dim">The roster you own today with no signing: the best legal eleven on this gameweek's expected points (no captain in Draft). <Tier k="model" /></div>
            </div>
          );
        })()}
      </Section>
      <Section id="df-solio" game="Draft" title="Second view (Solio Analytics)" open={sec("df-solio")} onToggle={on.sec}>
        {sec("df-solio") ? <SolioPanel view={solioView(props.mc, "draft")} game="draft" rev={ui.reveals} onRev={on.rev} /> : null}
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ tab: chips */

/* 11 Dec 2026 (page review finding 4): the Chips tab read the feed's chip codes raw and priced spent chips as playable. This view
   names each chip, marks a chip of the current set already in history.chips as played with its week (never priced "now", never
   said to wait for a window), and names the Free Hit as played this week by the plan when the plan's first week plays it. The
   quick model's own figures (chipRegret, chipWindows, chipSolver) are unchanged; only what the tab prints from them is.
   live is ctx.live, nextEvent ctx.nextEvent. Total on junk: nothing spent, the engine's notes as written. */
function chipsTabView(live, nextEvent, mc) {
  const NAME = { TC: "Triple Captain", BB: "Bench Boost", FH: "Free Hit", WC: "Wildcard" };
  const ALIAS = { wildcard: "WC", bboost: "BB", "3xc": "TC", freehit: "FH", wc: "WC", bb: "BB", tc: "TC", fh: "FH" };
  const out = { usedText: "none", spent: {}, fhNow: false, planChip: null, waitNote: "", solverNote: "", regretNote: "" };
  try {
    const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
    const nx = Number(nextEvent), set = isFinite(nx) && nx >= 20 ? 2 : 1;
    const hist = isO(live) && isO(live.history) && Array.isArray(live.history.chips) ? live.history.chips.filter(isO) : [];
    const used = hist.map(function (c) { const k = ALIAS[String(c.name || "").toLowerCase()], ev = Number(c.event); return k && isFinite(ev) ? { k: k, ev: ev, set: ev >= 20 ? 2 : 1 } : null; }).filter(Boolean);
    out.usedText = used.length ? used.map(function (u) { return NAME[u.k] + " GW" + u.ev; }).join(", ") : "none";
    used.filter(function (u) { return u.set === set; }).forEach(function (u) { out.spent[u.k] = u.ev; });
    const w0 = isO(mc) && isO(mc.PLAN) && isO(mc.PRE) && mc.PRE.hash === mc.PLAN.hash && isO(mc.PLAN.plan) && Array.isArray(mc.PLAN.plan.weeks) && isO(mc.PLAN.plan.weeks[0]) ? mc.PLAN.plan.weeks[0] : null;
    const pc = w0 && Number(w0.gw) === nx ? ALIAS[String(w0.chip || "").toLowerCase()] || null : null;
    out.planChip = pc && !out.spent[pc] ? pc : null;
    out.fhNow = out.planChip === "FH";
    const SET = set === 1 ? "one" : "two";
    const spentL = Object.keys(out.spent).sort(function (a, b) { return out.spent[a] - out.spent[b]; }).map(function (k) { return "the " + NAME[k] + " (GW" + out.spent[k] + ")"; });
    const waiting = ["BB", "TC", "FH"].filter(function (k) { return !out.spent[k] && out.planChip !== k; });
    const andL = function (a) { return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
    const playedS = (spentL.length ? andL(spentL) + (spentL.length === 1 ? " is" : " are") + " played" : "") +
      (out.planChip ? (spentL.length ? ", and " : "") + "the plan plays the " + NAME[out.planChip] + " this week" : "");
    const cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    out.waitNote = "No double or blank gameweek is scheduled in the fixture list yet. " + (waiting.length ? cap(andL(waiting.map(function (k) { return "the " + NAME[k]; }))) + " " + (waiting.length === 1 ? "waits" : "wait") + " for a confirmed window" + (playedS ? "; " + playedS : "") + "."
      : "No set " + SET + " chip waits for one" + (playedS ? ": " + playedS : "") + ".");
    out.solverNote = playedS ? "Set " + SET + ": " + playedS + (set === 1 ? "; the line above is about set two (GW20 to GW38)" + (waiting.length ? " and the set one " + (waiting.length === 1 ? "chip" : "chips") + " still in hand" : "") + "." : "; the solver counts only the chips still in hand.") : "";
    out.regretNote = spentL.length || out.planChip ? " A chip already played in this set is marked with its week and not priced; one the plan plays this week is named, not priced." : "";
  } catch (e) { return { usedText: "none", spent: {}, fhNow: false, planChip: null, waitNote: "", solverNote: "", regretNote: "" }; }
  return out;
}
function TabChips(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, plan = props.plan;
  const policy = chipCommitment(props.mc, Number(ctx.now));
  const sec = function (id) { return openOf(ui, "chips", id); };
  // The commitment replaces the quick advice, not the guarded navigation.
  let commitment = null;
  if (policy && sec("ch-now") && !ctx.block?.block) {
    const jan=props.mc.MC.gw.phases.find(p=>p.name==="January");
    const feb=props.mc.MC.gw.phases.find(p=>p.name==="February");
    const first=props.mc.MC.gw.events.find(g=>g.id===jan.start);
    const history=props.ctx.live?.history?.chips;
    const played=Array.isArray(history) ? history : [];
    const firstUsed=played.find(c=>c?.name==="wildcard" && Number.isInteger(c.event) && c.event>0 && c.event<=jan.start);
    const report=!firstUsed && policy==="wildcard" && ownerWildcard(props.mc,Number(props.ctx.now));
    const schedule=secondSetWindows(props.ctx.live);
    const showWindows=(rows,prefix)=>rows.map(w=>prefix+w.event).join(", ");
    const targets=[showWindows(schedule.doubles,"DGW"),showWindows(schedule.blanks,"BGW")].filter(Boolean).join(" · ");
    const spent=new Set(played.filter(c=>c?.event>jan.start).map(c=>c.name));
    const chips=[["wildcard","Wildcard 2","Set up the squad once the schedule is confirmed."],
      ["freehit","Free Hit","Cover the blank that costs the most starting places."],
      ["bboost","Bench Boost","Target a double with strong minutes across all 15."],
      ["3xc","Triple Captain","Target a different double with a reliable captain."]];
    commitment = <div className="scout-report" data-testid="chip-commitment">
      <div className="scout-kicker">Classic · Chip strategy</div>
      <h2>{firstUsed ? "Wildcard 1 used in GW"+firstUsed.event : report ? "Wildcard 1 active" : policy==="wildcard" ? "Use Wildcard 1 only" : "Save chips for doubles and blanks"}</h2>
      <p>{firstUsed ? "Use free transfers only through February." :
        report ? "Confirmed by you. Finalise your squad by "+sastDate(first.dl)+" SAST. You keep your banked transfers." :
        policy==="wildcard" ? "Confirm Wildcard 1 in the official game by "+sastDate(first.dl)+" SAST. You keep your banked transfers." :
        "The first Wildcard deadline has passed."}</p>
      <p>{"GW"+(jan.start+1)+"–"+feb.stop+" · Free transfers only. No Wildcard, Free Hit, Triple Captain or Bench Boost."}</p>
      {policy==="wildcard" ? <p>{"Keep five free transfers for GW"+feb.start+", the first February deadline."}</p> : null}
      <div data-testid="chip-reserve">
        <h3>Double and Blank Gameweeks</h3>
        <p>Save the second set for the confirmed DGW and BGW phase after February. Use one chip per gameweek.</p>
        <div className="jan-tip">{!schedule.verified?"Fixture list incomplete. Hold all remaining chips." :
          targets ? "Review these fixture changes before making a decision · "+targets :
          "No eligible doubles or blanks in the saved calendar. Hold all remaining chips."}</div>
        <dl>{chips.map(([key,title,advice])=><div key={key}><dt>{title}</dt>
          <dd>{spent.has(key)?"Already used":advice}</dd></div>)}</dl>
        <small>Recheck the official schedule before committing. Mission Control cannot play chips.</small>
      </div>
    </div>;
  }
  const w = chipWindows(ctx.live);
  const used = (ctx.live.history && ctx.live.history.chips) || [];
  const expiry = WEEKLY.chips ? WEEKLY.chips.set1_expires_gw : 19;
  // E-291. The wildcard week is a planning decision. An expired or used
  // wildcard must not look like a new instruction, even on an older snapshot.
  const usedWc = used.find(function (x) { return x && /^(wildcard|wc)$/i.test(x.name) && Number(x.event) > 0 && Number(x.event) <= expiry; });
  const setEnd = (ctx.live.events || []).find(function (e) { return e && Number(e.id) === expiry; });
  const closeAt = setEnd && msOf(setEnd.deadline_time);
  const setClosed = ctx.nextEvent > expiry || !!(closeAt && ctx.now >= closeAt);
  const wcText = usedWc ? "played in GW" + usedWc.event : setClosed ? "window closed" : "planned for GW" + MANAGER_CHIPS.wc1Gw;
  const regrets = sec("ch-regret") ? ["TC", "BB", "FH", "WC"].map(function (c) { return chipRegret(c, ctx, {}); }) : [];
  const solve = sec("ch-solver") ? chipSolver(ctx, {}) : null;
  // A stale feed can still call GW19 the next week after the deadline.
  // Keep the solver's second-set fixture checks and retire expired first-set choices.
  const eligible = function (a) {
    return !policy || (a.set === 1 ? policy === "wildcard" && a.chip === "WC" && !setClosed && !usedWc :
      ctx.live.events.some(e => e.id === a.event && msOf(e.deadline_time) > ctx.now));
  };
  const assignments = solve ? solve.plan.filter(eligible) : [];
  const cv = chipsTabView(ctx.live, ctx.nextEvent, props.mc);   // page review finding 4
  const chipT = !policy && sec("ch-now") && landingPlanView(props.mc, ctx, { locked: !!(ui.reveals || {})["wc-lock"], overrides: overrideCount(ctx) }).state === "solved" ? chipTimelineView(props.mc, ctx) : [];
  return (
    <div>
      <Section id="ch-now" game="Classic" title="Chips" open={sec("ch-now")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="ch-now">
        {policy ? commitment : <>
        {chipT.length ? (
          <div className="panel" data-testid="ch-timeline">
            <div className="panel-k">The plan's chips, with their deadlines (SAST)</div>
            {chipT.map(function (c) { return <KV key={"ct-" + c.gw} k={c.chip} v={"GW" + c.gw + (c.when ? ", by " + c.when : "")} tone="go" />; })}
          </div>
        ) : null}
        <SolvedNote mc={props.mc} ctx={ctx} reveals={ui.reveals} where="chips" text="The windows, the table and the regret figures below are the app's own quick model, which does not know the solver's weeks; where they disagree, the solved plan stands." />
        <KV k={setClosed ? "Set one expired" : "Set one expires"} v={"GW" + expiry + " deadline"} />
        <div data-testid="ch-rule"><KV k="Chip plan" v={"Search from GW" + MANAGER_CHIPS.chipsFrom + " · Wildcard 1 " + wcText} tone={usedWc || setClosed ? "" : "go"} /></div>
        <div data-testid="ch-used"><KV k="Used so far" v={used.length ? cv.usedText : "none"} /></div>
        {(function () {
          const quick = [
            <KV key="q-d" k="Doubles confirmed" v={w.doubles.length ? w.doubles.map(function (d) { return "GW" + d.event; }).join(", ") : "none"} />,
            <KV key="q-b" k="Blanks confirmed" v={w.blanks.length ? w.blanks.map(function (b) { return "GW" + b.event; }).join(", ") : "none"} />,
            <KV key="q-w" k={"This week, the app's own model"} v={plan.kind === "wildcard" ? "Wildcard 1" : "no chip"} tone={plan.kind === "wildcard" ? "go" : ""} />,
            <div key="q-n" className="note" data-testid="ch-wait">{!w.doubles.length && !w.blanks.length && cv.waitNote ? cv.waitNote : w.recommendation.note}</div>,
            <div key="q-t" className="dim">Windows are counted from the published fixture list, never assumed. <Tier k="T0" /> fixtures</div>
          ];
          /* first sight (30 Nov 2026): with the solved plan's dated chips on top, the quick model's fixture-window view
             (which does not know the solver's weeks) sits behind a labelled reveal instead of contradicting it in plain view */
          return chipT.length ? <Reveal id="ch-quick" label="The quick model's fixture windows" open={!!ui.reveals["ch-quick"]} onToggle={on.rev}>{quick}</Reveal> : quick;
        })()}
        </>}
        </Guard>
      </Section>

      <Section id="ch-solver" game="Classic" title="Chip solver" open={sec("ch-solver")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="ch-solver">
        {solve ? (
          <div>
            <KV k="Set one" v={"GW" + solve.sets[0].from + " to the GW" + solve.sets[0].to + " deadline"} />
            <KV k="Set two" v={"GW" + solve.sets[1].from + " to GW" + solve.sets[1].to} />
            {policy ? <p className="note">Hold set two for confirmed doubles and blanks after February. Review Wildcard 2 separately once the fixtures are confirmed.</p> : null}
            <KV k="Confirmed windows" v={solve.confirmed ? solve.doubles.length + " doubles, " + solve.blanks.length + " blanks" : "none"} tone={solve.confirmed ? "go" : "out"} />
            {assignments.length ? (
              <div className="tbl">
                <Row head cols="44px 44px 52px minmax(0,1fr)">
                  <span>Chip</span><span className="rt">Set</span><span className="rt">GW</span><span className="rt">Worth</span>
                </Row>
                {assignments.map(function (a) {
                  return (
                    <Row key={"cs-" + a.set + a.chip} cols="44px 44px 52px minmax(0,1fr)">
                      <span>{a.chip}</span>
                      <span className="rt dim">{a.set}</span>
                      <span className="rt">{a.event}</span>
                      <span className="rt">{one(a.value)} pts</span>
                    </Row>
                  );
                })}
              </div>
            ) : <div className="panel-v">Nothing is assigned.</div>}
            <div className="note note-w">{solve.windowNote}</div>
            {!policy && cv.solverNote ? <div className="note" data-testid="ch-solver-spent">{cv.solverNote}</div> : null}
            <Reveal id="ch-solver-how" label="How each one is priced" open={!!ui.reveals["ch-solver-how"]} onToggle={on.rev}>
              {solve.candidates.filter(eligible).map(function (c) {
                return <div key={"cw-" + c.set + c.chip + c.event}>{c.chip} in GW{c.event}, set {c.set}: {one(c.value)} points — {c.basis}. {c.detail}.</div>;
              })}
              <div>Bench Boost is the sum of the bench in that gameweek, Triple Captain the extra multiple on the best single fixture, Free Hit the best eleven available in a blank minus your own, and the Wildcard the deficit the timing model already computes. The Free Hit figure is an upper bound: the replacement eleven applies neither the budget nor the three-per-club cap.</div>
              <div>The two sets are solved together, not one at a time: a chip is used once per set, inside that set's expiry, and never two chips in one gameweek.</div>
            </Reveal>
            <div className="dim">Doubles and blanks are counted from the published fixture list, one fixture at a time, and never assumed. <Tier k="T0" /> fixtures</div>
          </div>
        ) : null}
        </Guard>
      </Section>

      <Section id="ch-regret" game="Classic" title="Regret, chip by chip" open={sec("ch-regret")} onToggle={on.sec}>
        <Guard ctx={ctx} onConfirm={props.onConfirm} where="ch-regret">
        <div className="tbl">
          <Row head cols="44px 52px 52px minmax(0,1fr)">
            <span>Chip</span><span className="rt">Now</span><span className="rt">Later</span><span className="rt">Verdict</span>
          </Row>
          {regrets.map(function (r) {
            const sp = cv.spent[r.chip], pn = cv.planChip === r.chip && (!policy || (policy === "wildcard" && r.chip === "WC" && !setClosed));
            const hold = policy && !(policy === "wildcard" && r.chip === "WC" && !setClosed);
            return (
              <Row key={r.chip} cols="44px 52px 52px minmax(0,1fr)">
                <span>{r.chip}</span>
                <span className="rt">{sp || pn ? "—" : one(r.useNow)}</span>
                <span className="rt">{sp || pn ? "—" : one(r.bestLater)}</span>
                <span className={"rt " + (r.verdict === "use" && !sp && !pn && !hold ? "go" : "dim")} data-testid={sp || pn ? "ch-regret-played" : undefined}>{sp ? "played GW" + sp : pn ? "the plan plays it this week" : hold ? "hold" : r.verdict}</span>
              </Row>
            );
          })}
        </div>
        <div className="dim">{policy ? "These are model estimates. Only Wildcard 1 is eligible before its deadline. Reserve set two for confirmed doubles and blanks after February." : "Now is what the chip is worth this week; later is the best confirmed window. With no double or blank scheduled, later is zero and holding costs whatever this week was worth." + cv.regretNote} <Tier k="model" /></div>
        </Guard>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ tab: lab */

/* The engine now publishes each model's per-transition Spearman (tournament().models[].
   perTransition), so this reads the engine's own numbers rather than recovering them from the
   running mean. Nothing is recomputed here. */
function tourTransitions(live, tour) {
  const out = [];
  try {
    const t = tour && Array.isArray(tour.models) ? tour : tournament(live);
    const keys = live && live.gw && typeof live.gw === "object"
      ? Object.keys(live.gw).map(Number).filter(function (n) { return isFinite(n); }).sort(function (a, b) { return a - b; })
      : [];
    const n = Number(t.transitions) || 0;
    for (let i = 0; i < n; i++) {
      const from = keys[i] === undefined ? i + 1 : keys[i];
      const to = keys[i + 1] === undefined ? from + 1 : keys[i + 1];
      const row = { label: from + " to " + to, rho: {} };
      t.models.forEach(function (m) {
        const v = Array.isArray(m.perTransition) && m.perTransition.length > i ? m.perTransition[i] : null;
        row.rho[m.key] = v === undefined ? null : v;
      });
      out.push(row);
    }
  } catch (e) { return out; }
  return out;
}

/* ------------------------------------------------------------------ v110 §5 D6 · the Lab: method, limits, dated sources

   Ports the kit's vLab (the kit's ui.js 357–375) and backtestHtml (376–392) into four closed Lab sections: lab-method,
   lab-backtest, lab-limits and lab-sources. Every figure is read when the section draws, from MC (the baked block and its
   model block), PLAN (the solve, pipeline/plan.cjs), PRE (the build, pipeline/precompute.cjs) and the ported engine's own
   fit (E.calib, E.CFG); none is typed (v110 §1.7). A line that carries a game's figure names its game and never both
   (§1.1, Part N3); model figures carry the model tier. Times are SAST (UTC+2), a UTC time quoted inside a source's own
   note included. Free transfers, hits and bank are never read from the solver's own fields here either (§6). The
   helpers are total: junk in any slot gives the empty view or an empty string, never a throw. */

/* "GW3, GW4 and GW5" from a list of gameweek numbers; anything that is not a whole gameweek is dropped. */
function labGwList(list) {
  const g = (Array.isArray(list) ? list : []).filter(function (x) { return typeof x === "number" && isFinite(x) && x === Math.trunc(x) && x >= 1 && x <= 38; })
    .map(function (x) { return "GW" + x; });
  return g.length < 2 ? g.join("") : g.slice(0, -1).join(", ") + " and " + g[g.length - 1];
}

/* A source's own note may quote a time in UTC ("pulled 26 Sep 17:15Z"); the app shows every time in SAST, so the time
   is moved to UTC+2 with its date (the year is the research's own), and a bare time is moved on the clock. */
function labSastText(s, year) {
  if (typeof s !== "string") return "";
  const y = typeof year === "number" && isFinite(year) && year >= 2000 && year <= 2200 ? Math.trunc(year) : null;
  const mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = function (n) { return String(n).padStart(2, "0"); };
  const dated = s.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}):(\d{2}) ?(?:Z|UTC)\b/g, function (all, d, mon, h, mi) {
    if (y === null || Number(h) > 23 || Number(mi) > 59) return all;
    const t = Date.UTC(y, mons.indexOf(mon), Number(d), Number(h), Number(mi)) + 2 * 3600000;
    if (!isFinite(t)) return all;
    const x = new Date(t);
    return x.getUTCDate() + " " + mons[x.getUTCMonth()] + " " + pad(x.getUTCHours()) + ":" + pad(x.getUTCMinutes()) + " SAST";
  });
  return dated.replace(/\b(\d{1,2}):(\d{2}) ?(?:Z|UTC)\b/g, function (all, h, mi) {
    const hh = Number(h) + 2;
    if (Number(h) > 23 || Number(mi) > 59) return all;
    return pad(hh % 24) + ":" + mi + " SAST" + (hh >= 24 ? " the next day" : "");
  });
}

/* What the four sections show. mc is App's { MC, PLAN, PRE, E }. */
function labView(mc) {
  const empty = { ok: false, none: "The ported engine and its data blocks are not in this build, so there is nothing to show here.",
    method: [], bt: null, limits: [], build: [], deskHead: "", desk: [], solve: [] };
  try {
    const MC = mc && typeof mc === "object" && mc.MC && typeof mc.MC === "object" ? mc.MC : null;
    if (!MC || !MC.gw || typeof MC.gw !== "object") return empty;
    const E = mc.E && typeof mc.E === "object" ? mc.E : null;
    const PLAN = mc.PLAN && typeof mc.PLAN === "object" ? mc.PLAN : {};
    const PRE = mc.PRE && typeof mc.PRE === "object" ? mc.PRE : {};
    const fin = function (x) { return typeof x === "number" && isFinite(x); };
    const f1 = function (x) { return fin(x) ? (x < 0 ? "−" : "") + Math.abs(x).toFixed(1) : "—"; };
    const f2 = function (x) { return fin(x) ? (x < 0 ? "−" : "") + Math.abs(x).toFixed(2) : "—"; };
    const kx = function (x) { return fin(x) ? String(Math.round(x * 100) / 100) : "—"; };
    const pct2 = function (x) { return fin(x) ? (x * 100).toFixed(2) + "%" : "—"; };
    const n0 = function (x) { return fin(x) ? String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—"; };
    const secsT = function (x) { return !fin(x) ? "—" : x < 1 ? "under a second" : Math.round(x) + " s"; };
    const when = function (iso) { const t = sastDate(iso); return t ? t + " SAST" : ""; };
    const txt = function (x) { return typeof x === "string" ? x.slice(0, 400) : ""; };
    const plural = function (n, one, many) { return n === 1 ? one : many; };
    const POSN = { 1: "Goalkeepers", 2: "Defenders", 3: "Midfielders", 4: "Forwards" };
    const intel = MC.intel && typeof MC.intel === "object" ? MC.intel : {};
    const next = fin(MC.gw.next) ? MC.gw.next : null, lastDone = fin(MC.gw.lastDone) ? MC.gw.lastDone : null;
    const pl = PLAN.plan && typeof PLAN.plan === "object" && PLAN.plan.ok === true && Array.isArray(PLAN.plan.weeks) && PLAN.plan.weeks.length &&
      PLAN.plan.weeks.every(function (w) { return w && fin(w.gw); }) ? PLAN.plan : null;
    const w0 = pl ? pl.weeks[0].gw : null, wN = pl ? pl.weeks[pl.weeks.length - 1].gw : null;
    const hash = typeof PLAN.hash === "string" ? PLAN.hash.slice(0, 64) : "", preHash = typeof PRE.hash === "string" ? PRE.hash.slice(0, 64) : "";
    const same = hash !== "" && hash === preHash;
    const src = PLAN.source && typeof PLAN.source === "object" ? PLAN.source : {};
    const model = MC.model && typeof MC.model === "object" ? MC.model : {};
    const bt = model.backtest && typeof model.backtest === "object" ? model.backtest : null;
    const calib = model.calib && typeof model.calib === "object" ? model.calib : {};
    const corr = function (k) { const c = Number(calib[k]); return isFinite(c) ? c : 1; };
    const byPos = bt && bt.points && bt.points.byPos && typeof bt.points.byPos === "object" ? bt.points.byPos : {};
    const keys = Object.keys(byPos).filter(function (k) { return POSN[k] && byPos[k] && typeof byPos[k] === "object" && fin(byPos[k].ratio); }).sort();
    const corrected = keys.filter(function (k) { return Math.abs(corr(k) - 1) > 1e-9; });
    const alone = keys.filter(function (k) { return corrected.indexOf(k) < 0; });
    /* "only halfway" is a claim about the numbers, so it is checked on them: each correction is 1 + half the observed gap */
    const halfway = corrected.length > 0 && corrected.every(function (k) { return Math.abs(corr(k) - (1 + (byPos[k].ratio - 1) / 2)) <= 0.0015; });
    const excl = keys.length > 0 && keys.every(function (k) {
      const x = byPos[k]; return (Math.abs(corr(k) - 1) > 1e-9) === (fin(x.lo) && fin(x.hi) && (x.lo > 1 || x.hi < 1));
    });
    const btWeeks = bt ? labGwList(bt.weeks) : "";
    const cal = E && E.calib && typeof E.calib === "object" ? E.calib : null;
    const cfg = E && E.CFG && typeof E.CFG === "object" ? E.CFG : {};
    const d = MC.draft && typeof MC.draft === "object" ? MC.draft : {};
    const v = { ok: true, none: "", method: [], bt: null, limits: [], build: [], deskHead: "", desk: [], solve: [] };
    const add = function (head, text) { if (text) v.method.push({ head: head, text: text }); };

    // ── how the numbers are made
    add("Team strength.", "Each side's attack and defence start from what the game's own prices say about its most expensive attackers and " +
      "defenders, then move toward this season's opponent-adjusted expected goals, with actual goals given the smaller share. The season's " +
      "share grows with every match played" + (lastDone !== null ? "; " + lastDone + plural(lastDone, " played gameweek is", " played gameweeks are") + " in so far." : "."));
    if (cal && fin(cal.n) && cal.n > 0) {
      add("Bookmaker prices.", "The price-to-strength exponents are fitted so the ratings reproduce " + cal.n + " bookmaker-implied numbers" +
        (labGwList(cal.weeks) ? " from " + labGwList(cal.weeks) : "") + ": attack exponent " + kx(cal.ka) + ", defence exponent " + kx(cal.kd) +
        (fin(cal.rmse) ? ", and the typical miss is " + Math.round(cal.rmse * 100) + "% per number" : "") + ". Match prices become goals for each " +
        "side by removing the bookmaker's margin and fitting the scoreline odds; where a market number exists, it replaces the model.");
    } else add("Bookmaker prices.", "No bookmaker-implied number reached the fit in this build, so the ratings rest on prices and this season's matches alone.");
    add("Players.", "Expected goals and assists per 90 minutes this season, pulled toward a price-based prior" +
      (fin(cfg.kShrink) ? " worth " + cfg.kShrink + " matches" : "") + " and scaled by the fixture. Clean sheets, goals conceded, saves, bonus, " +
      "defensive contributions and cards are all priced in.");
    if (keys.length) {
      const said = corrected.map(function (k) { return POSN[k].toLowerCase() + " ×" + corr(k).toFixed(3) + " for an observed " + f2(byPos[k].ratio); });
      const left = alone.map(function (k) { return POSN[k].toLowerCase(); });
      const leftTxt = left.length ? (left.length < 2 ? left[0] : left.slice(0, -1).join(", ") + " and " + left[left.length - 1]) + " are left alone" +
        (excl ? " because their range includes 1" : "") : "";
      add("Backtest and correction.", "Each data refresh re-forecasts " + (btWeeks || "the played gameweeks") + " from what was known before each deadline and " +
        "scores the forecasts (the table below). Position corrections come only from that evidence" + (excl ? ", only where the 90% range excludes 1" : "") +
        (halfway ? ", and only halfway: " : ": ") + (said.length ? said.join(", ") : "none applies in this build") + (leftTxt ? "; " + leftTxt : "") +
        ". A correction scales everything except the appearance points.");
    }
    const st = intel.start && typeof intel.start === "object" && next !== null && intel.start[String(next)] && typeof intel.start[String(next)] === "object"
      ? Object.keys(intel.start[String(next)]).length : 0;
    add("Minutes.", "Recent starts weigh more than old ones. Official flags set availability, and return dates switch a player back on in the " +
      "right gameweek. Where dated reporting runs ahead of an official flag, or two predicted line-up pages differ from the model, a dated override from the desk research is used instead" +
      (next !== null ? ": " + st + plural(st, " dated override is", " dated overrides are") + " in force for GW" + next + "." : "."));
    if (pl) {
      const pa = pl.params && typeof pl.params === "object" ? pl.params : {};
      const wts = [];
      if (fin(pa.decay)) wts.push("each week counts " + pa.decay + " of the week before");
      if (fin(pa.benchW)) wts.push("the outfield bench counts " + pa.benchW + " of its points");
      if (fin(pa.tau)) wts.push("every transfer carries a " + pa.tau + "-point friction");
      if (fin(pa.ftValue)) wts.push("each free transfer still banked at the end is worth " + pa.ftValue);
      add("Classic plan.", "One mixed-integer programme over every gameweek from GW" + w0 + " to GW" + wN + ": the squad, the eleven, the captain, " +
        "every transfer and hit, the free-transfer bank and the chip weeks are decided together." +
        (wts.length ? " In the objective " + (wts.length < 2 ? wts[0] : wts.slice(0, -1).join(", ") + " and " + wts[wts.length - 1]) + "." : "") +
        (fin(pl.detail) ? " Transfers are planned week by week for " + pl.detail + " gameweeks, then the squad is held to GW" + wN + "." : ""));
      add("Why it solves on one core.", "Only squad membership is integer. Given a whole squad, the eleven, the armband, the chip flags and the buy " +
        "and sell flows form a totally unimodular system, so their optimum comes out whole on its own and the search only has to branch on squads." +
        (fin(pl.gap) && fin(pl.secs) ? " This Classic plan was proved within " + pct2(pl.gap) + " of the best possible in " + Math.round(pl.secs) + " seconds." : ""));
    } else {
      add("Classic plan.", "No solved Classic plan is in this build. The optimiser is one mixed-integer programme over every gameweek to the " +
        "chip deadline, with only squad membership integer; until a solve for this data lands, the quick search on the Classic tab answers.");
    }
    if (hash && pl) {
      add("Solved off the phone.", "The solve runs detached on the build machine and writes its output after every stage; the app never solves, " +
        "it reads the committed plan. The plan carries the content hash of the data it was solved on, " + hash + ", and is shown only while " +
        "that matches this build's hash" + (same ? ", which it does." : preHash ? ": this build's is " + preHash + ", so the solved plan is set aside." : ": this build carries none, so the solved plan is set aside."));
    }
    const rp = PLAN.replay && typeof PLAN.replay === "object" && Array.isArray(PLAN.replay.weeks) ? PLAN.replay : null;
    if (pl && rp) {
      const nd = Array.isArray(rp.differences) ? rp.differences.length : 0;
      add("Replayed, not read.", "Free transfers, hits and the bank come from a week-by-week replay of the Classic ledger under the game's rules, " +
        "never from the solver's own variables, which are only upper bounds. " + (rp.agrees === true && nd === 0
          ? "The replay agrees with the solve on all " + rp.weeks.length + " planned weeks."
          : "The replay differs from the solve on " + Math.max(1, nd) + " of " + rp.weeks.length + " planned weeks, and the replay is what is shown."));
    }
    const dr = PLAN.draft && typeof PLAN.draft === "object" && PLAN.draft.ok === true ? PLAN.draft : null;
    const dIf = PLAN.draftIfTaken && typeof PLAN.draftIfTaken === "object" && PLAN.draftIfTaken.ok === true ? PLAN.draftIfTaken : null;
    const ahead = txt(PLAN.draftAhead);
    if (dr) {
      const dw = Array.isArray(dr.weeks) ? dr.weeks.filter(fin) : [];
      add("Draft roster.", "Solved the same way" + (dw.length ? " to GW" + dw[dw.length - 1] : "") + ", as the best fifteen from your roster plus " +
        "every claimable player, with the eleven re-picked each week and a small cost on every player brought in. " + f1(dr.base) + " expected Draft points as " +
        "the roster stands, " + f1(dr.value) + " solved" + (dIf && ahead ? ", and " + f1(dIf.value) + " if " + ahead + ", ahead of you in the waiver " +
        "order, takes what the model expects it to." : "."));
    } else add("Draft roster.", "No solved Draft roster is in this build; the Draft tab's own search answers until one lands.");
    const act = d.activity && typeof d.activity === "object" ? d.activity : {};
    const claims = Object.keys(act).reduce(function (s, t) { const c = act[t] && fin(act[t].claims) ? act[t].claims : 0; return s + c; }, 0);
    const runs = (Array.isArray(d.waiverRuns) ? d.waiverRuns.filter(fin) : []).slice().sort(function (a, b) { return a - b; });
    add("Waivers.", "Draft claims settle the way this league's own log shows: in rounds, in the order read from the league's waiver picks, each " +
      "manager's claims tried in the order lodged until one lands, “already claimed” checked before “drop already gone”, and nobody sent to " +
      "the bottom after a success." + (claims > 0 && runs.length ? " Every build replays the league's own " + claims + " claims from the GW" + runs[0] +
      " to GW" + runs[runs.length - 1] + " waiver runs and must reproduce each result before it ships." : ""));
    const cs = PRE.classicSim && typeof PRE.classicSim === "object" ? PRE.classicSim : null;
    const hh = PRE.h2h && typeof PRE.h2h === "object" ? PRE.h2h : null;
    const cl = PRE.claims && typeof PRE.claims === "object" ? PRE.claims : null;
    const sims = [];
    if (cs && fin(cs.gw) && fin(cs.draws)) sims.push("Classic GW" + cs.gw + ": " + n0(cs.draws) + " runs.");
    if (hh && fin(hh.gw) && fin(hh.draws)) sims.push("Draft GW" + hh.gw + " head-to-head: " + n0(hh.draws) + " runs.");
    if (cl && Array.isArray(cl.orderings) && cl.orderings.length && fin(cl.runs)) sims.push("Draft claims: " + (cl.record ? "the list decided by hand, valued over " + n0(cl.runs) + " runs, which do not choose it."
      : cl.rule === "week-first" ? cl.orderings.length + " lists compared, " + n0(cl.runs) + " runs each; the one with the most expected points in the coming gameweek is lodged."
      : cl.orderings.length + " lodging orders, " + n0(cl.runs) + " runs each, with the deterministic stress test choosing the order."));
    add("Simulation.", "Each run draws every scoreline, then deals goals and assists to players by their share, so team-mates rise and fall " +
      "together; substitutes come on in bench order, as in the real game." + (sims.length ? " " + sims.join(" ") : ""));
    add("Two engines.", "The quick searches on the Classic and Draft tabs are the app's own greedy engine, run on your phone for what-if checks, " +
      "and so are the tournament, the minutes model and the team-strength table further down. Where both engines answer the same question, the " +
      "solved answer leads and the app's own sits behind a labelled reveal.");

    // ── the backtest by position
    if (bt && keys.length) {
      const mi = bt.minutes && typeof bt.minutes === "object" ? bt.minutes : null;
      const go = bt.goals && typeof bt.goals === "object" ? bt.goals : null;
      const all = bt.points && bt.points.all && typeof bt.points.all === "object" ? bt.points.all : null;
      const bands = mi && Array.isArray(mi.buckets) ? mi.buckets.filter(function (b) { return b && fin(b.n) && b.n > 0 && fin(b.pred) && fin(b.act); }) : [];
      const band = bands.length ? Math.round(100 * Math.max.apply(null, bands.map(function (b) { return Math.abs(b.pred - b.act); }))) : null;
      const ll = go && fin(go.logLik) && fin(go.logLikNaive) ? go.logLik - go.logLikNaive : null;
      v.bt = {
        lede: "Each of " + (btWeeks || "the played gameweeks") + " is forecast again from what was known before its deadline, then scored against what " +
          "happened. Points are judged only for players who started, so injuries the model could not see do not distort the result; who starts " +
          "is judged separately.",
        rows: keys.map(function (k) {
          const x = byPos[k];
          return { key: k, name: POSN[k], starts: fin(x.n) ? String(x.n) : "—", pred: f1(x.meanPred), act: f1(x.meanAct),
            ratio: f2(x.ratio) + " (" + f2(x.lo) + "–" + f2(x.hi) + ")", corr: corrected.indexOf(k) >= 0 ? "×" + corr(k).toFixed(3) : "none",
            rank: f2(x.rho) + " / " + f2(x.rhoNaive), err: f1(x.mae) + " / " + f1(x.maeNaive) };
        }),
        all: all && fin(all.rho) && fin(all.rhoNaive) && fin(all.n) ? "All positions: rank correlation " + f2(all.rho) + " against " + f2(all.rhoNaive) +
          " naive over " + n0(all.n) + " starts." : "",
        minutes: mi && fin(mi.brier) && fin(mi.brierNaive) && fin(mi.n) ? "Who starts: Brier score " + mi.brier.toFixed(3) + " against " +
          mi.brierNaive.toFixed(3) + " for “same as last week” (lower is better), over " + n0(mi.n) + " player-weeks" +
          (band !== null ? "; forecast start chances land within " + band + " points of the observed rate in every band." : ".") : "",
        goals: ll !== null && fin(go.n) ? "Team goals: log-likelihood " + f1(go.logLik) + " against " + f1(go.logLikNaive) + " for a flat league " +
          "average over " + go.n + " matches; " + (Math.abs(ll) < 2 ? "no measurable difference yet on a sample this small." : ll > 0
            ? "the model is ahead." : "the flat average is ahead.") : "",
        note: (halfway && excl ? "A correction is applied only where the 90% range excludes 1, at half the observed gap. " : "") +
          "The naive benchmark is each player's points per start so far."
      };
    }

    // ── what it cannot see
    v.limits.push("The solved plan, the claims sheet and every figure baked into this build are fixed when it is built" +
      (when(PRE.at) ? ", " + when(PRE.at) : "") + ". The Refresh panel above can check flags and prices; it never re-solves the plan, and a new " +
      "plan needs a rebuild from the feeds.");
    const ev = Array.isArray(MC.gw.events) ? MC.gw.events.filter(function (e) { return e && e.id === next; })[0] : null;
    if (next !== null) v.limits.push("Your saved Classic team for GW" + next + " stays private until its deadline" + (ev && when(ev.dl) ? ", " + when(ev.dl) : "") +
      ". The plan starts from your last published team" + (lastDone !== null ? ", GW" + lastDone : "") + ", which is also your current fifteen unless " +
      "you have made transfers since.");
    v.limits.push("Rivals' Draft elevens publish only after each deadline. Before then the " + (hh && fin(hh.gw) ? "GW" + hh.gw + " " : "") +
      "head-to-head assumes " + (hh && txt(hh.opp) && hh.theirSaved !== true ? txt(hh.opp) + " fields its" : "each rival fields their") + " best eleven.");
    if (lastDone !== null) v.limits.push("A sample of " + lastDone + plural(lastDone, " played gameweek", " played gameweeks") + " is small: " +
      "early-season projections lean on prices and sharpen each week.");
    const O = intel.odds && typeof intel.odds === "object" ? intel.odds : {};
    const fixt = Array.isArray(MC.fixtures) ? MC.fixtures : [];
    const cover = next === null ? [] : Object.keys(O).map(Number).filter(function (g) { return fin(g) && g >= next; }).sort(function (a, b) { return a - b; })
      .map(function (g) {
        const fx = fixt.filter(function (f) { return f && f.gw === g; });
        const rows = Array.isArray(O[g]) ? O[g] : Array.isArray(O[String(g)]) ? O[String(g)] : [];
        const have = rows.filter(function (r) { return Array.isArray(r) && fx.some(function (f) { return f.h === r[0] && f.a === r[1]; }); }).length;
        return { g: g, have: have, all: fx.length };
      }).filter(function (c) { return c.have > 0; });
    const coverTxt = cover.map(function (c) { return "GW" + c.g + " (" + c.have + " of " + c.all + " matches)"; });
    const lastCov = cover.length ? cover[cover.length - 1].g : next;
    const cEnd = pl ? wN : fin(cfg.classicEnd) ? cfg.classicEnd : null, dEnd = fin(cfg.draftEnd) ? cfg.draftEnd : null;
    if (next !== null) v.limits.push("Bookmaker prices are loaded for " + (coverTxt.length ? (coverTxt.length < 2 ? coverTxt[0] : coverTxt.slice(0, -1).join(", ") +
      " and " + coverTxt[coverTxt.length - 1]) : "no gameweek yet") + ". From GW" + (cover.length ? lastCov + 1 : next) + " the team ratings carry the fixtures" +
      (cEnd !== null && dEnd !== null ? ", to GW" + cEnd + " in Classic and GW" + dEnd + " in Draft" : "") + "; add prices on the Odds tab as they appear.");

    // ── sources, dated, and how the plans were solved
    if (when(MC.asOf)) v.build.push("Official Fantasy Premier League and FPL Draft public feeds, pulled " + when(MC.asOf) + ".");
    if (when(model.at)) v.build.push("Backtest and position corrections fitted " + when(model.at) + ".");
    if (preHash) v.build.push("This build, " + APP_VERSION + "," + (when(PRE.at) ? " " + when(PRE.at) : "") + "; content hash " + preHash + (same ? ", the same as the solved plan's." : hash
      ? "; the solved plan's is " + hash + ", so it is set aside." : "; no solved plan carries one."));
    const yr = (function () { const t = Date.parse(typeof intel.asOf === "string" ? intel.asOf : MC.asOf); return isFinite(t) ? new Date(t).getUTCFullYear() : null; })();
    v.desk = (Array.isArray(intel.sources) ? intel.sources : []).map(function (s) { return labSastText(txt(s), yr); }).filter(Boolean).slice(0, 60);
    v.deskHead = v.desk.length ? "Desk research" + (when(intel.asOf) ? ", dated " + when(intel.asOf) : "") + ", each note from the source it names:" : "";
    const sol = function (r) { return r && typeof r === "object" && r.ok === true && fin(r.gap) && fin(r.secs) ? "within " + pct2(r.gap) + " in " + secsT(r.secs) : ""; };
    if (pl) v.solve.push("Classic plan: solved" + (when(PLAN.at) ? " " + when(PLAN.at) : "") + (txt(src.data) ? " from " + txt(src.data) : "") +
      (sol(pl) ? ", proved " + sol(pl) : "") + (txt(src.solvedBy) ? " (kept: " + txt(src.solvedBy) + ")" : "") + ".");
    else v.solve.push("Classic plan: no solve for this data is in this build.");
    if (pl && sol(PLAN.noWildcard)) v.solve.push("Classic, no wildcard before GW" + wN + ": " + sol(PLAN.noWildcard) + ".");
    if (pl && sol(PLAN.undecayed)) v.solve.push("Classic, every week weighted equally: " + sol(PLAN.undecayed) + ".");
    const tm = PLAN.timing && typeof PLAN.timing === "object" ? PLAN.timing : null;
    if (pl && tm) {
      const parts = ["now", "later", "never"].filter(function (k) { return sol(tm[k]); }).map(function (k) { return k + " " + sol(tm[k]); });
      if (tm.latest && tm.latest.constructed === true && fin(tm.latest.total)) parts.push("latest built from never, not solved");
      if (parts.length) v.solve.push("Classic wildcard timing, solved" + (when(tm.at) ? " " + when(tm.at) : "") + ": " + parts.join(", ") + ".");
    }
    if (pl && txt(src.longSolve)) v.solve.push("Classic, a longer re-solve: " + txt(src.longSolve) + ".");
    if (pl && txt(src.timingFold)) v.solve.push("Classic wildcard timing, pipeline note: " + txt(src.timingFold) + ".");
    if (dr && fin(dr.secs)) v.solve.push("Draft roster: solved in " + secsT(dr.secs) + (dIf && fin(dIf.secs) ? "; again with " + (ahead ? ahead + "'s" : "the manager ahead's") +
      " modelled claims taken first, in " + secsT(dIf.secs) : "") + ".");
    return v;
  } catch (e) { return empty; }
}

/* E-293: what the tournament panel says about promotion, read from the engine's own gates. A model
   can clear the shared gate and still drive nothing, because no tournament model is wired to the plan;
   the panel states the gate's verdict whichever way it has gone (E-084), and never a typed count. */
function tourGateText(tour, leadRow) {
  /* total on any input (E-294): the simulation calls every top-level function with junk, and a made-up
     name or count must never print as "undefined" */
  const fin = function (x) { return typeof x === "number" && isFinite(x); };
  const obj = function (x) { return !!x && typeof x === "object" && !Array.isArray(x); };
  const n0 = function (x) { return fin(x) ? x : 0; };
  const nameOf = function (m) { return obj(m) && typeof m.name === "string" && m.name ? m.name : "A model"; };
  const clean = function (s) { return typeof s === "string" && s.length > 0 && !/undefined|NaN|\[object Object\]/.test(s); };
  const tr = obj(tour) ? tour : {};
  const ms = Array.isArray(tr.models) ? tr.models.filter(obj) : [];
  const T = n0(tr.transitions);
  const lead = obj(leadRow) ? leadRow : null;
  const passed = ms.filter(function (m) { return m.promotable === true && obj(m.gate); });
  const g0 = lead && obj(lead.gate) ? lead.gate : (ms[0] && obj(ms[0].gate) ? ms[0].gate : null);
  const need = g0 && fin(g0.need) ? g0.need : 3, hold = g0 && fin(g0.needHoldout) ? g0.needHoldout : 2;
  const wants = need + " scored transitions, " + need + " of them led and the last " + hold + " led in a row";
  const list = function (a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
  if (passed.length) {
    const bits = passed.map(function (m) { return nameOf(m) + " (" + n0(m.gate.wins) + " of " + n0(m.gate.transitions) + " led, the last " + n0(m.gate.holdout) + " in a row)"; });
    return {
      kv: "gate cleared, drives nothing", tone: "",
      line: list(bits) + (passed.length === 1 ? " has" : " have") + " cleared the shared gate (" + wants + "), and that promotes nothing: no tournament model is wired to the plan, and the switch that would wire one has not been built or tested" +
        (tr.promotableCrps === true ? "" : "; read on CRPS, the same gate has not been cleared"),
      tail: "A model that clears the gate still drives nothing until that switch is built and tested."
    };
  }
  const why = lead && obj(lead.gate) && Array.isArray(lead.gate.reasons) ? lead.gate.reasons.filter(clean).join("; ") : "";
  return {
    kv: "not yet", tone: "out",
    line: (lead ? nameOf(lead) + " leads the table and led " + n0(lead.wins) + " of the " + T + " transition" + (T === 1 ? "" : "s") : "No model has been scored yet") +
      ", and it promotes nothing: the shared gate wants " + wants + (why ? "; for the leader, " + why : ""),
    tail: "Promotion needs " + need + " transitions led with the last " + hold + " in a row, so the leader here drives nothing yet."
  };
}

function TabLab(props) {
  const ctx = props.ctx, ui = props.ui, on = props.on, state = props.state, rf = props.refresh;
  const sharing = canShareFiles();
  const dlMode = props.dl && typeof props.dl === "object" && ["plain", "pending", "viewer", "none"].indexOf(props.dl.mode) >= 0 ? props.dl.mode : "plain";
  const dlMsg = props.dl && typeof props.dl === "object" && typeof props.dl.msg === "string" ? props.dl.msg : "";
  const sec = function (id) { return openOf(ui, "lab", id); };
  const tour = sec("lab-tour") ? tournament(ctx.live) : null;
  const mwf = sec("lab-minutes") ? minutesWalkForward(ctx.live, { bins: 5 }) : null;
  const mfold = mwf ? mwf.folds.filter(function (f) { return f.fitted; }).slice(-1)[0] || null : null;
  const mterms = mwf ? minutesFit(ctx.live, 0, {}).terms : [];
  const tags = sec("lab-ts") ? overUnderTags(ctx.live) : null;
  const [imp, setImp] = React.useState("");
  const [copied, setCopied] = React.useState("");
  const [fileErr, setFileErr] = React.useState("");
  const json = JSON.stringify(state, null, 2);
  const bars = tour ? tour.models.slice().sort(function (a, b) { return (b.spearman || 0) - (a.spearman || 0); }) : [];
  const chart = bars.filter(function (m) { return m.spearman !== null; }).map(function (m) { return { name: m.name, rho: Number((m.spearman || 0).toFixed(3)) }; });
  const trans = tour ? tourTransitions(ctx.live, tour) : [];
  const scored = bars.filter(function (m) { return m.spearman !== null; });
  const lead4 = scored.slice(0, 4);
  const spread = lead4.length > 1 ? lead4[0].spearman - lead4[lead4.length - 1].spearman : 0;
  const swing = trans.length > 1 ? scored.reduce(function (mx, m) {
    const vals = trans.map(function (t) { return t.rho[m.key]; }).filter(function (v) { return v !== null && v !== undefined; });
    if (vals.length < 2) return mx;
    const d = Math.max.apply(null, vals) - Math.min.apply(null, vals);
    return d > mx ? d : mx;
  }, 0) : 0;
  const transCols = "minmax(76px,1fr) repeat(" + Math.max(1, trans.length) + ", 52px)";
  const leadRow = tour ? scored.filter(function (m) { return m.key === tour.leader; })[0] || scored[0] || null : null;
  const tg = tour ? tourGateText(tour, leadRow) : null;
  /* v110 D6: the four ported sections read the blocks only when one of them is open */
  const lv = sec("lab-method") || sec("lab-backtest") || sec("lab-limits") || sec("lab-sources") ? labView(props.mc) : null;
  const btC1 = "minmax(0,1fr) 44px 58px 50px", btC2 = "minmax(0,1fr) 108px 64px", btC3 = "minmax(0,1fr) 80px 72px";
  return (
    <div>
      <Section id="lab-data" title="Data" open={sec("lab-data")} onToggle={on.sec}>
        <KV k="Snapshot taken" v={sastText(ctx.live.fetched_at) + " SAST"} />
        <KV k="Age" v={ageText((ctx.now - msOf(ctx.live.fetched_at)) / 3600000)} />
        <KV k={ctx.hoursToDeadline <= 0 ? "Saved deadline" : "Next event"} v={"GW" + ctx.nextEvent + ", " + sastText(ctx.deadline) + " SAST"} />
        <KV k="Finished gameweeks" v={ctx.finishedGws.join(", ") || "none"} />
        <KV k="Players, teams, fixtures" v={ctx.elList.length + ", " + ctx.teamList.length + ", " + ctx.fixtures.length} />
        <div className="dim">{ctx.live.source} <Tier k="T0" /></div>
      </Section>

      <Section id="lab-refresh" title="Refresh" open={sec("lab-refresh")} onToggle={on.sec}>
        {rf.routine ? (
          <div data-testid="lab-routine">
            <div className="dim">{rf.routine.line || "Scheduled refresh: reading its last run."}</div>
            {rf.routine.err ? <div className="dim">{rf.routine.err}</div> : null}
            <div className="dim">The button below asks the build session that makes this app to pull every feed, re-solve if anything moved and republish this page. It also runs by itself once a gameweek, 48 hours before the deadline; use this button only for a manual refresh outside that window. <Tier k="T0" /> once the new page loads</div>
          </div>
        ) : null}
        {rf.dist || rf.routine ? null : <div className="dim">Model and search pairing</div>}
        {rf.dist || rf.routine ? null : (
          <select className="inp" data-testid="refresh-pair" value={state.refresh.pair} aria-label="Model and search tool"
            onChange={function (e) { rf.onPair(e.target.value); }}>
            {Object.keys(REFRESH_PAIRS).map(function (k) {
              return <option key={k} value={k}>{REFRESH_PAIRS[k].model}</option>;
            })}
          </select>
        )}
        <button className="btn" data-testid="refresh-run" onClick={rf.onRefresh} disabled={rf.busy}>
          <RefreshCw aria-hidden="true" />{rf.busy ? "Checking" : rf.routine ? "Refresh everything now" : rf.dist ? "Check for new data" : "Check flags and prices"}
        </button>
        {rf.busy ? <div className="refbar" data-testid="refbar-lab"><i /></div> : null}
        {rf.err ? <div className="err" data-testid="refresh-err">{rf.err}</div> : null}
        {rf.okMsg ? <div className="note">{rf.okMsg}</div> : null}
        {rf.routine ? null : rf.dist ? (
          <div className="dim">Asks the server for a newer build of this page. The player snapshot travels inside the page, so a newer build brings newer flags and prices. Nothing leaves this page from here. <Tier k="T0" /> once the new build loads</div>
        ) : (
          <div className="dim">One search, one JSON reply, four thousand tokens so the search results cannot eat the answer. A failure leaves the snapshot exactly as it was. <Tier k="T0" /> after it lands</div>
        )}
      </Section>

      <Section id="lab-method" title="How the numbers are made" open={sec("lab-method")} onToggle={on.sec}>
        {lv && lv.ok ? (
          <div>
            <div className="dim">The ported engine behind the solved plan, the claims sheet and the projections. A line that carries a game's figure names its game. <Tier k="model" /></div>
            <ul className="labl" data-testid="lab-method-list">
              {lv.method.map(function (m, i) { return <li key={"lm" + i}><b>{m.head}</b> {m.text}</li>; })}
            </ul>
          </div>
        ) : <div className="dim">{lv ? lv.none : ""}</div>}
      </Section>

      <Section id="lab-backtest" title="Backtest by position" open={sec("lab-backtest")} onToggle={on.sec}>
        {lv && lv.ok && lv.bt ? (
          <div>
            <div className="dim">{lv.bt.lede} <Tier k="model" /></div>
            <div className="tbl labt" data-testid="lab-bt-points">
              <Row head cols={btC1}><span>Given a start</span><span className="rt">Starts</span><span className="rt">Forecast</span><span className="rt">Actual</span></Row>
              {lv.bt.rows.map(function (r) {
                return (
                  <Row key={"bp" + r.key} cols={btC1}>
                    <span className="nm">{r.name}</span><span className="rt">{r.starts}</span><span className="rt">{r.pred}</span><span className="rt">{r.act}</span>
                  </Row>
                );
              })}
            </div>
            <div className="tbl labt" data-testid="lab-bt-ratio">
              <Row head cols={btC2}><span>Position</span><span className="rt">Actual ÷ forecast, 90% range</span><span className="rt">Correction applied</span></Row>
              {lv.bt.rows.map(function (r) {
                return (
                  <Row key={"br" + r.key} cols={btC2}>
                    <span className="nm">{r.name}</span><span className="rt">{r.ratio}</span><span className="rt">{r.corr}</span>
                  </Row>
                );
              })}
            </div>
            <div className="tbl labt" data-testid="lab-bt-rank">
              <Row head cols={btC3}><span>Position</span><span className="rt">Rank corr. model / naive</span><span className="rt">Error model / naive</span></Row>
              {lv.bt.rows.map(function (r) {
                return (
                  <Row key={"bk" + r.key} cols={btC3}>
                    <span className="nm">{r.name}</span><span className="rt">{r.rank}</span><span className="rt">{r.err}</span>
                  </Row>
                );
              })}
            </div>
            <div className="labn" data-testid="lab-bt-notes">
              {lv.bt.all ? <div>{lv.bt.all}</div> : null}
              {lv.bt.minutes ? <div>{lv.bt.minutes}</div> : null}
              {lv.bt.goals ? <div>{lv.bt.goals}</div> : null}
              <div className="dim">{lv.bt.note}</div>
            </div>
          </div>
        ) : <div className="dim">{lv && lv.ok ? "No walk-forward backtest is in this build's model block." : lv ? lv.none : ""}</div>}
      </Section>

      <Section id="lab-limits" title="What it cannot see" open={sec("lab-limits")} onToggle={on.sec}>
        {lv && lv.ok ? (
          <ul className="labl" data-testid="lab-limits-list">
            {lv.limits.map(function (x, i) { return <li key={"ll" + i}>{x}</li>; })}
          </ul>
        ) : <div className="dim">{lv ? lv.none : ""}</div>}
      </Section>

      <Section id="lab-sources" title="Sources" open={sec("lab-sources")} onToggle={on.sec}>
        {lv && lv.ok ? (
          <div>
            <ul className="labl" data-testid="lab-sources-list">
              {lv.build.map(function (x, i) { return <li key={"lb" + i}>{x}</li>; })}
            </ul>
            {lv.desk.length ? <div className="dim labt">{lv.deskHead}</div> : null}
            {lv.desk.length ? <ul className="labl">{lv.desk.map(function (x, i) { return <li key={"ld" + i}>{x}</li>; })}</ul> : null}
            <div className="dim labt">How the plans were solved:</div>
            <ul className="labl" data-testid="lab-solve-list">
              {lv.solve.map(function (x, i) { return <li key={"ls" + i}>{x}</li>; })}
            </ul>
          </div>
        ) : <div className="dim">{lv ? lv.none : ""}</div>}
      </Section>

      <Section id="lab-tour" title="Model tournament" open={sec("lab-tour")} onToggle={on.sec}>
        {tour ? (
          <div>
            <KV k="Leader" v={(TOURNAMENT_MODELS.filter(function (m) { return m.key === tour.leader; })[0] || { name: "none yet" }).name} />
            <KV k="Transitions scored" v={tour.transitions} />
            <KV k="Promotable" v={tg.kv} tone={tg.tone} />
            {bars.map(function (m) {
              return (
                <Row key={m.key} cols="minmax(0,1fr) 52px 46px">
                  <span className="nm">{m.name}</span>
                  <span className="rt">{m.spearman === null ? "—" : two(m.spearman)}</span>
                  <span className="rt dim">{m.mae === null ? "—" : one(m.mae)}</span>
                </Row>
              );
            })}
            <Reveal id="lab-tour-chart" label="Chart" open={!!ui.reveals["lab-tour-chart"]} onToggle={on.rev}>
              <div className="chartwrap cynt" style={{ height: "230px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} layout="vertical" margin={{ top: 4, right: 8, bottom: 4, left: 4 }}>
                    <XAxis type="number" stroke="currentColor" tick={{ fill: "currentColor", fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={96} interval={0} stroke="currentColor" tick={{ fill: "currentColor", fontSize: 11 }} />
                    <Bar dataKey="rho" fill="currentColor" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div>Rank correlation against what actually happened, averaged over the scored transitions. Higher is better.</div>
            </Reveal>
            {trans.length ? (
              <div className="tbl">
                <Row head cols={transCols}>
                  <span>Per transition</span>
                  {trans.map(function (t) { return <span key={t.label} className="rt">{t.label}</span>; })}
                </Row>
                {bars.map(function (m) {
                  return (
                    <Row key={"tr-" + m.key} cols={transCols}>
                      <span className="nm">{m.name}</span>
                      {trans.map(function (t) {
                        const v = t.rho[m.key];
                        return <span key={t.label} className="rt">{v === null || v === undefined ? "—" : two(v)}</span>;
                      })}
                    </Row>
                  );
                })}
              </div>
            ) : null}
            <div className="note note-w">
              {tour.transitions} transition{tour.transitions === 1 ? "" : "s"} is not a verdict. The four leading models sit inside {two(spread)} of one another{trans.length > 1 ? ", while a single model moves as much as " + two(swing) + " between them" : ""}, so the order in this table is not decision-grade in either direction. {tg.line}. The figures the plan carries from version 86 — BPS rate leading at 0.148, component xP last at 0.032 — are not reproduced here either. Player xG is the F5 challenger and component xP is barred by E6; neither drives a recommendation, and the production xP is unchanged.
            </div>
            <div className="note">{tour.note}</div>
            <div className="dim">{tour.maeNote}</div>
            <div className="dim">{tour.models.length} models score the next gameweek from data up to the last one. {tg.tail} <Tier k="model" /></div>
          </div>
        ) : null}
      </Section>

      <Section id="lab-minutes" title="Minutes model" open={sec("lab-minutes")} onToggle={on.sec}>
        {mwf ? (
          <div>
            <KV k="Driving P(start)" v="the Laplace rate" tone="go" />
            <KV k="Challenger" v="minutes logistic (F4)" />
            <KV k="Transitions fitted and scored" v={mwf.comparable + " of " + mwf.folds.length} />
            <KV k="Base rate, did he start" v={mfold ? pc(mfold.baseRate) : "—"} />
            <div className="tbl">
              <Row head cols="minmax(0,1fr) 56px 56px 58px">
                <span>Brier, lower wins</span><span className="rt">Laplace</span><span className="rt">Logistic</span><span className="rt">Ahead</span>
              </Row>
              {mwf.folds.map(function (f) {
                return (
                  <Row key={"mf-" + f.from + "-" + f.to} cols="minmax(0,1fr) 56px 56px 58px">
                    <span className="nm">GW{f.from} to GW{f.to}</span>
                    <span className="rt">{f.incumbent ? f.incumbent.brier.toFixed(4) : "—"}</span>
                    <span className="rt">{f.challenger ? f.challenger.brier.toFixed(4) : "not fitted"}</span>
                    <span className={"rt " + (f.winner === "challenger" ? "go" : "dim")}>{f.winner === "not scored" ? "—" : f.winner === "challenger" ? "logistic" : f.winner}</span>
                  </Row>
                );
              })}
            </div>
            <Reveal id="lab-min-rel" label="Reliability curve" open={!!ui.reveals["lab-min-rel"]} onToggle={on.rev}>
              {mfold && mfold.challenger ? (
                <div className="tbl">
                  <Row head cols="88px 30px 44px minmax(68px,1fr)">
                    <span>Forecast</span><span className="rt">n</span><span className="rt">Said</span><span className="rt">Happened</span>
                  </Row>
                  {mfold.challenger.reliability.bins.map(function (b) {
                    return (
                      <Row key={"rb-" + b.lo} cols="88px 30px 44px minmax(68px,1fr)">
                        <span className="nm">{pc(b.lo)} to {pc(b.hi)}</span>
                        <span className="rt">{b.n}</span>
                        <span className="rt">{b.n ? pc(b.meanPred) : "—"}</span>
                        <span className="rt">{b.n ? pc(b.meanOutcome) : "—"}</span>
                      </Row>
                    );
                  })}
                  <div className="dim">Largest gap between what it said and what happened: {pc(mfold.challenger.reliability.maxGap)} on GW{mfold.to}.</div>
                </div>
              ) : <div className="dim">No transition has been fitted yet, so there is no curve to draw.</div>}
            </Reveal>
            <Reveal id="lab-min-terms" label="What is in the model" open={!!ui.reveals["lab-min-terms"]} onToggle={on.rev}>
              <div className="tbl">
                <Row head cols="minmax(0,1fr) 84px 62px">
                  <span>Term</span><span className="rt">Coefficient</span><span className="rt">Fitted</span>
                </Row>
                {mterms.map(function (t) {
                  return (
                    <Row key={"mt-" + t.name} cols="minmax(0,1fr) 84px 62px">
                      <span className="nm">{t.name.replace(/_/g, " ")}</span>
                      <span className="rt">{t.coef === null ? "—" : two(t.coef)}</span>
                      <span className={"rt " + (t.fitted ? "" : "dim")}>{t.fitted ? "yes" : "no"}</span>
                    </Row>
                  );
                })}
              </div>
              {mterms.filter(function (t) { return !t.fitted; }).map(function (t) {
                return <div key={"mw-" + t.name} className="dim">{t.name.replace(/_/g, " ")}: {t.why}</div>;
              })}
            </Reveal>
            <div className="note note-w">{mwf.note} Until that gate opens, every P(start) on every other screen is the Laplace rate from E1, and this panel is the only place the logistic appears.</div>
            <div className="dim">Brier is the mean squared error of a probability forecast: 0 is perfect, the base rate alone scores {mfold ? two(mfold.baseRate * (1 - mfold.baseRate)) : "—"} here. Fit on the gameweeks up to k, score on k+1, never the other way round. <Tier k="model" /></div>
          </div>
        ) : null}
      </Section>

      <Section id="lab-ts" title="Team strength" open={sec("lab-ts")} onToggle={on.sec}>
        {tags ? (
          <div className="tbl">
            <Row head cols="44px 52px 52px 44px">
              <span>Team</span><span className="rt">GF xGF</span><span className="rt">GA xGA</span><span className="rt">Next 5</span>
            </Row>
            {tags.slice().sort(function (a, b) { return b.xgf - a.xgf; }).map(function (t) {
              return (
                <Row key={t.teamId} cols="44px 52px 52px 44px">
                  <span className="nm">{t.short_name}</span>
                  <span className={"rt " + (t.tagFor === "OVER" ? "warnt" : t.tagFor === "UNDER" ? "cynt" : "")}>{t.gf} {one(t.xgf)}</span>
                  <span className={"rt " + (t.tagAgainst === "OVER" ? "warnt" : t.tagAgainst === "UNDER" ? "cynt" : "")}>{t.ga} {one(t.xga)}</span>
                  <span className="rt dim">{one(runAvg(t.teamId, ctx.fixtures, 5))}</span>
                </Row>
              );
            })}
            <div className="dim">Amber is scoring or conceding above the chances, blue below. Next five is the official difficulty rating, kept only for this comparison: strength itself is built on expected goals. A team that conceded nothing from open chances once rated as the best defence in the league and inverted a captaincy call. <Tier k="model" /> xG · <Tier k="T0" /> goals</div>
          </div>
        ) : null}
      </Section>

      <Section id="lab-ledger" title="Decision ledger" open={sec("lab-ledger")} onToggle={on.sec}>
        {state.ledger.length ? state.ledger.slice(-12).map(function (r, i) {
          return (
            <Row key={i} cols="34px minmax(0,1fr) 46px">
              <span className="dim">{"GW" + r.gw}</span>
              <span className="nm">{r.type} {String(r.pick)}</span>
              <span className={"rt " + (Number(r.regret) > 0 ? "out" : "go")}>{r.regret === null ? "—" : one(r.regret)}</span>
            </Row>
          );
        }) : <div className="dim">Empty. Every recommendation shown here gets written down with its alternative, then scored against what happened, so regret is measured rather than remembered.</div>}
      </Section>

      <Section id="lab-export" title="Export" open={sec("lab-export")} onToggle={on.sec}>
        <div className="chips-r">
          {dlMode !== "none" ? <button className="btn" data-testid="export-download" onClick={function () { props.onDownload(json); }}><Download aria-hidden="true" />{dlMode === "plain" && sharing ? "Share or save" : "Download"}</button> : null}
          {canCopy() ? <button className="btn" data-testid="export-copy" onClick={function () { props.onCopy(json).then(function (ok) { setCopied(ok ? "copied to the clipboard" : "the clipboard refused; use Download"); }); }}>Copy</button> : null}
        </div>
        {copied ? <div className="dim">{copied}</div> : null}
        {dlMode === "none" ? <div className="note" data-testid="export-unavailable">{EXPORT_NO_SAVE}</div> : null}
        {dlMsg ? <div className="dim" data-testid="export-status">{dlMsg}</div> : null}
        <div className="dim">{dlMode === "plain" ? "On an iPhone this opens the share sheet: choose Save to Files. Elsewhere the file downloads." : "In this view the file is saved through the viewer, which asks you to confirm."}</div>
        <div className="dim">The repository is the permanent store: commit the exported file as the state of record. The app's own storage is per device and not linked to any drive.</div>
      </Section>

      <Section id="lab-import" title="Import" open={sec("lab-import")} onToggle={on.sec}>
        <textarea className="inp" data-testid="import-text" placeholder="Paste an exported state" aria-label="Exported state"
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          value={imp} onChange={function (e) { setImp(e.target.value); }} />
        <label className="btn filebtn">
          <Upload aria-hidden="true" />Import from a file
          <input type="file" accept="application/json,.json" data-testid="import-file" aria-label="Import a state file" onChange={function (e) {
            const el = e.target, f = el.files && el.files[0];
            if (!f) return;
            setFileErr("");
            if (f.size > 5000000) { setFileErr("That file is too large to be an export."); el.value = ""; return; }
            readFileText(f).then(function (t) { props.onImport(t); }, function (err) { setFileErr("That file could not be read: " + shortErr(err)); });
            el.value = "";
          }} />
        </label>
        {fileErr ? <div className="err">{fileErr}</div> : null}
        {imp.trim() ? <button className="btn btn-go" data-testid="import-apply" onClick={function () { props.onImport(imp); setImp(""); }}>Apply</button> : null}
        {props.importErr ? <div className="err">{props.importErr}</div> : null}
        <div className="dim">Anything unreadable is dropped rather than trusted: the squad is capped at fifteen and de-duplicated on id.</div>
      </Section>

      <Section id="lab-device" title="This device" open={sec("lab-device")} onToggle={on.sec}>
        <DeviceReadout mode={props.storeMode} onCopy={props.onCopy} />
      </Section>

      <Section id="lab-guide" title="Guide" open={sec("lab-guide")} onToggle={on.sec}>
        <div className="dim">
          <p>The first tab is the only screen you need before a deadline: it says what to do, by when, and what could spoil it. Everything else is the working behind it.</p>
          <p>Plan holds the transfer protocol, the wildcard fifteen, the captain table and the timing grid. Squad is your fifteen with selling prices and ownership. Rivals is the six leagues that can still be won. Draft is the other competition. Chips is what is left and when a window appears. Lab is the data, the models and the export.</p>
          <p>Six rules run underneath: sell only on no starts or a gain above four, captain the highest expected value in the eleven, pick the eleven on expected points, order the bench on who fails and what replaces him, play a chip on a window and never on impulse, and treat a player six in ten rivals already own as a way to lose a mini-league rather than win one.</p>
        </div>
      </Section>

      <Section id="lab-gloss" title="Glossary" open={sec("lab-gloss")} onToggle={on.sec}>
        <div className="dim">
          <KV k="xp1, xp5" v="Expected points, next match and next five" />
          <KV k="P(start)" v="Chance he starts, from starts and flags" />
          <KV k="xG, xGA" v="Chances created and allowed, not goals" />
          <KV k="EDGE, SHARED, DEAD" v="Rival ownership under a quarter, over seven in ten, no start in three" />
          <KV k="Margin" v="Gap to the next genuinely different plan" />
          <KV k="Regret" v="What holding cost against what using cost" />
          <KV k="Transition" v="One walk-forward gameweek scored by every model" />
          <div>Tiers: T0 is the official API, model is this app's own arithmetic on top of it.</div>
        </div>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ App */

const ENDPOINT = "https://api.anthropic.com/v1/messages";

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* The QA harness can serve an alternative snapshot on window.__MC_INLINE__; anything
   that is not a live snapshot is ignored and the built-in block stands. */
function initialLive() {
  try {
    const inj = typeof window !== "undefined" ? window.__MC_INLINE__ : null;
    if (inj && typeof inj === "object") {
      if (Array.isArray(inj.elements)) return inj;
      if (inj.live && Array.isArray(inj.live.elements)) return inj.live;
    }
  } catch (e) { /* the built-in block stands */ }
  return LIVE;
}

function shortErr(e) {
  return errMsg(e).slice(0, 140);
}

/* One attempt at the refresh call. Returns {ok, json} or {ok:false, retry, message}:
   only 429, 5xx, a timeout or a dropped connection are worth trying again. */
async function refreshAttempt(body) {
  let r;
  try {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ac ? setTimeout(function () { ac.abort(); }, 30000) : null;
    r = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify(body),
      signal: ac ? ac.signal : undefined
    });
    if (timer) clearTimeout(timer);
  } catch (e) {
    return { ok: false, retry: true, message: "network: " + shortErr(e) };
  }
  let text = "";
  try { text = await r.text(); } catch (e) { text = ""; }
  if (!r.ok) {
    return { ok: false, retry: r.status === 429 || r.status >= 500, message: "HTTP " + r.status + " " + text.replace(/\s+/g, " ").trim() };
  }
  try { return { ok: true, json: JSON.parse(text) }; }
  catch (e) { return { ok: false, retry: false, message: "the reply was not JSON: " + text.slice(0, 80) }; }
}

export default function App() {
  const [live, setLive] = React.useState(initialLive);
  const now = useNow(live);
  const boot = useBoot(live);
  const state = boot.state, ui = boot.ui;
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [refErr, setRefErr] = React.useState(null);
  const [okMsg, setOkMsg] = React.useState("");
  const [importErr, setImportErr] = React.useState(null);
  const [simLeague, setSimLeague] = React.useState(0);
  /* iOS 27: the host and the mode come from what the page has (a marker on the dist shim, the display-mode media query,
     navigator.standalone), never from the user agent. swNew: a newer build has taken over. checkMsg: what a check found. */
  const isDist = React.useMemo(hostIsDist, []);
  const isApp = React.useMemo(runsAsApp, []);
  const [swNew, setSwNew] = React.useState(pwaUpdated);
  const [checkMsg, setCheckMsg] = React.useState("");
  const [imported, setImported] = React.useState(false);
  /* IOS27-11: a settled refresh is spoken once, after .refbar has gone. Where ariaNotify exists it is called and the status
     region stays empty; otherwise the region carries the text. The region is cleared when the next refresh starts, so an
     outcome that repeats is still a change a screen reader speaks. */
  const [said, setSaid] = React.useState("");
  const wasBusy = React.useRef(false);
  React.useEffect(function () {
    const h = function () { setSwNew(true); };
    window.addEventListener("mc-sw-updated", h);
    return function () { window.removeEventListener("mc-sw-updated", h); };
  }, []);
  React.useEffect(function () {
    if (!checkMsg) return undefined;
    const h = setTimeout(function () { setCheckMsg(""); }, 8000);
    return function () { clearTimeout(h); };
  }, [checkMsg]);

  const ctx = React.useMemo(function () { return buildCtx(live, state, now); }, [live, state, now]);
  /* E-171: the refresh routine, reached through the viewer's Claude Code Remote connector when this view offers one */
  const [routine, setRoutine] = React.useState({ avail: false, run: null, msg: "", err: "" });
  const mcpRef = React.useRef(null), ctxRef = React.useRef(ctx), autoRef = React.useRef(false);
  // 4 Dec 2026: the viewer's downloads capability, asked for once; mode "plain" outside a viewer, "pending" while use()
  // resolves (up to 10 s), "viewer" with the capability, "none" without it
  const dlRef = React.useRef(null);
  const [dl, setDl] = React.useState(function () { return { mode: viewerHas() ? "pending" : "plain", msg: "" }; });
  const askDownloads = React.useCallback(function () {
    if (dlRef.current) return dlRef.current;
    dlRef.current = (async function () {
      try { const ns = await window.claude.use("downloads"); return ns && typeof ns === "object" && typeof ns.save === "function" ? ns : null; }
      catch (e) { return null; }
    })();
    return dlRef.current;
  }, []);
  ctxRef.current = ctx;
  const fireRoutine = React.useCallback(async function (origin) {
    const mcp = mcpRef.current;
    if (!mcp) return false;
    setBusy(true); setRefErr(null); setOkMsg(""); setMenuOpen(false);
    try {
      const at = sastText(nowISO());
      await mcp.callTool(REFRESH_ROUTINE.server, "fire_trigger", { trigger_id: REFRESH_ROUTINE.trigger,
        text: "Asked from the app (" + origin + ") at " + at + " SAST, showing " + dataAgeText(dataAgeH(ctxRef.current)) + "." });
      const m = "Refresh started " + at + " SAST: the feeds are pulled, the plan re-solved if anything moved, and this page republished, usually within 10 to 40 minutes. Reopen it then.";
      setRoutine(function (r) { return Object.assign({}, r, { msg: m, err: "" }); });
      setOkMsg(m);
      return true;
    } catch (e) {
      const code = e && typeof e === "object" ? e.code : "";
      const t = routineErrorText(code, REFRESH_ROUTINE.server, true) + (code === "tool_error" && e && typeof e.message === "string" && e.message ? " (" + e.message.slice(0, 80) + ")" : "");
      setRoutine(function (r) { return Object.assign({}, r, { err: t, msg: "" }); });
      setRefErr(t);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  React.useEffect(function () {
    let alive = true;
    (async function () {
      try {
        const c = typeof window !== "undefined" ? window.claude : null;
        if (!c || typeof c.use !== "function") return;
        const mcp = await c.use("mcp");
        if (!alive || !mcp || typeof mcp.callTool !== "function") return;
        mcpRef.current = mcp;
        setRoutine(function (r) { return Object.assign({}, r, { avail: true }); });
        let run = null;
        try {
          const res = await mcp.callTool(REFRESH_ROUTINE.server, "get_trigger", { trigger_id: REFRESH_ROUTINE.trigger }, { cache: false });
          run = routineRun(res && typeof res === "object" ? res.payload : null);
        } catch (e) {
          if (alive) setRoutine(function (r) { return Object.assign({}, r, { err: routineErrorText(e && typeof e === "object" ? e.code : "", REFRESH_ROUTINE.server, false) }); });
          return;
        }
        if (!alive) return;
        setRoutine(function (r) { return Object.assign({}, r, { run: run }); });
        const due = autoRefreshDue(dataAgeH(ctxRef.current), run, msOf(nowISO()), REFRESH_ROUTINE);
        if (due.due && !autoRef.current) { autoRef.current = true; await fireRoutine("on opening"); }
      } catch (e) { /* the page keeps the refresh paths it had */ }
    })();
    return function () { alive = false; };
  }, []);
  React.useEffect(function () {
    let alive = true;
    if (!viewerHas()) return function () { alive = false; };
    askDownloads().then(function (ns) { if (alive) setDl(function (d) { return Object.assign({}, d, { mode: ns ? "viewer" : "none" }); }); });
    return function () { alive = false; };
  }, [askDownloads]);
  React.useEffect(function () {
    if (busy) { wasBusy.current = true; setSaid(function (t) { return t ? "" : t; }); return; }
    if (!wasBusy.current) return;
    wasBusy.current = false;
    const msg = refreshMessage(refErr, isDist, okMsg, ctx.nextEvent);
    if (!ariaSpeak(msg)) setSaid(msg);
  }, [busy]);
  const premLocked = !!(boot.ui && boot.ui.reveals && boot.ui.reveals["wc-lock"]);
  const plan = React.useMemo(function () { return buildPlan(ctx, premLocked); }, [ctx, premLocked]);

  /* v110 D0 · the ported engine, made once. Every tab and the landing card get props.mc = { MC, PLAN, PRE, E }: the
     baked block, the solved plan, the build-time searches and the engine instance. src/engine.js keeps driving what it
     drives; where both engines answer one question the panel shows the proven answer and keeps the other in a Reveal. */
  const mce = React.useMemo(function () { return MCEngine.create(MC); }, []);
  const baseMc = React.useMemo(function () { return { MC: MC, PLAN: solioPlanArmbands(c1PlanArmbands(PLAN, mce), PRE), PRE: PRE, E: mce }; }, [mce]);
  const mc = useSquadCheck(baseMc, Number(ctx.now));
  /* The Odds tab's overrides (state.market) are validated against the engine's own team list, and applied to the
     engine before any child renders, so every panel reading E sees the same prices. PRE stays as built. */
  const known = React.useMemo(function () { return { teams: mce.teamNames }; }, [mce]);
  const marketKey = JSON.stringify(state.market && typeof state.market === "object" ? state.market : {});
  React.useMemo(function () {
    try { mce.setMarket(JSON.parse(marketKey)); } catch (e) { /* the baked prices stand */ }
    return marketKey;
  }, [mce, marketKey]);

  const setUi = boot.setUi, setState = boot.setState;
  const on = React.useMemo(function () {
    return {
      sec: function (id) { setUi(function (u) { const o = {}; Object.keys(u.open).forEach(function (k) { o[k] = u.open[k]; }); o[id] = !openOf(u, u.tab, id); return { mode: u.mode, tab: u.tab, open: o, reveals: u.reveals }; }); },
      rev: function (id) { setUi(function (u) { const r = {}; Object.keys(u.reveals).forEach(function (k) { r[k] = u.reveals[k]; }); r[id] = !r[id]; return { mode: u.mode, tab: u.tab, open: u.open, reveals: r }; }); },
      /* market(gw, team, xg) stores one override; xg null or undefined removes it. sanitiseState drops anything that is
         not a gameweek 1–38, a known team and a finite xg from 0.2 to 5, so a bad entry never reaches the engine. */
      market: function (gw, team, xg) {
        setState(function (s) {
          const next = JSON.parse(JSON.stringify(s));
          const g = String(gw), t = String(team);
          next.market = next.market && typeof next.market === "object" ? next.market : {};
          if (xg === null || xg === undefined) {
            if (next.market[g]) { delete next.market[g][t]; if (!Object.keys(next.market[g]).length) delete next.market[g]; }
          } else {
            next.market[g] = next.market[g] && typeof next.market[g] === "object" ? next.market[g] : {};
            next.market[g][t] = { xg: Number(xg) };
          }
          return sanitiseState(next, known);
        });
      },
      /* v110 D1 · done(key) ticks or unticks one item of the Command tab's checklist, "<gameweek>:<item>", in state.done,
         which window.storage keeps with the rest of the state. sanitiseState keeps only a well-formed key set to true. */
      done: function (key) {
        setState(function (s) {
          const next = JSON.parse(JSON.stringify(s));
          const k = String(key);
          next.done = next.done && typeof next.done === "object" ? next.done : {};
          if (next.done[k] === true) delete next.done[k]; else next.done[k] = true;
          return sanitiseState(next, known);
        });
      }
    };
  }, [setUi, setState, known]);

  /* IOS27-08: every tab switch and menu jump also bumps `nav`, and one layout effect (after the new view has drawn, before
     it paints) lands the page: the top for a tab, the section for a jump. Nothing scrolls on the first render, so a
     reload keeps the position the browser restored. */
  const [nav, setNav] = React.useState({ n: 0, id: "" });
  React.useLayoutEffect(function () { if (nav.n > 0) landOn(nav.id); }, [nav]);
  const goTab = React.useCallback(function (tab) {
    setNav(function (v) { return { n: v.n + 1, id: "" }; });
    setUi(function (u) { return { mode: u.mode, tab: tab, open: u.open, reveals: u.reveals }; });
  }, [setUi]);
  const setMode = React.useCallback(function (mode) { setMenuOpen(false); setUi(function (u) { return { mode: mode, tab: u.tab, open: u.open, reveals: u.reveals }; }); }, [setUi]);
  const jump = React.useCallback(function (sectionId, tabId) {
    setMenuOpen(false);
    setNav(function (v) { return { n: v.n + 1, id: sectionId }; });
    setUi(function (u) {
      const o = {}; Object.keys(u.open).forEach(function (k) { o[k] = u.open[k]; });
      o[sectionId] = true;
      return { mode: "full", tab: tabId === "plan" || tabId === "draft" || tabId === "rivals" ? tabId : "lab", open: o, reveals: u.reveals };
    });
  }, [setUi]);

  const onConfirm = React.useCallback(function () {
    setState(function (s) {
      const next = JSON.parse(JSON.stringify(s));
      const byId = {}; (live.elements || []).forEach(function (e) { byId[e.id] = e; });
      const cur = Number(live.current_event) || 0;
      const own = ownedPicks(live, cur);                    // E-245: confirm the fifteen he owns, never a Free Hit week's
      const pk = own.ok ? { picks: own.picks } : (live.picks ? live.picks[cur] || live.picks[String(cur)] : null);
      if (pk && Array.isArray(pk.picks)) {
        next.squad = pk.picks.map(function (p) {
          const was = s.squad.filter(function (q) { return q.id === p.element; })[0];
          const el = byId[p.element];
          return { id: p.element, purchase: was ? was.purchase : (el ? Number(el.now_cost) : null) };
        });
        /* E-245 (review of 16 Dec 2026): the week after a Free Hit the bank and the value go back with the fifteen, so
           confirming the squad he owns brings that week's bank and value with it. */
        if (own.ok && own.from !== null) { if (own.bank !== null) next.bank = own.bank; if (own.value !== null) next.value = own.value; }
      }
      next.confirmed_gw = cur;
      return sanitiseState(next, known);
    });
  }, [live, setState, known]);

  /* One control, three acceptable answers: the league address, the league number, or his
     own entry number. A bare number is stored as a league id and the fetcher falls back to
     the entry endpoint if the league one does not answer — the app itself never calls the
     draft API (D4: the refresh path is the only network it does). */
  const onLeague = React.useCallback(function (text) {
    setState(function (s) {
      const next = JSON.parse(JSON.stringify(s));
      const raw = text === null || text === undefined ? "" : String(text).trim();
      if (!raw) {
        next.draft.league_id = null; next.draft.entry_id = null; next.draft.league_input = "";
        return sanitiseState(next, known);
      }
      const p = draftLeagueInput(raw);
      next.draft.league_input = raw;
      if (p.ok) {
        next.draft.league_id = p.kind === "entry" ? null : p.id;
        next.draft.entry_id = p.kind === "entry" ? p.id : null;
      }
      return sanitiseState(next, known);
    });
  }, [setState, known]);

  const onImport = React.useCallback(function (text) {
    setImportErr(null);
    try {
      const parsed = JSON.parse(text);
      const clean = sanitiseState(parsed, known);
      if (!clean.squad.length) throw new Error("no squad in that file");
      setState(clean);
      setImported(true);
    } catch (e) { setImportErr(shortErr(e)); }
  }, [setState, known]);

  /* IOS27-14: Export goes to the share sheet as one file where the platform allows it, and downloads otherwise (no sheet,
     or a sheet that refused). The download happens in the tap's own tick when there is no sheet to open. */
  const onDownload = React.useCallback(function (json) {
    const name = "mc_state_gw" + ctx.nextEvent + ".json";
    // inside the claude.ai viewer the file goes through its downloads capability, once per tap; never an anchor there
    if (viewerHas()) {
      setDl(function (d) { return Object.assign({}, d, { msg: "" }); });
      askDownloads().then(function (ns) {
        if (!ns) { setDl({ mode: "none", msg: "" }); return; }
        let p;
        try { p = Promise.resolve(ns.save({ filename: name, data: json })); } catch (e) { p = Promise.reject(e); }
        p.then(function (r) { setDl({ mode: "viewer", msg: exportSaveText(r, name) }); }, function (e) { setDl({ mode: "viewer", msg: exportSaveText(e, name) }); });
      });
      return;
    }
    const p = tryShare(json, name);
    if (!p) { saveAsFile(json, name); return; }
    p.then(function (done) { if (!done) saveAsFile(json, name); });
  }, [ctx.nextEvent, askDownloads]);

  const onCopy = React.useCallback(function (json) {
    try { return navigator.clipboard.writeText(json).then(function () { return true; }, function () { return false; }); }
    catch (e) { return Promise.resolve(false); }
  }, []);

  const onPair = React.useCallback(function (pair) {
    setState(function (s) { const next = JSON.parse(JSON.stringify(s)); next.refresh.pair = pair; return sanitiseState(next, known); });
  }, [setState, known]);

  const onRefresh = React.useCallback(async function () {
    if (busy) return;
    setBusy(true); setRefErr(null); setOkMsg("");
    setMenuOpen(false);
    try {
      /* 1. the public endpoint first; the browser's origin rules block it, so this is
            expected to fail and the run carries on. */
      try {
        const ac = typeof AbortController === "function" ? new AbortController() : null;
        if (ac) setTimeout(function () { ac.abort(); }, 2500);
        await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", { signal: ac ? ac.signal : undefined });
      } catch (e) { /* expected */ }

      const watch = ctx.squadIds.concat(plan.kind === "wildcard" ? plan.ids : []);
      const ids = watch.filter(function (v, i) { return watch.indexOf(v) === i; });
      const body = refreshRequest({ pair: state.refresh.pair, ids: ids, names: ids.map(function (id) { return nameOf(ctx, id); }), nextEvent: ctx.nextEvent });
      let out = null, last = "";
      for (let attempt = 0; attempt < 3; attempt++) {
        out = await refreshAttempt(body);
        if (out.ok) break;
        last = out.message;
        if (!out.retry) break;
        if (attempt < 2) await sleep(400 * Math.pow(3, attempt));
      }
      if (!out || !out.ok) throw new Error(last || "the refresh did not return anything");
      const json = out.json;
      /* A 200 that carries an error object instead of a message: the real message is
         the only useful thing in it, and pickText would otherwise report "no text in
         the reply" and bury it (D4 rule 5: the UI shows the real error). */
      if (json && (json.type === "error" || (json.error && typeof json.error === "object"))) {
        throw new Error(json.error && json.error.message ? String(json.error.message) : "the reply was an error object with no message");
      }
      const truncated = json && json.stop_reason === "max_tokens";
      const text = pickText(json && json.content ? json.content : json);
      if (!text) throw new Error("no text in the reply; blocks were " + blockTypes(json && json.content ? json.content : json));
      const parsed = parseJson(text);
      const nextLive = applyRefresh(live, parsed);
      setLive(nextLive);
      const r = nextLive.refreshed || { applied: 0, skipped: [] };
      setOkMsg("Applied " + r.applied + " update" + (r.applied === 1 ? "" : "s") + " from a web search, unverified" + (r.skipped.length ? "; skipped " + r.skipped.length + " (" + r.skipped.slice(0, 2).join("; ") + ")" : "") + (truncated ? ". The reply hit the token ceiling and was cut short." : "") + ". The official deadline is never changed by a refresh.");
      setState(function (s) { const n = JSON.parse(JSON.stringify(s)); n.refresh.last = nowISO(); return sanitiseState(n, known); });
    } catch (e) {
      setRefErr(shortErr(e));
    } finally {
      setBusy(false);
    }
  }, [busy, ctx, plan, live, state.refresh.pair, setState, known]);

  /* The dist build has no Claude call to make (the keyless proxy exists only in the artifact), so its refresh asks the
     server for a newer build; the artifact keeps the D4 request above. */
  const onCheck = React.useCallback(async function () {
    if (busy) return;
    if (mc.refreshSquads) mc.refreshSquads();
    setBusy(true); setRefErr(null); setOkMsg(""); setCheckMsg("");
    setMenuOpen(false);
    try {
      const r = await checkForNewBuild();
      if (r === "reload") { try { window.location.reload(); } catch (e) { /* nothing to reload */ } return; }
      if (r === "same") {
        const at = sastText(live && live.fetched_at);
        const m = "Nothing newer: this is the latest build" + (at ? ", with the snapshot taken " + at + " SAST" : "") + ".";
        setCheckMsg(m); setOkMsg(m);
      }
    } catch (e) {
      setRefErr("Could not check for a newer build: " + shortErr(e));
    } finally {
      setBusy(false);
    }
  }, [busy, live, mc]);

  const pct = gwProgress(ctx);
  const showLanding = ui.mode === "simple" || ui.tab === "command";

  const body = function () {
    if (ui.mode === "simple") return null;
    if (ui.tab === "command") return <TabCommand ctx={ctx} ui={ui} on={on} mc={mc} />;
    if (ui.tab === "plan") return <TabPlan ctx={ctx} ui={ui} on={on} plan={plan} onConfirm={onConfirm} mc={mc} />;
    if (ui.tab === "squad") return <TabSquad ctx={ctx} ui={ui} on={on} onConfirm={onConfirm} mc={mc} />;
    if (ui.tab === "rivals") return <TabRivals ctx={ctx} ui={ui} on={on} plan={plan} simLeague={simLeague} onSimLeague={setSimLeague} onConfirm={onConfirm} mc={mc} />;
    if (ui.tab === "draft") return <TabDraft ctx={ctx} ui={ui} on={on} state={state} onLeague={onLeague} mc={mc} />;
    if (ui.tab === "chips") return <TabChips ctx={ctx} ui={ui} on={on} plan={plan} onConfirm={onConfirm} mc={mc} />;
    if (ui.tab === "odds") return <TabOdds ctx={ctx} ui={ui} on={on} mc={mc} />;
    if (ui.tab === "review") return [<TabReview key="rw" ctx={ctx} ui={ui} on={on} mc={mc} />, <CalibrationSection key="rw-calib" ui={ui} on={on} mc={mc} />];
    return <TabLab ctx={ctx} ui={ui} on={on} state={state} onDownload={onDownload} dl={dl} onCopy={onCopy} onImport={onImport} importErr={importErr} storeMode={boot.save.mode}
      refresh={{ busy: busy, err: refErr, okMsg: okMsg, onRefresh: routine.avail ? function () { fireRoutine("the Lab"); } : isDist ? onCheck : onRefresh, onPair: onPair, dist: isDist,
        routine: routine.avail ? { line: routine.run ? routineLine(routine.run) : "", err: routine.err } : null }} mc={mc} />;
  };

  return (
    <div className="mc-root" data-tokens={TOKENS.length} data-mode={ui.mode} data-view={ui.tab} data-gw={ctx.nextEvent} data-store={boot.save.mode}>
      <style>{STYLE}</style>
      <Announcer text={said} />
      <Header ctx={ctx} locked={lockedCheck(mc, "classic", ctx.now)} onRefresh={routine.avail ? function () { fireRoutine("the refresh button"); } : isDist ? onCheck : onRefresh} check={isDist && !routine.avail} routine={routine.avail}
        onMenu={function () { setMenuOpen(!menuOpen); }} menuOpen={menuOpen} busy={busy}
        menu={menuOpen ? <Menu mode={ui.mode} onMode={setMode} onJump={jump} plans={nextPlanMenu(mc, Number(ctx.now))} /> : null} />
      {busy ? <div className="refbar" data-testid="refbar"><i /></div> : null}
      <div className="gwbar" data-testid="gwbar" data-pct={pct} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Gameweek progress"><i style={{ width: pct + "%" }} /></div>
      {ui.mode === "full" ? <Tabs tab={ui.tab} onTab={goTab} /> : null}
      <div className="wrap">
        <StoreNotes save={boot.save} update={swNew} onReload={reloadIntoNewBuild}
          fresh={isDist && isApp && boot.fresh && !imported && showLanding} onImport={function () { jump("lab-import"); }}
          check={isDist && !(ui.mode === "full" && ui.tab === "lab") ? checkMsg : ""} />
        {refErr ? <div className="err" data-testid="err">{refErr}</div> : null}
        {routine.msg && !busy ? <div className="note" data-testid="routine-note">{routine.msg}</div> : null}
        <Boundary key={ui.mode + ui.tab}>
          {showLanding ? (
            <div>
              <WeeklyLaunch mc={mc} now={ctx.now} jump={jump} />
              <GwActionCard plan={plan} ctx={ctx} onJump={jump} mode={ui.mode} reveals={ui.reveals} onReveal={on.rev} onConfirm={onConfirm} mc={mc} />
              <div className="note" data-testid="standing">
                {ctx.hoursToDeadline <= 0 ? "Saved standings · " : ""}{standingText(ctx)}
              </div>
            </div>
          ) : null}
          {body()}
        </Boundary>
      </div>
    </div>
  );
}
