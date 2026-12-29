const pledge = document.querySelector("#pledge");
const choices = [...pledge.querySelectorAll('input[type="checkbox"]')];
const take = pledge.querySelector("#take-pledge");
const reset = pledge.querySelector("#reset-pledge");
const message = pledge.querySelector("#pledge-status");

function updatePledge() {
  const count = choices.filter((choice) => choice.checked).length;
  take.disabled = count !== choices.length;
  message.textContent = take.disabled
    ? count + " of " + choices.length + " selected. Choose all five to take the pledge."
    : "All five selected. You can take the pledge now.";
}

pledge.addEventListener("change", updatePledge);
take.addEventListener("click", () => {
  for (const choice of choices) choice.disabled = true;
  take.hidden = true;
  message.textContent = "Pledge taken. Before your next trip, pack a bag for everything you’ll bring back.";
  reset.focus();
});
reset.addEventListener("click", () => {
  for (const choice of choices) {
    choice.checked = false;
    choice.disabled = false;
  }
  take.hidden = false;
  updatePledge();
  choices[0].focus();
});
updatePledge();
pledge.querySelector("#pledge-controls").hidden = false;
