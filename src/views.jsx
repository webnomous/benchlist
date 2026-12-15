import React, { useState, useContext, useRef, useEffect } from "react";
import { useStateField } from "@openuidev/react-lang";
import { Icon, Computer } from "./art.jsx";
import {
  JOBS,
  portable,
  formatFact,
  money,
  size,
  draft,
  checklist,
  receipt,
  focusFor,
  tests,
  TITLES,
} from "./decide.mjs";
import { amount } from "./listings.mjs";

export const Session = React.createContext(null);
const ForMachine = React.createContext(null);
export const cx = (...xs) => xs.filter(Boolean).join(" ");
function Criteria({ props }) {
  const work = useStateField("work", props.work),
    shape = useStateField("shape", props.shape);
  const pin = useStateField("pin", props.pin),
    budget = useStateField("budget", props.budget);
  const [typing, setTyping] = useState(null);
  const active = shape.value === "Laptop";
  const info = JOBS[work.value] ?? JOBS.Everyday;
  function change(field, value) {
    field.setValue(value);
    pin.setValue("");
  }
  function changeBudget(value) {
    setTyping(null);
    if (value != null) change(budget, Math.min(99999, Math.max(0, value)));
  }
  return (
    <div className="criteria">
      <div className="work">
        <div className="control-head">
          <span className="eyebrow">I use it for</span>
          <span className="threshold" title="Illustrative minimums for this comparison">
            {info.ram} GB RAM · {size(info.disk)} SSD
          </span>
        </div>
        <div className="jobs" role="group" aria-label="Workload">
          {Object.keys(JOBS).map((k) => (
            <button
              key={k}
              aria-pressed={work.value === k}
              title={JOBS[k].task}
              onClick={() => change(work, k)}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="travel">
        <span className="eyebrow">Portability</span>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          className="toggle"
          onClick={() => change(shape, active ? "Either" : "Laptop")}
        >
          <span className="switch" />
          <span>Laptop only</span>
        </button>
      </div>
      <div className="money">
        <label className="eyebrow" htmlFor="limit">
          My limit · USD
        </label>
        <div className="stepper">
          <button
            aria-label="Lower budget by 50 dollars"
            disabled={!budget.value}
            onClick={() => changeBudget(budget.value - 50)}
          >
            <Icon name="minus" n={16} />
          </button>
          <div>
            <span>$</span>
            <input
              value={typing ?? String(budget.value)}
              id="limit"
              inputMode="numeric"
              maxLength="5"
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                if (/^\d{0,5}$/.test(e.target.value)) setTyping(e.target.value);
              }}
              onBlur={() => {
                if (typing != null) changeBudget(amount(typing));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                  e.currentTarget.value = String(budget.value);
                  setTyping(null);
                }
              }}
            />
          </div>
          <button
            aria-label="Raise budget by 50 dollars"
            disabled={budget.value >= 99999}
            onClick={() => changeBudget(budget.value + 50)}
          >
            <Icon name="plus" n={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
function Listing({ props }) {
  const { row: r, next } = props,
    pin = useStateField("pin", props.pin);
  const { edit, findSheet } = useContext(Session);
  const selected = next === r.id,
    manual = pin.value === r.id;
  function select() {
    pin.setValue(manual ? "" : r.id);
    if (!manual && matchMedia("(max-width: 979px)").matches) requestAnimationFrame(findSheet);
  }
  return (
    <article
      className={cx("listing", "slot" + r.id, selected && "selected")}
      aria-label={"Listing " + r.id}
    >
      <div className="card-cap">
        <div className="cap-label">
          <span className="letter">{r.id}</span>{" "}
          {r.machine ? (portable(r.machine) ? "Laptop" : "Desktop") : "Listing"}
        </div>
        <button
          className="round edit"
          aria-label={"Edit listing " + r.id}
          onClick={() => edit(r.id)}
        >
          <Icon name="pen" n={15} />
        </button>
        <Computer slot={r.id} machine={r.machine} />
      </div>
      <div className="facts">
        <div className="item-title">
          <h2>{r.machine || "Unknown model"}</h2>
          {r.chip && <small>{r.chip}</small>}
        </div>
        <div className="price">
          <b>{r.total === null ? "—" : money(r.total)}</b>
          <span>{r.total === null ? "Incomplete total" : "Total cost"}</span>
        </div>
        <dl>
          {["price", "extra", "ram", "disk", ...(r.chip ? [] : ["chip"])].map((k) => (
            <div className={cx(r[k] === null && "gap")} key={k}>
              <dt>{TITLES[k]}</dt>
              <dd>
                {r[k] === null ? (
                  <button
                    className="missing"
                    aria-label={"Fill missing " + TITLES[k].toLowerCase() + " for " + r.id}
                    onClick={() => edit(r.id, k)}
                  >
                    <Icon name="alert" n={14} />
                    Unknown
                  </button>
                ) : (
                  formatFact(k, r[k])
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className={cx("tag", r.status)}>
          <Icon
            name={
              r.status === "inspect"
                ? "check"
                : r.status === "ask"
                  ? "search"
                  : r.status === "over"
                    ? "alert"
                    : "minus"
            }
            n={16}
          />
          <span>{r.note}</span>
        </div>
        <button
          className={cx("review", manual && "manual")}
          aria-pressed={manual}
          aria-label={manual ? "Return to automatic comparison" : "Review listing " + r.id}
          onClick={select}
        >
          {manual ? "Return to auto" : selected ? "Review " + r.id : "Look at " + r.id}
          <Icon name={manual ? "undo" : "go"} n={16} />
        </button>
      </div>
    </article>
  );
}

function Copy({ text, label = "Copy question" }) {
  const [result, setResult] = useState(""),
    ref = useRef(null);
  useEffect(() => setResult(""), [text]);
  useEffect(() => {
    if (result === "done") {
      const id = setTimeout(() => setResult(""), 2200);
      return () => clearTimeout(id);
    }
  }, [result]);
  return (
    <>
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setResult("done");
          } catch {
            setResult("manual");
            requestAnimationFrame(() => ref.current?.select());
          }
        }}
      >
        <Icon name={result === "done" ? "check" : "copy"} n={16} />
        <span aria-live="polite">{result === "done" ? "Copied" : label}</span>
      </button>
      {result === "manual" && (
        <label className="plain">
          Select and copy locally
          <textarea ref={ref} readOnly value={text} />
        </label>
      )}
    </>
  );
}

function Stamp({ r, label }) {
  return (
    <div className="stamp">
      <span className="stamp-id">{r.id ? "Listing " + r.id : "A + B"}</span>
      <span>{r.pinned ? "Manual review" : label}</span>
    </div>
  );
}
function Ask({ props }) {
  const r = props.row,
    id = r.id;
  const ramA = useStateField("ramA", props.ramA),
    ramB = useStateField("ramB", props.ramB);
  const ram = id === "A" ? ramA : ramB;
  const { edit, announce } = useContext(Session);
  const [select, setSelect] = useState(r.missing[0]);
  useEffect(() => setSelect(r.missing[0]), [id, r.missing.join(",")]);
  const key = r.missing.includes(select) ? select : r.missing[0];
  if (r.empty) {
    return (
      <div className="action-content">
        <Stamp r={r} label="Empty slot" />
        <h2 tabIndex="-1">Add listing {id}.</h2>
        <p>Paste an offer or fill in its details. You can leave unknowns blank.</p>
        <button className="primary" onClick={() => edit(id)}>
          <Icon name="plus" n={16} /> Add listing {id}
        </button>
      </div>
    );
  }
  return (
    <div className="action-content">
      <Stamp r={r} label="Ask first" />
      <h2 tabIndex="-1">Ask about {TITLES[key].toLowerCase()}.</h2>
      <p>
        {r.machine ? "The " + r.machine : "Listing " + r.id}
        {r.delta == null
          ? " has an incomplete total."
          : r.delta
            ? " leaves " + money(r.delta) + " in your budget."
            : " is right at your limit."}{" "}
        {r.missing.length === 1
          ? "One detail is missing."
          : r.missing.length + " details are missing."}
      </p>
      {r.missing.length > 1 && (
        <div className="choose-gap" role="group" aria-label="Choose a question">
          {r.missing.map((k) => (
            <button key={k} aria-pressed={key === k} onClick={() => setSelect(k)}>
              {TITLES[k]}
            </button>
          ))}
        </div>
      )}
      <blockquote>{draft(r, [key])}</blockquote>
      <Copy text={draft(r, [key])} />
      <div className="rule" />
      <span className="eyebrow">Seller replied?</span>
      {key === "ram" ? (
        <div className="answers">
          {[8, 16, 24].map((n) => (
            <button
              key={n}
              onClick={() => {
                ram.setValue(n);
                announce("Recorded " + n + " GB for " + id + ".");
              }}
            >
              {n} GB
            </button>
          ))}
          <button onClick={() => edit(id, "ram")}>Other</button>
        </div>
      ) : (
        <button className="outline" onClick={() => edit(id, key)}>
          <Icon name="pen" n={15} />
          Add {TITLES[key].toLowerCase()}
        </button>
      )}
      <p className="fine">Messages stay here until you copy them.</p>
    </div>
  );
}
function Inspect({ props: { row: r } }) {
  const { work, shape, budget, focus, checked, setChecked, saveSheet } = useContext(Session);
  const key = r.id;
  const list = checklist(r, focus);
  const done = (checked[key] || []).filter((k) => list.some(([i]) => i === k));
  const delta = r.total != null && r.other?.status === "inspect" ? r.other.total - r.total : null;
  return (
    <div className="action-content inspect-body">
      <Stamp r={r} label="Ready to check" />
      <h2 tabIndex="-1">Inspect {key} first.</h2>
      <p>
        {r.tied
          ? "Both fit at the same total. Check either one."
          : delta > 0
            ? "Both fit. " + key + " costs " + money(delta) + " less."
            : "It fits your stated limits."}{" "}
        Check the actual Mac before deciding.
      </p>
      <div className="check-progress">
        <span className="eyebrow">At the meetup</span>
        <span className="mono">
          {done.length} / {list.length}
        </span>
      </div>
      <div className="meter">
        <i style={{ width: (100 * done.length) / list.length + "%" }} />
      </div>
      <div className="tasks">
        {list.map(([k, t, d]) => (
          <div className="task" key={k}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(k)}
                onChange={() =>
                  setChecked((all) => ({
                    ...all,
                    [key]: done.includes(k) ? done.filter((n) => n !== k) : [...done, k],
                  }))
                }
              />
              <span>{t}</span>
            </label>
            <details>
              <summary aria-label={"How to check " + t}>
                <Icon name="down" n={16} />
              </summary>
              <p>{d}</p>
            </details>
          </div>
        ))}
      </div>
      <button
        className="primary"
        onClick={() => saveSheet(r.id, receipt(r, work, shape, budget, focus, done))}
      >
        <Icon name="save" n={17} />
        Save field sheet
      </button>
      {done.length === list.length && (
        <p className="fine" role="status">
          All four marked. Your notes stay on this device.
        </p>
      )}
    </div>
  );
}
function BudgetGap({ props: { row: r } }) {
  const { budget, edit } = useContext(Session);
  const askPrice = budget - (r.extra ?? 0);
  return (
    <div className="action-content">
      <Stamp r={r} label="Above budget" />
      <h2 tabIndex="-1">
        {r.total === null ? "At least " : ""}
        {money(r.over)} over.
      </h2>
      <p>
        {r.pinned
          ? "This listing exceeds your limit."
          : "Even the closest match exceeds your limit."}{" "}
        Keep the limit and ask for a lower price.
      </p>
      <div className="math">
        <div>
          Limit <b>{money(budget)}</b>
        </div>
        <div>
          Extra costs <b>{r.extra == null ? "Unknown" : "− " + money(r.extra)}</b>
        </div>
        <div>
          Most for the Mac{" "}
          <b>{r.extra === null ? "Unknown" : askPrice >= 0 ? money(askPrice) : "None"}</b>
        </div>
      </div>
      <blockquote>{draft(r, ["cap"])}</blockquote>
      <Copy text={draft(r, ["cap"])} />
      <button className="link" onClick={() => edit(r.id, "price")}>
        Add a price reply <Icon name="pen" n={14} />
      </button>
    </div>
  );
}
function Pass({ props: { row: r } }) {
  const { edit } = useContext(Session);
  return (
    <div className="action-content">
      <Stamp r={r} label="Keep looking" />
      <h2 tabIndex="-1">{r.mode === "neither" ? "Neither fits." : "Skip " + r.id + "."}</h2>
      <p>
        {r.mode === "neither"
          ? "A lower price alone won’t solve this. Look for a different listing or change the workload."
          : "This listing misses at least one requirement."}
      </p>
      {(r.rows ?? [r]).map((o) => (
        <div className="reason" key={o.id}>
          <strong>
            {o.id} · {o.machine || "Unknown Mac"}
          </strong>
          <div>{o.excludes.join(" · ")}</div>
          <button onClick={() => edit(o.id)}>
            Replace listing <Icon name="go" n={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
function Desk({ props, renderNode }) {
  const { findSheet } = useContext(Session);
  // Before mount, OpenUI can emit the layout while the two @Check calls
  // and @Choose still have null results. Wait for all three before reading a row.
  if (!props.sheet?.props?.row || !props.offers?.every((v) => v?.props?.row)) {
    return <main aria-busy="true" aria-label="Comparing listings" />;
  }
  return (
    <main>
      {renderNode(props.controls)}
      <button className="jump" onClick={findSheet}>
        Next step <Icon name="down" n={15} />
      </button>
      <div className="cards">
        {props.offers.map((v, i) => (
          <React.Fragment key={i}>{renderNode(v)}</React.Fragment>
        ))}
        <aside id="next" className="sheet" aria-label="Next step" aria-live="polite">
          <div className="ticket-head">
            <Icon name="paper" n={17} />
            <span>Next step</span>
            <div className="barcode" />
          </div>
          {renderNode(props.sheet)}
        </aside>
      </div>
      <ForMachine.Provider value={props.sheet?.props?.row?.machine}>
        <div className="tip">{renderNode(props.test)}</div>
      </ForMachine.Provider>
    </main>
  );
}
function Priority({ name }) {
  const { research } = useContext(Session);
  const machine = useContext(ForMachine);
  if (machine) name = focusFor(machine, name);
  return (
    <>
      <div className="lens">
        <Icon name={name} n={23} />
      </div>
      <div>
        <strong>{tests[name].title}</strong>
        <p>{tests[name].text}</p>
      </div>
      <button className="link" onClick={research}>
        Check sources <Icon name="go" n={16} />
      </button>
    </>
  );
}
export const components = {
  Desk,
  Listing,
  Ask,
  Inspect,
  BudgetGap,
  Pass,
  Priorities: Criteria,
  ...Object.fromEntries(Object.keys(tests).map((name) => [name, () => <Priority name={name} />])),
};
