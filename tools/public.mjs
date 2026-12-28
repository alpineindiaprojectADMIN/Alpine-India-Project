import assert from "node:assert/strict";
import { categories, initiatives, statuses } from "../content/site.mjs";
import { checkText } from "../tests/privacy.mjs";

export const repository = "alpineindiaprojectADMIN/Alpine-India-Project";
export function published(records) {
  const ids = new Set();
  return records
    .filter((item) => item.approved === true)
    .map((record) => {
      const { id, title, category, initiative, status, progress, issue } = record;
      assert(/^[a-z][a-z-]+$/.test(id) && !ids.has(id));
      ids.add(id);
      assert(categories.includes(category) && statuses.includes(status));
      assert(initiatives.some(([name]) => name === initiative));
      for (const field of [title, progress]) {
        assert(typeof field === "string" && field.trim() && field.length <= 300);
        assert(!checkText(field) && !/https?:|@|[<>]/i.test(field), "Review public summary");
      }
      assert(issue === undefined || (Number.isSafeInteger(issue) && issue > 0));
      return { id, title, category, initiative, status, progress, issue };
    });
}

// Public issues can change status only. Titles, comments, authors and bodies never enter the export.
export function sync(records, issues) {
  return records.map((record) => {
    if (record.approved !== true || !record.issue) return record;
    const labels = issues.get(record.issue) ?? [];
    const matches = statuses.filter((s) => labels.includes("roadmap:" + s));
    assert(labels.includes("publishable") && matches.length === 1, "Review issue approval and status");
    return { ...record, status: matches[0] };
  });
}
