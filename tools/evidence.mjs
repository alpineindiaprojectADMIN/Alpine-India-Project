import assert from "node:assert/strict";

// Only publications whose scope has been checked can support a listing.
const providers = {
  IISM: ["ministry", "iismgulmarg.in", "schedule", "Indian Institute of Skiing and Mountaineering"],
  "JIM & WS": ["defence", "www.jawaharinstitutepahalgam.com", "jim", "Jawahar Institute of Mountaineering and Winter Sports"],
  ABVIMAS: ["tourism", "www.abvimas.org", "manali", "Atal Bihari Vajpayee Institute of Mountaineering and Allied Sports"],
  NIM: ["defence", "www.nimindia.net", "nim", "Nehru Institute of Mountaineering"],
};
const publishers = {
  ministry: "master-tourism.digifootprint.gov.in",
  defence: "www.dodmod.gov.in",
  tourism: "www.incredibleindia.gov.in",
  hp: "himachaltourism.gov.in",
  district: "chamoli.gov.in",
  baramulla: "baramulla.nic.in",
  hire: "iismgulmarg.in",
  admission: "iismgulmarg.in",
  clothing: "iismgulmarg.in",
  reach: "iismgulmarg.in",
  hostel: "www.iismgulmarg.in",
  water: "www.iismgulmarg.in",
  register: "admission.iismgulmarg.in",
  teaching: "www.abvimas.org",
  jispa: "www.abvimas.org",
  contact: "www.jawaharinstitutepahalgam.com",
  apply: "www.nimindia.net",
  faq: "www.nimindia.net",
};
for (const [, domain, programme] of Object.values(providers)) publishers[programme] = domain;
const destinations = {
  gulmarg: ["baramulla", "schedule", "admission", "hire"],
  auli: ["district"],
  solang: ["hp", "manali"],
  narkanda: ["hp"],
  pahalgam: ["jim"],
  dayara: ["nim", "faq"],
  kargil: ["schedule", "admission"],
  jispa: ["jispa"],
};

function day(value) {
  assert.equal(typeof value, "string", "A source review date is required for every listing");
  assert(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().startsWith(value), "Invalid date " + value);
  return Date.parse(value) / 86400000;
}

function checkPublisher(sources, key) {
  assert(Object.hasOwn(sources, key), "Unknown source " + key);
  const [label, href] = sources[key];
  const url = new URL(href);
  assert(label.trim() && url.protocol === "https:" && !url.username && !url.password && !url.port,
    "Use a named HTTPS source without embedded credentials");
  assert(Object.hasOwn(publishers, key) && publishers[key] === url.hostname, "Unexpected publisher for " + key);
}

export function verifyListings({ places, institutes, opportunities, sources, tracks, iismGuide }, today) {
  const now = day(today);
  const seen = new Set();
  function check(item, id, interval) {
    assert(!seen.has(id), "Duplicate listing " + id);
    seen.add(id);
    const age = now - day(item.checked);
    assert(age >= 0 && age < interval, id + " needs a current source review or removal");
    assert(item.sources?.length && new Set(item.sources).size === item.sources.length,
      id + " needs distinct source references");
    for (const key of item.sources) checkPublisher(sources, key);
    assert(!Object.keys(item).some((key) =>
      /certif|credential|accredit|licen[cs]|guide|instructor|verified|operations|availability/i.test(key)),
      id + " contains a restricted credential or operational field");
    assert(!/\b(certified|accredited|licensed|guaranteed|endorsed|authorised|authorized)\b/i.test(JSON.stringify(item)),
      id + " contains an unsupported status claim");
  }
  check(iismGuide, "iism-course", 30);
  assert(["schedule", "admission", "register", "clothing", "reach", "hostel", "water"]
    .every((key) => iismGuide.sources.includes(key)), "Missing IISM guide evidence");
  for (const place of places) {
    check(place, place.id, place.courses ? 30 : 90);
    assert(Object.hasOwn(destinations, place.id) && destinations[place.id].every((key) => place.sources.includes(key)),
      "Check destination evidence for " + place.id);
    assert.equal(typeof place.ski, "boolean", "Skiing must be explicit");
    if (place.id === "kargil") assert(!place.cost, "Kargil fee sources disagree");
  }
  for (const institute of institutes) {
    check(institute, institute.short, 30);
    assert(Object.hasOwn(providers, institute.short), "Review institute identity before listing");
    const [identity, , programme, name] = providers[institute.short];
    assert(institute.name === name && institute.identity === identity,
      "Independent government identity reference required for " + institute.short);
    checkPublisher(sources, identity);
    assert(institute.sources.includes(programme),
      "Provider programme required for " + institute.short);
  }
  for (const notice of opportunities) {
    check(notice, notice.title + " " + notice.start, 7);
    assert(day(notice.start) <= day(notice.end), "Reversed course dates");
    if (notice.deadline) assert(day(notice.deadline) <= day(notice.end), "Invalid deadline");
    assert(notice.organiser === "IISM" && institutes.some((i) => i.short === notice.organiser)
      && notice.sources.includes("schedule") && notice.sources.includes("admission")
      && notice.registration === "register",
      "Unreviewed organiser, schedule or application destination");
    checkPublisher(sources, notice.registration);
    if (notice.location === "Kargil") assert(!notice.fees, "Kargil fee sources disagree");
  }
  for (const track of tracks) {
    const age = now - day(track.checked);
    assert(age >= 0 && age < 90 && track.source?.trim() && track.videos.length,
      "Review Academy track " + track.id);
    for (const [code] of track.videos) assert(/^[\w-]{11}$/.test(code), "Invalid video ID");
  }
  return seen.size;
}
