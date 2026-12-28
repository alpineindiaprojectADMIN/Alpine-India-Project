import { escape } from "./layout.mjs";
export const options = (values) => values.map((v) => `<option>${escape(v)}</option>`).join("");
export function filters(label, selects, entries, checks = []) {
  return `<div class="directory">
<div class="filters" hidden>
<label>Search ${label}<input type="search" maxlength="100" /></label>
${Object.entries(selects)
  .map(
    ([name, values]) =>
      `<label>${name}<select data-field="${name}"><option value="">All</option>${options([...new Set(values)])}</select></label>`,
  )
  .join("")}
${checks.length ? `<fieldset><legend>Show only places with evidence of</legend>${checks.map((name) => `<label><input type="checkbox" value="${name}" /> ${name}</label>`).join("")}</fieldset>` : ""}
<button type="button" class="reset">Clear filters</button></div>
<p class="result" role="status"></p>
${entries.map(({ fields, html }) => `<div class="item" data-fields="${escape(JSON.stringify(fields))}">${html}</div>`).join("\n")}
</div>`;
}
