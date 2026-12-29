const header = document.querySelector(".site-header");
const printDay = document.querySelector("#print-day");
if (printDay) {
  printDay.hidden = false;
  printDay.addEventListener("click", () => window.print());
}
const toggle = header.querySelector(".menu-toggle");
const nav = document.getElementById("main-nav");
function menu(open) {
  header.classList.toggle("nav-open", open);
  toggle.setAttribute("aria-expanded", String(open));
}
toggle.hidden = false;
header.classList.add("interactive");
toggle.addEventListener("click", () => menu(!header.classList.contains("nav-open")));
header.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("nav-open")) {
    menu(false);
    toggle.focus();
  }
});
nav.addEventListener("click", () => menu(false));
document.addEventListener("click", (e) => {
  if (!header.contains(e.target)) menu(false);
});
header.addEventListener("focusout", (e) => {
  if (!header.contains(e.relatedTarget)) menu(false);
});
matchMedia("(max-width: 780px)").addEventListener("change", () => menu(false));

const video = document.querySelector("video");
if (video) {
  // Playback is opt-in on every connection, including reduced-motion devices.
  const button = document.querySelector("#play");
  button.hidden = false;
  video.addEventListener("play", () => {
    button.textContent = "Pause film";
    button.classList.add("playing");
  });
  video.addEventListener("pause", () => {
    button.textContent = "Play film";
    button.classList.remove("playing");
  });
  button.addEventListener("click", async () => {
    if (!video.paused) return video.pause();
    try {
      await video.play();
    } catch {
      const fallback = document.createElement("a");
      fallback.href = video.querySelector("source").src;
      fallback.textContent = "Open video file";
      button.replaceWith(fallback);
      video.hidden = true;
    }
  });
}

const clock = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" });
function dateState({ start, end, checked, deadline }, today) {
  if (today > end) return "Expired";
  if (!checked || Date.parse(today) - Date.parse(checked) >= 7 * 86400000) return "Recheck notice";
  if (today >= start) return "Within scheduled dates";
  if (deadline && today > deadline) return "Deadline passed";
  return "Upcoming";
}
function updateDates() {
  const today = clock.format(new Date());
  let remaining = 2;
  for (const event of document.querySelectorAll("[data-start]")) {
    const status = dateState(event.dataset, today);
    event.querySelector(".timing").textContent = status;
    if (event.closest(".teasers")) event.hidden = status !== "Upcoming" || remaining-- <= 0;
  }
  const empty = document.querySelector(".empty");
  if (empty) empty.hidden = remaining < 2;
}
updateDates();
for (const directory of document.querySelectorAll(".directory")) {
  const filters = directory.querySelector(".filters");
  const search = filters.querySelector("[type=search]");
  const items = [...directory.querySelectorAll(".item")];
  function filter() {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const item of items) {
      const record = JSON.parse(item.dataset.fields);
      const timing = item.querySelector(".timing");
      if (timing) record.Status = timing.textContent;
      const selected = [...filters.querySelectorAll("select")].every(
        (s) => !s.value || record[s.dataset.field] === s.value,
      );
      const tagged = [...filters.querySelectorAll(":checked[type=checkbox]")].every((c) =>
        record.tags.includes(c.value),
      );
      const matches = (item.textContent + " " + Object.values(record).join(" "))
        .toLowerCase()
        .includes(query);
      item.hidden = !(matches && tagged && selected);
      if (!item.hidden) shown++;
    }
    directory.querySelector(".result").textContent = shown
      ? shown + " of " + items.length + " shown"
      : "No matches. Try a different search or clear the filters.";
  }
  function clear() {
    for (const control of filters.querySelectorAll("select,input")) {
      if (control.type === "checkbox") control.checked = false;
      else control.value = "";
    }
    filter();
  }
  filters.hidden = false;
  filters.addEventListener("input", filter);
  filters.querySelector(".reset").addEventListener("click", () => {
    clear();
    search.focus();
  });
  const reveal = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target && directory.contains(target)) {
      clear();
      const details = target.querySelector("details");
      if (details) details.open = true;
      target.scrollIntoView();
    }
  };
  window.addEventListener("hashchange", reveal);
  window.addEventListener("pageshow", filter);
  filter();
  reveal();
}
if (document.querySelector("[data-start]")) {
  const refresh = () => {
    updateDates();
    document.querySelector(".filters")?.dispatchEvent(new Event("input"));
  };
  window.addEventListener("pageshow", refresh);
  setInterval(refresh, 60000);
}
