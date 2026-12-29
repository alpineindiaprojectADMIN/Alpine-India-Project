import { sources } from "./guide.mjs";

// These sources establish what exists. A dated operator notice is separate.
const company = ["J&K Cable Car Corporation", "https://jammukashmircablecar.com/"];
const gondola = ["Gondola project", "https://jammukashmircablecar.com/projects/gulmarg-gondola.html"];
const solang = ["HP Public Works inspection (PDF)", "https://hppwd.hp.gov.in/sites/default/files/Newsolang%20ropeway%20inspection%20%281%29.pdf"];

export const facilities = {
  gulmarg: [
    { name: "Gondola · Phase 1", source: gondola },
    { name: "Gondola · Phase 2", source: gondola },
    { name: "Kongdori chairlift", source: company },
    { name: "Ski hire", source: sources.hire },
    { name: "Ski and snowboard courses", source: sources.schedule },
  ],
  auli: [
    { name: "Joshimath–Auli ropeway", source: sources.district },
    { name: "Auli chairlift", source: ["Government study · table 7-3 (PDF)", "https://mbda.gov.in/sites/default/files/shillong-peak-feasibility-reporteia-29-01-2021.pdf#page=80"] },
    { name: "Ski rope lifts", source: sources.district },
  ],
  solang: [
    { name: "Solang ropeway", source: solang },
    { name: "Basic ski training", source: sources.manali },
  ],
  narkanda: [
    { name: "Ski instruction", source: sources.hp },
    { name: "Equipment hire", source: sources.hp },
  ],
  pahalgam: [
    { name: "Pahalgam drag lift", source: ["J&K Cable Car Corporation", "https://jammukashmircablecar.com/projects/pahalgam-ski-lift.html"] },
    { name: "Ski training · confirm venue", source: sources.jim },
  ],
  dayara: [
    { name: "Ski training · confirm venue", source: sources.nim },
  ],
  kargil: [
    { name: "Ski courses", source: sources.schedule },
  ],
  jispa: [
    { name: "Ski training", source: sources.jispa },
    { name: "Centre hostel", source: sources.jispa },
  ],
};
