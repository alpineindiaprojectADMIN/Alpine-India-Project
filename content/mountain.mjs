// Each video links to its publisher. Duration is minutes and seconds.
export const tracks = [
  {
    id: "skiing",
    title: "First steps on skis",
    source: "PSIA-AASI · Eric Lipton",
    checked: "2026-12-29",
    videos: [
      ["LaF1tT1l7c0", "Boots, skis and how to carry them", "4:00"],
      ["l6AG5WLUaNo", "Moving on flat snow and getting up", "2:37"],
      ["zAQVuC1Q4mw", "Turning, stopping and using a chairlift", "3:13"],
    ],
    question: "What should I ask before my first lift ride?",
    answer: "Ask your instructor to check your stopping and speed control, explain how to get on and off, and confirm which learning area is open.",
  },
  {
    id: "snowboarding",
    title: "First steps on a board",
    source: "PSIA-AASI · Chris Rogers",
    checked: "2026-12-29",
    videos: [
      ["lF2lf5RGCOw", "Board, boots and bindings", "3:16"],
      ["9YGruvaETK4", "Moving around and standing up", "2:57"],
      ["eIcLMojBopA", "Stopping, turning and riding a chairlift", "5:03"],
    ],
    question: "What can I practise with an instructor before a lift?",
    answer: "Ask about moving with one foot free, stopping on both edges and getting up after a fall. Have the instructor check your equipment and choose the practice area.",
  },
  {
    id: "safety",
    title: "Sharing the slope",
    source: "National Ski Areas Association · US",
    checked: "2026-12-29",
    videos: [["euGO92z4MnM", "Your Responsibility Code", "6:15"]],
    question: "Whose rules apply on the mountain?",
    answer: "Follow the local operator’s signs, closures and patrol instructions. The video introduces US slope etiquette. Ask local staff about rules at your destination.",
  },
  {
    id: "avalanche",
    title: "Avalanche awareness",
    source: "Avalanche Canada",
    checked: "2026-12-29",
    videos: [["sEQfhpyusvM", "Know Before You Go", "15:24"]],
    question: "Does lift access mean the terrain is managed?",
    answer: "A lift can take you close to uncontrolled terrain. Ask local patrol where management ends. Stay on open, controlled runs as a beginner. Seek formal avalanche and rescue training with qualified local guidance before considering backcountry travel.",
    extra: ["https://avysavvy.avalanche.ca/en-ca", "Avy Savvy interactive tutorial"],
  },
  {
    id: "stewardship",
    title: "Respect the mountains",
    source: "Leave No Trace and the Bureau of Land Management, Utah · US examples",
    checked: "2026-12-29",
    videos: [
      ["fhWiGStG2hM", "Leave No Trace · Packing out waste", "2:17"],
      ["dzLkSNshTWM", "BLM Utah · Respecting wildlife", "4:10"],
    ],
    question: "What if an animal comes close while we’re eating?",
    answer: "Put food away, give the animal space and watch from a distance. Never feed or follow wildlife. Check local guidance before you visit.",
    extra: ["/respect-the-mountains.html", "Read the guide and take the Mountain Pledge"],
  },
];

export const regions = [
  ["Jammu & Kashmir and Ladakh", "Gulmarg, Pahalgam, Kargil", 18],
  ["Himachal Pradesh", "Solang Valley, Narkanda, Jispa", 3],
  ["Uttarakhand", "Auli, Dayara Bugyal, Khaliya Top", 14],
];

export const questions = [
  {
    prompt: "A resort’s website shows a piste map. Who can confirm which runs are open today?",
    choices: ["The map alone", "The local operator or patrol", "A visitor’s video from yesterday"],
    answer: 1,
    why: "A map describes the area. Ask the operator or patrol about current boundaries and closures.",
  },
  {
    prompt: "A snow report leaves the depth field blank. What do you know?",
    choices: ["The depth is unknown", "No snow fell today", "The depth hasn’t changed"],
    answer: 0,
    why: "A missing observation gives no reading. Snow depth and new snowfall measure different things.",
  },
  {
    prompt: "You have watched an avalanche film. What does your watchlist record?",
    choices: ["A rescue qualification", "Permission to leave marked runs", "Only the videos you marked"],
    answer: 2,
    why: "Video progress is for your own reference. Avalanche and rescue skills require supervised field training.",
  },
  {
    prompt: "You finish an orange on a snow day. Where does the peel go?",
    choices: ["Under the snow", "In your waste bag to take home", "Beside a tree for wildlife"],
    answer: 1,
    why: "Food scraps count as waste too. Carry the peel out with your wrappers and keep food away from wildlife.",
  },
];

export const conditions = {
  forecast: "https://mausam.imd.gov.in/",
  district: "https://mausam.imd.gov.in/responsive/districtWiseWarningGIS.php",
  snow: "https://mausam.imd.gov.in/srinagar/mcdata/daily.pdf",
  avalanche: "https://drdo.gov.in/drdo/en/documents/avalanche-warning-bulletin",
  emergency: "https://112.gov.in/",
};

export const dayChecks = [
  "Check the forecast date, district warnings and any local travel restrictions.",
  "Confirm the road, last return transport and a backup plan for closures.",
  "Ask the operator which lifts and runs are open and where patrol is based.",
  "Confirm your meeting point, lesson time and what your rental includes.",
  "Pack a refillable bottle and a bag for wrappers and food scraps.",
  "Save local contacts and share your plan with someone you trust.",
];
