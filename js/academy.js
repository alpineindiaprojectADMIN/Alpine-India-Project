// Only watched video IDs are stored, and only when the visitor opts in.
const library = document.querySelector("#watchlist");
const lessons = [...library.querySelectorAll("[data-video]")];
const remember = library.querySelector("#remember");
const saveNote = library.querySelector("#save-note");
const progressKey = "aip.academy.v1";

function updateProgress() {
  const watched = lessons.filter((box) => box.checked).map((box) => box.dataset.video);
  library.querySelector("progress").value = watched.length;
  library.querySelector("#progress-text").textContent = watched.length + " of " + lessons.length + " watched";
  return watched;
}

function saveProgress() {
  const watched = updateProgress();
  try {
    if (remember.checked) {
      localStorage.setItem(progressKey, JSON.stringify(watched));
      saveNote.textContent = "Saved in this browser only. Anyone using this browser can see your progress.";
    } else {
      localStorage.removeItem(progressKey);
      saveNote.textContent = "Saving is off. Your selections will clear when you reload.";
    }
  } catch {
    remember.checked = false;
    saveNote.textContent = "Storage unavailable. Changes apply to this page only. Clear site data to remove prior saves.";
  }
}

try {
  const saved = JSON.parse(localStorage.getItem(progressKey));
  if (Array.isArray(saved)) {
    remember.checked = true;
    for (const box of lessons) box.checked = saved.includes(box.dataset.video);
    saveNote.textContent = "Progress restored from this browser.";
  }
} catch {
  saveNote.textContent = "Saved progress could not be read. You can still use all lessons.";
}
for (const box of lessons) {
  box.addEventListener("change", () => {
    if (remember.checked) saveProgress();
    else updateProgress();
  });
}
remember.addEventListener("change", saveProgress);
library.querySelector("#clear-videos").addEventListener("click", () => {
  for (const box of lessons) box.checked = false;
  remember.checked = false;
  saveProgress();
});
updateProgress();
library.querySelector(".study-tools").hidden = false;

for (const question of document.querySelectorAll(".review-question")) {
  const feedback = question.querySelector("[data-answer]");
  const explanation = question.querySelector(".explanation");
  question.addEventListener("change", (event) => {
    const correct = event.target.value === feedback.dataset.answer;
    feedback.textContent = (correct ? "Correct. " : "Try again. ") + explanation.textContent;
  });
}
