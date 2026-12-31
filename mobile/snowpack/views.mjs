import { instructions, mailFields } from "./email.mjs";
import { areas, cutoff, sports, minute } from "./data.mjs";
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const page = (
  body,
) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Snowpack · Alpine India Project</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:520px;padding:18px 16px 44px;background:#f6f6f0;color:#132f29;font:16px/1.5 Inter,system-ui,sans-serif}
header,section,details{padding:18px;margin-bottom:14px;border-radius:20px;background:white;border:1px solid #dae2da;overflow-wrap:anywhere}
header{background:#105343;color:white}header small{color:#ffc383;font-weight:750;letter-spacing:1.5px}
h1,h2,h3,p{margin:0 0 10px}h1{font-size:30px;letter-spacing:-1px;margin:0}h2{font-size:21px}h3{font-size:18px}
p,small{font-size:14px;color:#445e55}a{color:#105343}a,summary,button{cursor:pointer;font-weight:700}
button,input,select{border:1px solid #98b1a6;border-radius:13px;padding:10px 12px;min-height:46px;font:inherit;color:inherit;max-width:100%}
input:not([type=checkbox]),select{width:100%;background:white;margin:4px 0 10px}label{display:block;font-size:15px;font-weight:600}
input[type=checkbox]{min-height:0;width:18px;height:18px;vertical-align:middle;accent-color:#105343}
button{background:#105343;color:white;border:none;font-size:15px;font-weight:700;margin:6px 4px 4px 0}
.soft{background:#e3eee6;color:#105343}.stop{background:#fbece8;color:#952c24}
summary{padding:10px 0;min-height:46px}section details{margin:4px 0;border:0;border-radius:0;padding:0}
article{border-top:1px solid #dae2da;padding:14px 0 6px}.line{display:inline}
code,.status{background:#fff0dc;color:#753b04;padding:9px;display:block;font-weight:bold;border-radius:10px}
code{user-select:all;font-size:17px}a{display:inline-block;padding:10px 0}footer{display:flex;justify-content:space-between;gap:12px}
</style></head><body><header><small>ALPINE INDIA PROJECT</small><h1>Snowpack</h1></header>
<main>${body}</main><footer><a href="https://alpineindiaproject.com/app/#profile">← Back to AIP</a>
<a href="https://alpineindiaproject.com/transparency.html#snowpack">Privacy</a></footer>
<script src="/account.js" defer></script></body></html>`;

export const connectPage = (
  me,
  csrf,
) => `<section><h2>Use this account in AIP?</h2>
<p>${escape(me.nickname || "New rider")} · Keep this device signed in for the remaining session, up to seven days. Profile, favourites and Snowpack will use the same account. Guest details stay local unless you import them.</p>
<form method="post" action="/"><input type="hidden" name="csrf" value="${csrf}"><button name="action" value="connect">Continue in AIP</button>
<button name="action" value="skip" class="soft">Cancel</button></form></section>`;
export const goBack =
  '<section id="connected"><h2>Device signed in</h2><a href="https://alpineindiaproject.com/app/#profile">Return to Profile</a></section>';

export const guest = (
  pilot,
  mail = false,
) => `<section><h2>Your riding circle</h2>
<p>One AIP account for your profile, favourites and Snowpack. New riders start hidden. Sign in or create an account with Google${mail ? " or a verified email and password" : ""}.</p>
<p>Your chosen provider verifies your identity. AIP keeps a coded account ID and your chosen profile, favourites, device key identifier, connections, temporary check-ins, packs, trips and any GPS fix you explicitly share on Cloudflare. AIP discards your Google email and photo. Sessions last seven days. Share your resort only with friends you choose until 6 pm IST. You can delete your account here.</p>
<form method="post" action="/">
${pilot ? '<label>Private test code<input name="pilot" type="password" required autocomplete="off"></label>' : ""}
<label><input required type="checkbox" name="consent" value="yes"> I want an AIP account and agree to the data use described above.</label>
<button name="action" value="begin">Continue to Google sign-in</button></form>
${
  mail
    ? `<details><summary>Email and password</summary>${instructions}
<p>Already use Google? Sign in with Google first and add an email login under Privacy &amp; account to keep your existing profile.</p>
<form method="post" action="/">
${pilot ? '<label>Pilot access code<input name="pilot" type="password" required autocomplete="off"></label>' : ""}
<label><input required type="checkbox" name="consent" value="yes"> I agree to the data use described above.</label>
${mailFields()}</form></details>`
    : ""
}</section>
<a href="https://alpineindiaproject.com/app/#profile">Continue as a guest</a>`;

export const signIn = (client, nonce) => `<section><h2>Sign in or sign up</h2>
<p>Choose a Google account. Use the same one to return to your profile.</p>
<div id="google" data-client="${client}" data-nonce="${nonce}"></div>
<p id="message" role="status">Loading Google sign-in…</p>
<form id="finish" action="/" method="post"><input type="hidden" name="action" value="google">
<input type="hidden" name="credential"></form>
<noscript>Enable JavaScript for Google sign-in.</noscript><a href="/">Cancel</a></section>`;

export const appScript = `if(document.getElementById("connected"))location.replace("https://alpineindiaproject.com/app/#profile");
const button=document.getElementById("google");
if(button){
 const sdk=document.createElement("script");
 const message=document.getElementById("message");
 sdk.src="https://accounts.google.com/gsi/client";
 sdk.onerror=()=>{message.textContent="Google sign-in could not load. Check your connection and try again."};
 sdk.onload=()=>{
  google.accounts.id.initialize({client_id:button.dataset.client,nonce:button.dataset.nonce,auto_select:false,
   callback:({credential})=>{
    if(!credential)return;
    const form=document.getElementById("finish");
    form.elements.credential.value=credential;
    form.submit();
   }});
  google.accounts.id.renderButton(button,{type:"standard",text:"continue_with",shape:"pill",size:"large"});
  message.textContent="";
 };
 document.head.appendChild(sdk);
}
const filter=document.getElementById("pack-filter");
if(filter)filter.addEventListener("input",()=>{
 const query=filter.value.trim().toLowerCase();
 for(const node of document.querySelectorAll("[data-discovery]"))node.hidden=!node.querySelector("strong").textContent.toLowerCase().includes(query);
});
const privateView=document.querySelector("[data-private]");
if(privateView){
 const hide=()=>{privateView.hidden=true};
 document.addEventListener("visibilitychange",()=>{
  if(document.hidden)hide();
  else if(privateView.hidden) location.replace("/");
 });
 const expiry=Number(privateView.dataset.lifetime);
 if(expiry)setTimeout(()=>{hide();location.replace("/")},expiry);
}
window.addEventListener("pageshow",event=>{if(event.persisted)location.replace("/")});`;

const options = (entries, selected) =>
  Array.from(
    entries,
    ([id, label]) =>
      `<option value="${id}"${selected === id ? " selected" : ""}>${label}</option>`,
  ).join("");
const areaOptions = (id) => options(areas, id);

export function dashboard(
  me,
  links,
  now,
  csrf,
  mail = false,
  linked = false,
  groups = "",
) {
  const form = (
    contents,
    id = "",
    style = "",
  ) => `<form action="/" method="post" class="${style}">
    <input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="link" value="${id}">${contents}</form>`;
  const button = (op, text, style = "") =>
    `<button class="${style}" name="action" value="${op}">${text}</button>`;
  const profile =
    form(`<label>Riding nickname<input name="nickname" required maxlength="24" value="${escape(me.nickname ?? "")}" autocomplete="off"></label>
    <small>Use letters, numbers, spaces, dots, dashes or underscores. People you connect with see your nickname. Your home resort and sport stay private.</small>
    <label>Sport<select name="sport">${options(
      sports.map((s) => [s, s]),
      me.sport,
    )}</select></label>
    <label>Home resort · private<select name="home">${areaOptions(me.home)}</select></label>
    ${button("profile", "Save account profile")}`);
  const end = cutoff(now);
  const name = me.nickname && escape(me.nickname);
  const expiry = Math.min(
    now + 5 * minute,
    ...links
      .flatMap((r) => [r.waved, r.sent, r.sharing || r.visiting ? end : null])
      .filter(Boolean),
  );
  const cards = links
    .map((r) => {
      const one = (op, label, kind) =>
        form(button(op, label, kind), r.id, "line");
      const peer = escape(r.nickname);
      const block = one("block", "Block", "stop");
      const title = `<h3>${peer}</h3>`;
      if (r.state === "blocked")
        return `<article>${title}<p>Blocked</p>${one("remove", "Unblock", "soft")}</article>`;
      if (r.state === "request")
        return `<article>${title}${
          r.outgoing
            ? "<p>Waiting for approval</p>" + one("remove", "Withdraw", "soft")
            : "<p>Check who sent this request in your own chat before accepting. Nicknames can repeat.</p>" +
              one("accept", "Accept") +
              one("remove", "Decline", "soft")
        }${block}</article>`;
      return `<article>${title}
    ${r.visiting ? `<p class="status">Checked in · ${areas.get(r.visiting)}${r.sharing === r.visiting ? " · Same resort" : ""}</p>` : "<p>No shared check-in</p>"}
    ${r.waved ? "<p>👋 Waved to you</p>" : ""}
    ${r.sent ? "<p>Wave sent</p>" : one("wave", "👋 Wave", "soft")}
    ${
      r.sharing
        ? `<p>You shared ${areas.get(r.sharing)} until 6 pm IST.</p>${one("stop", "Stop sharing", "stop")}`
        : end
          ? `<details><summary>Share a resort</summary>${form(
              `<label>Today’s resort<select name="area" required>
        <option value="">Choose a resort</option>${areaOptions()}</select></label>
        <label><input type="checkbox" name="consent" required value="yes"> Share only with ${peer} until 6 pm IST today.</label>
        ${button("share", "Confirm check-in")}`,
              r.id,
            )}</details>`
          : "<p>Check-ins have ended for today.</p>"
    }
    <details><summary>Manage connection</summary>${one("remove", "Remove friend", "soft")}${block}</details></article>`;
    })
    .join("");
  return `<div data-private data-lifetime="${expiry - now}">${
    name
      ? `
    <section><h2>${name}</h2><p>${me.sport === "Both" ? "Ski & snowboard" : me.sport} · Home · ${areas.get(me.home)}</p>
    <details><summary>Edit account profile</summary>${profile}</details></section>
    ${groups}
    <section><h2>My Snowpack</h2><p>Check-ins show only the resort name. GPS is a separate choice in Map. Check-ins expire at 6 pm IST. Waves last 30 minutes.</p>
    <p>Last checked ${new Date(now + 330 * minute).toISOString().slice(11, 16)} IST · Self-reported</p>
    <a href="/">Refresh Snowpack</a>
    <p>Stop all sharing ends your resort check-ins and GPS sharing on all devices. Others may still see old points until they refresh.</p>
    ${form(button("hide", "Stop all sharing", "stop"))}
    ${cards || "<p>Invite someone you know to ride together.</p>"}</section>
    <details><summary>Add a friend</summary><p>Create a code and send it privately. Only the latest code works. Requests expire in 24 hours.</p>
    ${form(button("invite", "Create invite code") + (me.until_ms > now ? button("cancel", "Cancel code", "soft") : ""))}
    ${form(`<label>Friend’s code<input name="code" autocomplete="off" required maxlength="24"></label>${button("join", "Request to join", "soft")}`)}
    </details>`
      : `<section><h2>Create your account profile</h2>${profile}</section>`
  }
    <details><summary>Privacy & account</summary><p>Signing out ends all sessions, stops sharing and cancels your code. Delete your account to remove your profile and connections too. Your local guest profile stays on your device.</p>
    ${
      linked
        ? "<p>Email sign-in is linked to this account.</p>"
        : mail
          ? `<details><summary>Add email sign-in</summary>${instructions}
    <p>Create an email login, verify the email, then return here and choose Link verified email. Only link an email you control. Link within ten minutes of signing in with Google.</p>
    ${form(mailFields(true))}</details>`
          : ""
    }
    ${form(button("logout", "Sign out everywhere", "soft"))}
    ${form(`${linked ? '<p>Confirm your linked login to also remove it from Firebase.</p><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label>' : ""}<label><input type="checkbox" required name="confirm" value="delete"> Permanently remove my AIP account, favourites and Snowpack connections.</label>${button("delete", "Delete account", "stop")}`)}
    <a href="https://alpineindiaproject.com/community.html">Report a concern privately</a></details></div>`;
}
