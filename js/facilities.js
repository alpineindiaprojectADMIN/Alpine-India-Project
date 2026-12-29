(() => {
  const section = document.querySelector("#facilities");
  const panels = [...section.querySelectorAll("details")];
  const selected = document.querySelector("#forecast-place");
  const jump = document.querySelector("#forecast-facilities");

  let timer;
  function update() {
    clearTimeout(timer);
    const now = Date.now();
    let next = Infinity;
    for (const panel of panels) {
      const items = panel.querySelectorAll("li");
      const counts = { Open: 0, Limited: 0, "On hold": 0, Closed: 0, Unconfirmed: items.length };
      for (const item of items) {
        if (!item.dataset.notice) continue;
        const { status, issued, expires } = JSON.parse(item.dataset.notice);
        const from = Date.parse(issued);
        const until = Date.parse(expires);
        const valid = from <= now && now < until;
        if (now < from) next = Math.min(next, from);
        else if (valid) next = Math.min(next, until);
        const state = item.querySelector(".facility-state");
        state.textContent = valid ? status : "Unconfirmed";
        state.classList.toggle("confirmed", valid);
        item.querySelector(".facility-notice").hidden = !valid;
        if (valid) {
          counts[status]++;
          counts.Unconfirmed--;
        }
      }
      const summary = counts.Unconfirmed === items.length ? "Status unconfirmed" :
        Object.entries(counts).filter(([, count]) => count)
          .map(([label, count]) => count + " " + label.toLowerCase()).join(" · ");
      panel.querySelector(".facility-count").textContent = summary;
      if (panel.id === "facilities-" + selected.value) {
        jump.href = "#" + panel.id;
        jump.textContent = selected.selectedOptions[0].text + " facilities · " + summary + " ↗";
      }
    }
    if (Number.isFinite(next)) timer = setTimeout(update, Math.min(next - now, 86400000));
  }

  function reveal() {
    const target = panels.find((panel) => "#" + panel.id === location.hash);
    if (target) {
      target.open = true;
      target.scrollIntoView();
    }
  }

  selected.addEventListener("change", update);
  window.addEventListener("hashchange", reveal);
  jump.addEventListener("click", () => {
    if (jump.hash === location.hash) reveal();
  });
  document.addEventListener("visibilitychange", update);
  window.addEventListener("pageshow", update);
  update();
  reveal();
})();
