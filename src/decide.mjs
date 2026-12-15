// Model output can choose a shopping brief. Only the deterministic rules below
// can compare prices or decide which specifications are missing.
export const JOBS = {
  Everyday: { ram: 8, disk: 256, task: "Write and browse" },
  Code: { ram: 16, disk: 256, task: "Build software" },
  Video: { ram: 16, disk: 512, task: "Edit video" },
};
export const MACHINES = ["Mac mini", "MacBook Air", "MacBook Pro", "Mac Studio", "iMac", "Mac Pro"];
export const MEMORY = [8, 12, 16, 18, 24, 32, 36, 48, 64, 96, 128, 192, 256, 512];
export const SSD = [128, 256, 512, 1024, 2048, 4096, 8192, 16384];
export const TITLES = {
  price: "Price",
  extra: "Extra costs",
  ram: "Memory",
  disk: "Storage",
  chip: "Chip",
  machine: "Model",
};
export const CHIPS = [
  "M1",
  "M2",
  "M3",
  "M4",
  "M5",
  "M6",
  "Intel",
  "Other",
  ...["M1", "M2", "M3", "M4", "M5"].flatMap((m) => [m + " Pro", m + " Max"]),
  "M1 Ultra",
  "M2 Ultra",
  "M3 Ultra",
];
// All figures below are fictional. No market prices or availability are implied.
export const CASES = {
  "Desk or bag": [
    { machine: "Mac mini", chip: "M2", price: 325, extra: 0, ram: 8, disk: 256 },
    { machine: "MacBook Air", chip: "M1", price: 435, extra: 25, ram: null, disk: 512 },
  ],
  "Hidden fees": [
    { machine: "MacBook Pro", chip: "M1 Pro", price: 490, extra: 85, ram: 16, disk: 512 },
    { machine: "MacBook Air", chip: "M2", price: 470, extra: null, ram: 16, disk: 256 },
  ],
  "Two desktops": [
    { machine: "Mac mini", chip: "M1", price: 340, extra: 10, ram: 16, disk: 256 },
    { machine: "Mac mini", chip: "M2", price: 480, extra: 20, ram: 16, disk: 512 },
  ],
};
export const samples = (name) => CASES[name].map((f, i) => ({ ...f, id: i ? "B" : "A" }));
export const money = (x) => (x == null ? "Unknown" : "$" + x.toLocaleString("en-US"));
export const size = (x) => (!x ? "Unknown" : x >= 1024 ? x / 1024 + " TB" : x + " GB");
export const portable = (machine) => Boolean(machine?.startsWith("MacBook"));
export const validAmount = (x) => Number.isInteger(x) && x >= 0 && x <= 99999;

export function checkOffer(offer, budget, work, shape) {
  const job = JOBS[work];
  if (!job || !validAmount(budget) || !["Either", "Laptop"].includes(shape))
    throw Error("Invalid criteria");
  const { machine, chip, price, extra, ram, disk } = offer;
  const missing = Object.keys(TITLES).filter((k) => offer[k] == null);
  const empty = missing.length === Object.keys(TITLES).length;
  const total = price != null && extra != null ? price + extra : null;
  const minimum = (price ?? 0) + (extra ?? 0);
  const excludes = [];
  if (shape === "Laptop" && machine && !portable(machine)) excludes.push("Desktop only");
  if (ram != null && ram < job.ram) excludes.push("Needs " + job.ram + " GB memory");
  if (disk != null && disk < job.disk) excludes.push("Needs " + size(job.disk) + " storage");
  const over = Math.max(0, minimum - budget);
  const status = excludes.length ? "skip" : over ? "over" : missing.length ? "ask" : "inspect";
  const id = offer.id;
  const gap = missing[0];
  const delta = total == null ? null : budget - total;
  const note = {
    skip: excludes[0],
    over: (total == null ? "At least " : "") + money(over) + " over",
    ask: empty ? "Add a listing" : TITLES[gap] + " missing",
    inspect: delta === 0 ? "At your limit" : money(delta) + " to spare",
  }[status];
  return {
    id,
    machine,
    chip,
    price,
    extra,
    ram,
    disk,
    minimum,
    total,
    missing,
    empty,
    delta,
    excludes,
    status,
    over,
    note,
  };
}

