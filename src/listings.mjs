import { CHIPS, MACHINES, MEMORY, SSD, validAmount } from "./decide.mjs";

function unique(values) {
  return values.length && new Set(values).size === 1 ? values[0] : null;
}

export function readListing(input) {
  // A small conservative parser for one listing. The human editor is the gate.
  // Never send or store raw pasted text. A capacity without units is not evidence.
  const text = input
    .normalize("NFKC")
    .toLowerCase()
    .slice(0, 2400)
    .replace(/\bmac\s+book\b/g, "macbook")
    .replace(/(\d),(?=\d{3}\b)/g, "$1");
  const machine = unique(MACHINES.filter((n) => text.includes(n.toLowerCase())));
  const chips = Array.from(text.matchAll(/\b(?:m[1-6](?:\s+(?:pro|max|ultra))?|intel)\b/g), (x) =>
    CHIPS.find((c) => c.toLowerCase() === x[0].replace(/\s+/g, " ")),
  ).filter(Boolean);
  const chip = unique(chips);
  const ram = [],
    disk = [];
  for (const m of text.matchAll(/\b(\d{1,5})\s*(t|g)b\b/gi)) {
    const n = +m[1] * (m[2] === "t" ? 1024 : 1);
    const before = text.slice(0, m.index).slice(-12);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 22);
    if (/\b(external|usb|icloud|includes? free)\s*$/.test(before)) continue;
    if (/^\s*(ram|memory|unified)\b/.test(after)) ram.push(n);
    else if (/^\s*(ssd|drive|storage|flash)\b/.test(after)) disk.push(n);
    else if (/\b(ram|memory)\s*[:=]\s*$/.test(before)) ram.push(n);
    else if (/\b(ssd|storage)\s*[:=]\s*$/.test(before)) disk.push(n);
    else if (m[2] === "t" || n >= 256) disk.push(n);
    else if (n <= 96) ram.push(n);
  }
  const price = [],
    extra = [];
  for (const m of text.matchAll(/(?:\$|usd\s*)\s*(\d{1,5})(?:\.00)?(?!\d|[.,]\d)/g)) {
    const before = text.slice(0, m.index).slice(-30);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 26);
    const n = Number(m[1]);
    if (
      /^\s*(off|deposit|monthly|\/mo|rebate|discount|down)\b/.test(after) ||
      /\b(?:deposit|save|was|paid|retail|discount|incl\.?|worth)\s*[:\-]?\s*$/.test(before)
    )
      continue;
    const amountIsFee =
      /\b(shipping|delivery|fees?|tax|extras?)\s*[:=]?\s*$/.test(before) ||
      /^\s*(shipping|delivery|fees?|tax|extras?)\b(?!\s*(?:included|free|incl\.?|extra|not included|[:$]))/.test(
        after,
      );
    if (amountIsFee || /\+\s*$/.test(before)) extra.push(n);
    else price.push(n);
  }
  const prose = text.replace(/(?:tax|fees?|shipping|delivery)\s+(?:are\s+)?(?:included|free)/g, "");
  if (
    /\b(?:plus|excluding|before)\s+(?:tax|fees?|shipping|delivery)\b|\+\s*(?:tax|fees?)(?!\s*[:$])/i.test(
      prose,
    )
  )
    extra.push(null);
  if (/\b(no extra (fees|costs)|all[ -]in|total includes all fees)\b/.test(text)) extra.push(0);
  return {
    machine,
    chip,
    ram: MEMORY.includes(unique(ram)) ? unique(ram) : null,
    disk: SSD.includes(unique(disk)) ? unique(disk) : null,
    price: unique(price),
    extra: extra.length === 1 ? extra[0] : null,
  };
}

export function amount(v) {
  const clean = String(v).trim();
  return /^\d{1,5}$/.test(clean) && validAmount(+clean) ? Number(clean) : null;
}

export function validPair(rows) {
  if (!Array.isArray(rows) || rows.length !== 2) return false;
  return rows.every(
    (r, i) =>
      r &&
      r.id === (i ? "B" : "A") &&
      (r.machine === null || MACHINES.includes(r.machine)) &&
      (r.chip === null || CHIPS.includes(r.chip)) &&
      (r.ram === null || MEMORY.includes(r.ram)) &&
      (r.disk === null || SSD.includes(r.disk)) &&
      (r.price === null || validAmount(r.price)) &&
      (r.extra === null || validAmount(r.extra)),
  );
}
