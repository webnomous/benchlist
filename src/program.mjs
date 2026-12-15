import { createLibrary, defineComponent, defineFunction, reactive } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { checkOffer, choose, JOBS, tests } from "./decide.mjs";
import { validPair } from "./listings.mjs";

const START = "root = Desk(controls, [left, right], sheet, test)";
const ACCEPT =
  /^\$work = "(Everyday|Code|Video)"\n\$shape = "(Either|Laptop)"\ntest = (Battery|Ports|Storage|Screen)\(\)\nroot = Desk\(controls, \[left, right\], sheet, test\)$/;
export function readBrief(s) {
  const match = ACCEPT.exec(s);
  if (!match || match[0] !== s) throw Error("Unexpected OpenUI header");
  return { work: match[1], shape: match[2], focus: match[3] };
}

export function localBrief(work, shape, test) {
  const header = [
    "$work = " + JSON.stringify(work),
    "$shape = " + JSON.stringify(shape),
    "test = " + test + "()",
    START,
  ].join("\n");
  readBrief(header);
  return header;
}

// The first four lines are a verbatim validated generation. The renderer
// resolves its forward references against these trusted host definitions.
// Only finite numbers, nulls and the fixed slots A/B can enter the body.
export function compile(header, listings, budget) {
  readBrief(header);
  if (!validPair(listings) || !Number.isInteger(budget) || budget < 0 || budget > 99999)
    throw Error("Invalid sheet");
  const [a, b] = listings;
  return [
    header,
    "$budget = " + budget,
    '$pin = ""',
    "$ramA = " + (a.ram ?? 0),
    "$ramB = " + (b.ram ?? 0),
    "controls = Priorities($work, $shape, $budget, $pin)",
    'first = @Check("A", $work, $shape, $budget, $ramA)',
    'second = @Check("B", $work, $shape, $budget, $ramB)',
    "pick = @Choose(first, second, $pin)",
    "left = Listing(first, pick.id, $pin)",
    "right = Listing(second, pick.id, $pin)",
    'sheet = pick.mode == "ask" ? Ask(pick, $ramA, $ramB)',
    '  : pick.mode == "inspect" ? Inspect(pick)',
    '  : pick.mode == "over" ? BudgetGap(pick)',
    "  : Pass(pick)",
  ].join("\n");
}

export function makeLibrary(listings, components = {}) {
  if (!validPair(listings)) throw Error("Expected two listings");
  const types = [];
  const def = (name, fields, description) => {
    const c = defineComponent({
      name,
      description,
      props: z.object(fields),
      component: components[name] || (() => null),
    });
    types.push(c);
    return c.ref;
  };
  const check = defineFunction({
    name: "Check",
    description: "Evaluate known facts against the selected profile.",
    params: z.object({
      id: z.enum(["A", "B"]),
      work: z.enum(Object.keys(JOBS)),
      shape: z.enum(["Either", "Laptop"]),
      budget: z.number(),
      ram: z.number(),
    }),
    fn: ({ id, work, shape, budget, ram }) =>
      checkOffer({ ...listings[id === "A" ? 0 : 1], ram: ram || null }, budget, work, shape),
  });
  const select = defineFunction({
    name: "Choose",
    description: "Choose the next useful action. A manual pin always wins.",
    params: z.object({ a: z.any(), b: z.any(), pin: z.string() }),
    fn: ({ a, b, pin }) => (a && b ? choose(a, b, pin) : null),
  });
  const stringField = () => reactive(z.string());
  const numberField = () => reactive(z.number());
  const controls = def(
    "Priorities",
    { work: stringField(), shape: stringField(), budget: numberField(), pin: stringField() },
    "Set a workload, a portability requirement and a price limit.",
  );
  const offer = def(
    "Listing",
    { row: z.any(), next: z.string(), pin: stringField() },
    "Show the actual seller claims, unknowns and computed totals for one item.",
  );
  const ask = def(
    "Ask",
    { row: z.any(), ramA: numberField(), ramB: numberField() },
    "Ask the seller for a missing fact and record their answer.",
  );
  const inspect = def(
    "Inspect",
    { row: z.any() },
    "Show a physical checklist for a listing that fits.",
  );
  const over = def(
    "BudgetGap",
    { row: z.any() },
    "Explain the gap when all viable offers are too expensive.",
  );
  const pass = def("Pass", { row: z.any() }, "Explain what is missing when no machine fits.");
  const testRefs = Object.keys(tests).map((name) => def(name, {}, tests[name].text));
  def(
    "Desk",
    {
      controls,
      offers: z.array(offer),
      sheet: z.union([ask, inspect, over, pass]),
      test: z.union(testRefs),
    },
    "Render a working comparison with controls, two offers and a next step.",
  );
  return createLibrary({ root: "Desk", components: types, functions: [check, select] });
}
