import { test } from "node:test";
import assert from "node:assert/strict";
import { Doc } from "../src/offline-zod.mjs";
import { z } from "zod/v4";
import { createParser } from "@openuidev/lang-core";
import { createRendererRuntime } from "@openuidev/lang-core/runtime";
import { compile, localBrief, makeLibrary, readBrief } from "../src/program.mjs";
import {
  checkOffer,
  choose,
  CASES,
  checklist,
  draft,
  focusFor,
  receipt,
  samples,
} from "../src/decide.mjs";
import { amount, readListing, validPair } from "../src/listings.mjs";
import examples from "../src/examples.json" with { type: "json" };

test("the offline validator checks ordinary records without compiling code", () => {
  assert.equal(z.config().jitless, true);
  const schema = z.object({ name: z.string(), count: z.number() });
  const row = { name: "Mac mini", count: 2 };
  assert.deepEqual(schema.parse(row), row);
  assert.equal(schema.safeParse({ ...row, count: "unknown" }).success, false);
  assert.throws(() => new Doc(), /code generation is disabled/);
});

test("prices and fees belong to different fields", () => {
  assert.deepEqual(
    readListing("M2 MacBook Air in silver. 16 GB RAM, 512 GB SSD. $485 + $10 shipping"),
    { machine: "MacBook Air", chip: "M2", ram: 16, disk: 512, price: 485, extra: 10 },
  );
  assert.deepEqual(readListing("Used MacBook Pro M1 Pro 16GB 1TB $1,099.00 + $45"), {
    machine: "MacBook Pro",
    chip: "M1 Pro",
    ram: 16,
    disk: 1024,
    price: 1099,
    extra: 45,
  });
  assert.equal(readListing("M2 Mac mini, asking $325.").price, 325);
  assert.equal(readListing("M2 Mac mini, asking $325.00.").price, 325);
  assert.equal(readListing("$500 shipping included").price, 500);
  assert.equal(readListing("$500 shipping included").extra, null);
  assert.equal(readListing("$500 all-in").extra, 0);
});
test("ambiguous prices and incomplete costs stay unknown", () => {
  for (const s of [
    "$100 deposit",
    "$500 or $400",
    "$12/mo",
    "$200.75",
    "$100 off",
    "Nothing listed",
  ])
    assert.equal(readListing(s).price, null, s);
  for (const s of [
    "$450",
    "$450 + $10 shipping + tax",
    "$450 + $10 shipping + $20 fee",
    "$450 before tax",
  ])
    assert.equal(readListing(s).extra, null, s);
  assert.equal(readListing("8 GB RAM or 16 GB RAM, 512 GB SSD").ram, null);
  assert.equal(readListing("external 1 TB SSD").disk, null);
  assert.equal(readListing("Mac mini M2 and MacBook Air M1").machine, null);
  assert.equal(readListing("M1 Pro 16 / 512").ram, null);
});
test("fields accept zero but never negative, fractional or out-of-range amounts", () => {
  assert.equal(amount("0"), 0);
  for (const s of ["", "$7", "1.5", "0x24", "-1", 100000, "1e2"]) assert.equal(amount(s), null);
  const pair = samples("Desk or bag");
  assert.ok(validPair(pair));
  assert.ok(!validPair([{ ...pair[0], price: -1 }, pair[1]]));
  assert.ok(!validPair([{ ...pair[0], chip: "Pretend" }, pair[1]]));
});
test("a budget never silently expands when an offer is over", () => {
  const [a, b] = samples("Hidden fees");
  const fee = checkOffer(a, 500, "Code", "Laptop");
  assert.equal(fee.status, "over");
  assert.equal(fee.over, 75);
  const gap = checkOffer(b, 500, "Code", "Laptop");
  assert.equal(gap.status, "ask");
  assert.equal(gap.total, null);
  assert.equal(choose(fee, gap).id, "B");
  assert.equal(choose(fee, gap, "A").mode, "over");
  assert.equal(checkOffer({ ...b, extra: 30 }, 500, "Code", "Laptop").note, "At your limit");
  const unknown = checkOffer({ ...b, price: 520 }, 500, "Code", "Laptop");
  assert.equal(unknown.note, "At least $20 over");
});
test("a meaningful gap can beat a known option, and tied totals stay tied", () => {
  const [x, y] = samples("Two desktops");
  const a = checkOffer(x, 520, "Code", "Either");
  const b = checkOffer(y, 520, "Code", "Either");
  const alt = (data) => checkOffer({ ...y, ...data }, 520, "Code", "Either");
  assert.equal(choose(a, b).id, "A");
  assert.equal(choose(a, alt({ ram: null })).id, "A");
  assert.equal(choose(a, alt({ ram: null, price: 300 })).mode, "ask");
  assert.equal(choose(a, alt({ price: 330 })).tied, true);
  assert.equal(choose(a, b, "B").id, "B");
});
test("a desktop never passes as a laptop", () => {
  const rows = samples("Two desktops").map((r) => checkOffer(r, 9000, "Code", "Laptop"));
  assert.equal(choose(...rows).mode, "neither");
  assert.equal(focusFor("Mac mini", "Battery"), "Ports");
  assert.equal(choose(...rows, "A").mode, "skip");
});
test("field sheets and questions contain just the chosen listing", () => {
  const r = checkOffer(samples("Desk or bag")[1], 500, "Code", "Laptop");
  assert.deepEqual(
    checklist(r, "Battery").map(([key]) => key),
    ["specs", "Battery", "Screen", "handoff"],
  );
  assert.equal(checklist(r, "Screen").length, 4);
  const slip = receipt(r, "Code", "Laptop", 500, "Battery", ["Battery"]);
  assert.match(slip, /\[x\] Battery/);
  assert.match(slip, /Memory +Unknown/);
  assert.doesNotMatch(slip, /Mac mini/);
  assert.equal(draft(r, ["ram", "ram"]).match(/How much/g).length, 1);
});
test("generated programs cannot add arbitrary statements", () => {
  const h = localBrief("Code", "Laptop", "Battery");
  assert.deepEqual(readBrief(h), { work: "Code", shape: "Laptop", focus: "Battery" });
  for (const extra of ["\n", " trailing", "\n$budget = 99999", "\nroot = Other()"])
    assert.throws(() => readBrief(h + extra));
  assert.throws(() => readBrief(h.replace("Battery", "Other")));
  assert.throws(() => compile(h, samples("Hidden fees"), -1));
});

