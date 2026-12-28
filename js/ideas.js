const form = document.querySelector("#idea");
const notice = document.querySelector("#notice");
const review = document.querySelector("#review");
const draft = document.querySelector("#draft");
const compose = document.querySelector("#compose");
const recipient = compose.href;
const topic = new URLSearchParams(location.search).get("topic");
if (topic && /^[a-z-]{2,40}$/.test(topic)) form.elements.title.value = "Suggestion for " + topic;

function clearPreview() {
  review.hidden = true;
  draft.value = "";
  compose.href = recipient;
  notice.textContent = "";
}
function announce(message) {
  notice.textContent = message;
  notice.focus();
}
form.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
  clearPreview();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearPreview();
  const values = new FormData(form);
  const get = (key) => String(values.get(key) || "").trim();
  if (get("website")) return announce("Couldn’t prepare this draft. Please write directly by email.");
  for (const field of form.querySelectorAll("[required]")) {
    if (!get(field.name)) {
      field.setCustomValidity("Please enter more than spaces.");
      field.reportValidity();
      return;
    }
  }
  const lines = [
    "AIP idea · " + get("title"),
    "Problem: " + get("problem"),
    "Suggestion: " + get("suggestion"),
    "Category: " + get("category"),
    "For: " + get("benefit"),
    "Area: " + get("location"),
    "",
    "Private moderation only",
    "Anonymous publication allowed: " + (values.has("consent") ? "Yes" : "No"),
    "Can help: " + get("help"),
    "Name: " + get("person"),
    "Reply: " + get("email"),
  ];
  draft.value = lines.join("\n");
  const url = recipient + "?subject=AIP%20idea&body=" + encodeURIComponent(draft.value.toWellFormed());
  compose.hidden = url.length > 1800;
  if (!compose.hidden) compose.href = url;
  review.hidden = false;
  announce(
    compose.hidden
      ? "Long draft. Copy it into an email. Nothing has been sent."
      : "Draft ready for review. Nothing has been sent.",
  );
});
document.querySelector("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    announce("Copied. Send it in your email app. Nothing has been sent yet.");
  } catch {
    notice.textContent = "Copy unavailable. Select and copy the text manually.";
    draft.focus();
    draft.select();
  }
});
form.hidden = false;
window.addEventListener("pagehide", () => {
  form.reset();
  clearPreview();
});
