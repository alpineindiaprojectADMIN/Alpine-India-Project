import { section, intro, rows, link } from "./layout.mjs";
export const lessons =
  intro(
    "Beginner guide",
    "Your first day on snow",
    "Start with one decision. Which sport would you like to try? Find an instructor who teaches that discipline, then plan your trip around the lesson.",
    link("/academy.html", "AIP Academy videos", "btn") + link("/conditions.html", "Weather and warnings"),
  ) +
  section(
    "Skis or a snowboard?",
    rows([
      [
        "Start skiing",
        "You have a ski on each foot. Ask for a first-timer group on a designated learning slope. Expect time to walk in boots, put skis on, slide a short distance and practise stopping before taking a lift.",
        "ski",
      ],
      [
        "Start snowboarding",
        "Both feet share one board. Look for a snowboard instructor and boots in your size. Ask about stance, skating with one foot free, using an edge to slow down and getting up after a fall.",
        "board",
      ],
      [
        "How to choose",
        "Think about what you enjoy and which lessons are actually running. If you’re unsure, rent for a day. A friend who rides well may still struggle to teach a beginner.",
      ],
      [
        "Before you book",
        `Compare ${link("/explore.html", "destinations")} and ask about group size, languages, accessible transport, lesson length, weather cancellations and where beginners meet. Include travel days and a backup plan for closures.`,
      ],
    ]),
  ) +
  section(
    "Pack for a day outside",
    rows([
      [
        "Rent first",
        "Ask the shop to fit boots, skis and bindings or a board and bindings. Tell staff your experience. Have them check your setup and a correctly fitted snow-sports helmet. Ask if poles and goggles are included.",
      ],
      [
        "Bring or borrow",
        "Pack a base layer, warm mid-layer, waterproof jacket and trousers, gloves, suitable socks, goggles, sun protection, water and a dry change. Ask what your school supplies before buying anything.",
      ],
      [
        "Budget",
        "Ask for separate quotes for lessons, lift access, hire, deposit, accommodation, food and the last road transfer. Compare what a residential course includes against daily prices. " +
          link("/iism-course.html#costs", "See what a Gulmarg course costs"),
      ],
      [
        "On arrival",
        "Confirm the meeting point and open learning area with staff. Leave time for fitting. Ask your instructor to show you how to stop, where to rest and how to call patrol. Stop when tired.",
      ],
    ]),
    "packing",
    "paper",
  ) +
  section(
    "From a lesson to a qualification",
    `<p>Basic courses introduce control and turning. Intermediate and advanced groups may require earlier certificates or specific grades. Before enrolling, ask who assesses you, which skills are tested and what evidence you’ll receive.</p>
<p>A method of instruction course is a separate step. Ask the institute and the organisation you hope to teach with which credentials they recognise. Course completion alone doesn’t establish permission to teach.</p>
${link("/training.html", "Compare institutes")} · ${link("/opportunities.html", "See course notices")}`,
    "levels",
  ) +
  section(
    "Know the boundary",
    rows([
      [
        "On the piste",
        "Control your speed for the visibility and people around you. Give riders below you room, look up and down before joining, and stop where others can see you. Respect signs, closures and staff instructions.",
      ],
      [
        "Beyond the markers",
        "Ask patrol which runs are open and managed today. Managed terrain still carries risks. Outside that area there may be no avalanche control, patrol or quick rescue, even beside a lift. Tracks tell you nothing about current stability.",
      ],
      [
        "Before leaving",
        "As a beginner, stay on open controlled slopes with instruction. For future travel beyond them, seek formal avalanche and companion rescue education, qualified local guidance and current local advisories. Check " +
          link("https://sachet.ndma.gov.in/", "NDMA alerts") +
          " and local authorities before travel. Learn to use appropriate rescue equipment with trained partners. Turn back if uncertain.",
      ],
      [
        "If help is needed",
        `Contact local patrol. India’s general emergency number is 112. Coverage and rescue access vary. AIP cannot dispatch help. ${link("/conditions.html#bulletins", "Find official bulletins")} · ${link("/academy.html#avalanche", "Avalanche awareness lessons")}`,
      ],
      [
        "Leave less behind",
        "Follow local access rules, keep away from closed meadows, take your rubbish home and ask before photographing people. " +
          link("/respect-the-mountains.html", "Respect the mountains") + " · " + link("/academy.html#stewardship", "Watch the lessons"),
      ],
    ]),
    "risk",
    "dark",
  );