export function choose(a, b, pin = "") {
  const rows = [a, b];
  const selected = rows.find((x) => x.id === pin);
  const viable = rows.filter((x) => !x.excludes.length);
  const ready = viable.filter((x) => x.status === "inspect").sort((x, y) => x.total - y.total);
  const pending = viable
    .filter((x) => x.status === "ask" && !x.empty)
    .sort((x, y) => x.missing.length - y.missing.length || x.minimum - y.minimum);
  // A missing quote can still beat a complete listing. Ask before declaring a winner.
  const gap = pending.find((x) => !ready.length || x.minimum < ready[0].total);
  const nearest = viable.filter((x) => x.status === "over").sort((x, y) => x.over - y.over)[0];
  const auto = gap ?? ready[0] ?? pending[0] ?? nearest ?? rows.find((x) => x.empty);
  if (!selected && !auto) return { mode: "neither", id: "", rows };
  const best = selected ?? auto;
  const other = rows.find((x) => x.id !== best.id);
  const tied =
    best.status === "inspect" && other.status === "inspect" && other.total === best.total;
  return { ...best, mode: best.status, pinned: !!selected, tied, other };
}

export function question(row, key) {
  return {
    price: "What is your asking price for the computer?",
    extra: "How much would I pay beyond the asking price, including shipping and other fees?",
    chip: "Which chip or processor does About This Mac show?",
    machine: "What is the full model name in About This Mac?",
    ram: "How much memory does About This Mac show?",
    disk: "What is the total built-in storage capacity?",
    handoff: "Can I check setup after it is erased, including any account or organization prompts?",
    ports: "Could I test the ports with my own cable?",
    battery: "What battery condition and cycle count does it show?",
    screen: "Can I check the display for bright spots or lines?",
    storage: "Can I confirm the total and available storage in Settings?",
    cap: "Is there any flexibility on the total price?",
  }[key];
}

export function draft(row, keys) {
  const name = [row.chip, row.machine || "Mac"].filter(Boolean).join(" ");
  return (
    "Hi! I'm interested in your " +
    name +
    ". " +
    Array.from(new Set(keys))
      .map((k) => question(row, k))
      .filter(Boolean)
      .join(" ") +
    " Thanks!"
  );
}

export function formatFact(field, value) {
  if (value == null) return "Unknown";
  if (["price", "extra", "total"].includes(field)) return money(value);
  if (field === "ram" || field === "disk") return size(value);
  return value;
}

export function focusFor(machine, source) {
  if (source === "Battery" && !portable(machine)) return "Ports";
  if (source === "Screen" && !portable(machine) && machine !== "iMac") return "Ports";
  return source;
}

export const tests = {
  Battery: {
    title: "Battery condition",
    text: "Open System Information → Power. Check the condition and cycle count.",
  },
  Ports: {
    title: "Ports and accessories",
    text: "Try your own cable and screen. Confirm the power supply is included.",
  },
  Screen: {
    title: "Display quality",
    text: "Check a plain light background and a dark one for spots or lines.",
  },
  Storage: {
    title: "Storage capacity",
    text: "Check capacity in System Settings → General → Storage. Available space is a separate figure.",
  },
};
export function checklist(row, focus) {
  const main = focusFor(row.machine, focus);
  const extra = portable(row.machine)
    ? main === "Battery"
      ? "Screen"
      : "Battery"
    : main === "Ports"
      ? "Storage"
      : "Ports";
  return [
    ["specs", "Match the listing", "Check the model, chip, memory and storage on the actual Mac."],
    [main, tests[main].title, tests[main].text],
    [extra, tests[extra].title, tests[extra].text],
    [
      "handoff",
      "Check setup together",
      "Ask the seller to erase it first. Start setup online. Pause if it asks for a previous owner or an organization.",
    ],
  ];
}
export function receipt(row, work, shape, budget, focus, checked = []) {
  const job = JOBS[work];
  return [
    "BENCHLIST    /    FIELD SHEET   " + row.id,
    [row.machine, row.chip].filter(Boolean).join("  ·  ") || "Unknown Mac",
    "Goal    " +
      work +
      "    " +
      job.ram +
      " GB RAM    " +
      size(job.disk) +
      " SSD    " +
      (shape === "Laptop" ? "Laptop only" : "Any form"),
    "Budget  " + money(budget),
    "",
    ...Object.keys(TITLES).map((k) => TITLES[k].padEnd(13) + formatFact(k, row[k])),
    "Total        " + money(row.total),
    row.note,
    "",
    ...row.missing.map((k) => "? " + question(row, k)),
    ...checklist(row, focus).map(
      ([k, t, d]) => (checked.includes(k) ? "[x] " : "[ ] ") + t + "\n    " + d,
    ),
    "",
    "All prices in USD. Figures are entered by the buyer. Verify the Mac in person.",
    "Made locally with Benchlist by Webnomous.",
  ].join("\n");
}
