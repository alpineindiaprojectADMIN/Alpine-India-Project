export function dashboard(rows, today) {
  const start = (n) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  const count = (key, from, to = today) => rows.reduce((sum, { day, metric, hits }) =>
    metric === key && day >= from && day <= to ? sum + Number(hits) : sum, 0);
  const fmt = n => n.toLocaleString("en-IN");
  const tile = (label, value) => `<article><b>${fmt(value)}</b>${label}</article>`;
  const group = (title, metrics) => `<section><h2>${title}</h2>${Object.entries(metrics).map(([key, label]) =>
    `<div>${label}<strong>${fmt(count(key, start(29)))}</strong></div>`).join("")}</section>`;
  const days = Array.from({length: 14}, (_, i) => start(i));
  const max = Math.max(1, ...days.map(day => count("daily", day, day)));
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AIP Mobile · Beta activity</title><style>
*{box-sizing:border-box}body{margin:auto;padding:24px;max-width:980px;background:#f6f6f0;color:#132f29;font:16px/1.45 system-ui}
small{font-weight:bold;color:#105343}h1{margin:.2em 0}h2{font-size:1.1rem;margin:0 0 12px}p{max-width:72ch}
main,aside{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
aside{grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))}article,section{border-radius:16px;padding:18px;background:white}
article{background:#105343;color:white}b{display:block;font-size:2rem;color:#ffc474}div{display:flex;gap:12px;align-items:center;padding:6px 0}
strong{margin-left:auto}meter{flex:1;min-width:0}section{margin:12px 0}main section{margin:0}
</style><small>ALPINE INDIA PROJECT · PRIVATE</small><h1>Mobile beta</h1>
<p>Opted-in activity through ${today} · India time. Reload for new counts.</p>
<aside>${tile("Active today",count("daily",today))}${tile("Active this month",count("monthly",today.slice(0,8)+"01"))}
${tile("Returning today",count("returning",today))}${tile("First standalone opens · 30 days",count("first",start(29)))}</aside>
<p>Counts estimate browser profiles. Reinstalls, separate storage, offline use and blocked requests can change totals. An install signal can overlap a first standalone open. Never add them together.</p>
<h2>Last 30 days</h2><main>
${group("Launches", {open:"All opens",standalone:"Standalone opens",installed:"Browser install signals",first:"First standalone opens"})}
${group("Opens by platform", {ios:"iPhone / iPad",android:"Android",other:"Other"})}
${group("Resort selections", {gulmarg:"Gulmarg",auli:"Auli",solang:"Solang Valley"})}
${group("Feature use", {forecast:"Forecast requests",map:"Map opens",ride:"Invitation previews"})}
${group("Feedback taps", {useful:"Useful",improve:"Needs work",bug:"Found a bug"})}
${group("Opens by version", {"v0.8.0":"v0.8.0","v0.4.0":"v0.4.0","v0.3.0":"v0.3.0","v0.1.0":"v0.1.0"})}</main>
<section><h2>Daily active estimates · 14 days</h2>${days.map(day => {
    const n = count("daily",day,day);
    return `<div>${day}<meter aria-label="Active" min="0" max="${max}" value="${n}"></meter><strong>${fmt(n)}</strong></div>`;
  }).join("")}</section></html>`;
}