function runtime(pair, program, budget = 500) {
  const library = makeLibrary(pair);
  const source = compile(program, pair, budget);
  const errors = [];
  const renderer = createRendererRuntime({
    library,
    callbacks: () => ({ onError: (e) => errors.push(...e) }),
  });
  let res = renderer.render(source, false);
  renderer.mount();
  function step(patch = {}) {
    for (const [k, v] of Object.entries(patch)) res.view.store.set(k, v);
    res = renderer.render(source, false);
    renderer.commit();
    assert.deepEqual(errors, []);
    return res.tree.root.props;
  }
  return { step, close: () => renderer.unmount() };
}

test("all saved model outputs parse and mount on all listing pairs", () => {
  for (const name of Object.keys(CASES)) {
    const pair = samples(name),
      library = makeLibrary(pair);
    for (const e of examples) {
      const header = readBrief(e.program),
        src = compile(e.program, pair, 500);
      const parse = createParser(library.toJSONSchema(), "Desk").parse(src);
      assert.equal(parse.root.typeName, "Desk");
      assert.equal(parse.meta.incomplete, false);
      for (const k of ["unresolved", "errors", "orphaned"]) assert.deepEqual(parse.meta[k], []);
      const run = runtime(pair, e.program);
      try {
        const v = run.step();
        assert.equal(v.offers.length, 2);
        assert.equal(v.test.typeName, header.focus);
        assert.ok(["Ask", "Inspect", "BudgetGap", "Pass"].includes(v.sheet.typeName));
      } finally {
        run.close();
      }
    }
  }
});
test("the official OpenUI runtime changes screens after a seller reply", () => {
  const { step, close } = runtime(samples("Desk or bag"), examples[0].program);
  try {
    const s = (patch) => step(patch).sheet;
    assert.equal(s().typeName, "Ask");
    assert.equal(s({ $ramB: 16 }).typeName, "Inspect");
    assert.equal(s({ $budget: 450 }).typeName, "BudgetGap");
    assert.equal(s().props.row.over, 10);
    assert.equal(s({ $budget: 500 }).props.row.delta, 40);
    assert.equal(s({ $ramB: 8 }).typeName, "Pass");
    assert.equal(s({ $shape: "Either", $work: "Everyday" }).props.row.id, "A");
    assert.equal(s({ $pin: "B" }).props.row.id, "B");
    assert.equal(s({ $pin: "" }).props.row.id, "A");
  } finally {
    close();
  }
});
test("all work, mobility, budget and selection combinations agree with price arithmetic", () => {
  let count = 0;
  for (const name of Object.keys(CASES)) {
    const pair = samples(name);
    const run = runtime(pair, examples[0].program);
    try {
      for (const $budget of [0, 350, 459, 460, 499, 500, 575, 1000])
        for (const $work of ["Code", "Video", "Everyday"])
          for (const $shape of ["Either", "Laptop"])
            for (const $pin of ["A", "B", ""]) {
              const { sheet, offers } = run.step({ $budget, $work, $shape, $pin });
              const r = sheet.props.row;
              if ($pin) assert.equal(r.id, $pin);
              for (const o of offers.map((x) => x.props.row)) {
                assert.equal(
                  o.total,
                  o.price == null || o.extra == null ? null : o.price + o.extra,
                );
                if (o.status === "inspect") {
                  assert.ok(o.total <= $budget);
                  assert.equal(o.missing.length, 0);
                  if ($shape === "Laptop") assert.match(o.machine, /^MacBook/);
                }
              }
              if (sheet.typeName === "Inspect") assert.ok(r.total <= $budget);
              if (sheet.typeName === "BudgetGap") assert.ok(r.minimum > $budget);
              if (sheet.typeName === "Ask") assert.ok(r.missing.length);
              count++;
            }
    } finally {
      run.close();
    }
  }
  assert.equal(count, 432);
});

test("clearing a slot never invents a competing offer or seller", () => {
  const full = checkOffer(samples("Desk or bag")[0], 500, "Everyday", "Either");
  const empty = (id) => checkOffer({ ...readListing(""), id }, 500, "Everyday", "Either");
  assert.equal(choose(full, empty("B")).mode, "inspect");
  assert.equal(choose(full, empty("B"), "B").empty, true);
  assert.equal(choose(empty("A"), empty("B")).note, "Add a listing");
});
