import React, { useState, useRef, useEffect } from "react";
import { Computer, Icon } from "./art.jsx";
import { CHIPS, JOBS, MACHINES, MEMORY, SSD, size, TITLES } from "./decide.mjs";
import { readListing, amount, validPair } from "./listings.mjs";
import examples from "./examples.json";
import { readBrief } from "./program.mjs";

export function Dialog({ title, close, children, wide = false, focus }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const to = focus && dialog.querySelector('[name="' + focus + '"]');
    (to || dialog.querySelector("[data-first]") || dialog.querySelector("button"))?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        const b = ref.current.getBoundingClientRect();
        if (
          e.target === ref.current &&
          (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        )
          close();
      }}
    >
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="round" onClick={close} aria-label="Close">
          <Icon name="close" />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

export function Editor({ rows, slot, focus, apply, close }) {
  const [pair, setPair] = useState(rows),
    [tab, setTab] = useState(slot),
    [pastes, setPastes] = useState({});
  const [status, setStatus] = useState("");
  const [reviewed, setReviewed] = useState({});
  const row = pair[tab === "B" ? 1 : 0],
    paste = pastes[tab] || "";
  function change(update) {
    setStatus("");
    setPair(pair.map((a) => (a.id === tab ? { ...a, ...update } : a)));
  }
  function pick(name, items, format = (x) => x) {
    return (
      <label key={tab + name}>
        <span>{TITLES[name]}</span>
        <select
          name={name}
          value={row[name] ?? ""}
          onChange={(e) =>
            change({ [name]: items.find((x) => String(x) === e.target.value) ?? null })
          }
        >
          <option value="">Unknown</option>
          {items.map((i) => (
            <option key={i} value={i}>
              {format(i)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <Dialog title="Edit listings" close={close} focus={focus}>
      <div className="ed-tabs" role="group" aria-label="Listing to edit">
        {pair.map((r) => (
          <button
            data-first={tab === r.id ? "" : undefined}
            key={r.id}
            aria-pressed={tab === r.id}
            onClick={() => {
              setTab(r.id);
              setStatus("");
            }}
          >
            <Computer machine={r.machine} slot={r.id} small />
            <span>
              {r.id} · {r.machine || "Untitled"}
            </span>
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const unread = pair.find(({ id }) => pastes[id]?.trim() && pastes[id] !== reviewed[id]);
          if (unread) {
            setTab(unread.id);
            setStatus(
              "Choose Read listing " +
                unread.id +
                " to use the pasted text, or empty the text box to keep your own details.",
            );
            return;
          }
          if (validPair(pair)) apply(pair);
          else setStatus("Check the amounts. Use whole dollars between 0 and 99,999.");
        }}
      >
        <label className="paste">
          <span>Paste one description, without contact details</span>
          <textarea
            value={paste}
            onChange={(e) => {
              setStatus("");
              setPastes({ ...pastes, [tab]: e.target.value });
            }}
            rows="2"
            maxLength="2400"
            placeholder="MacBook Air M2, 16 GB RAM, 512 GB SSD, $485 + $10 shipping"
          />
        </label>
        <div className="parse-row">
          <button
            className="link"
            type="button"
            disabled={!paste.trim()}
            onClick={() => {
              const parsed = readListing(paste);
              if (Object.values(parsed).every((x) => x == null)) {
                setStatus("No clear specifications found. Add the details below.");
                return;
              }
              change(parsed);
              setReviewed({ ...reviewed, [tab]: paste });
              setStatus("Review the suggested details. Check all fees before using the total.");
            }}
          >
            <Icon name="rows" n={16} />
            Read listing {tab}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              change(readListing(""));
              setReviewed({ ...reviewed, [tab]: "" });
              setPastes({ ...pastes, [tab]: "" });
            }}
          >
            Clear {tab}
          </button>
        </div>
        {status && (
          <p className="notice" role="status">
            {status}
          </p>
        )}
        <div className="editor-grid">
          {pick("machine", MACHINES)}
          {pick("chip", CHIPS)}
          {["price", "extra"].map((k) => (
            <label key={k}>
              <span>{TITLES[k]} · USD</span>
              <input
                name={k}
                type="text"
                inputMode="numeric"
                value={row[k] ?? ""}
                placeholder="Unknown"
                maxLength="5"
                onChange={(e) => {
                  if (/^\d{0,5}$/.test(e.target.value)) change({ [k]: amount(e.target.value) });
                }}
              />
            </label>
          ))}
          {pick("ram", MEMORY, size)}
          {pick("disk", SSD, size)}
        </div>
        <p className="helper">
          Use whole dollars. Include tax, shipping and accessories in extra costs. Enter 0 only if
          there are none. Leave unknowns blank.
        </p>
        <div className="modal-bottom">
          <button type="button" className="quiet" onClick={close}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Compare both <Icon name="go" n={16} />
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function BriefPanel({ session, apply, close, live }) {
  const [brief, setBrief] = useState(session.description);
  const [status, setStatus] = useState(""),
    [raw, setRaw] = useState(""),
    [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function model() {
    const sentence = brief.trim();
    if (!live || !sentence || busy) return;
    setStatus("");
    setBusy(true);
    setResult(null);
    setRaw("");
    controller.current = new AbortController();
    try {
      const res = await fetch("/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: sentence }),
        signal: controller.current.signal,
      });
      if (!res.ok) throw Error("Unavailable");
      const stream = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let header = "";
      for (;;) {
        const { done, value } = await stream.read();
        if (done) break;
        header += value;
        if (header.length > 256) throw Error("Overlong");
        setRaw(header);
      }
      readBrief(header);
      setResult({ description: sentence, header, via: "Local Qwen3" });
    } catch (e) {
      if (e.name !== "AbortError")
        setStatus(
          "The local model couldn't return a valid screen. Try a saved example or set your own controls.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title="What will you use it for?" close={close}>
      {live ? (
        <>
          <p className="helper">
            Qwen3 runs on this computer. Describe your work in one sentence. Listing text and prices
            stay out of the model.
          </p>
          <label className="paste">
            <span>My brief</span>
            <textarea
              data-first
              rows="2"
              maxLength="240"
              value={brief}
              onChange={(e) => {
                setBrief(e.target.value);
                setResult(null);
                setRaw("");
              }}
              disabled={busy}
            />
          </label>
          {raw && <pre className="small-code">{raw}</pre>}
          {status && (
            <p className="notice" role="alert">
              {status}
            </p>
          )}
          {result ? (
            <div className="run-card">
              <b>Check the suggestion</b>
              <p>
                {readBrief(result.header).work} ·{" "}
                {readBrief(result.header).shape === "Laptop" ? "Laptop required" : "Either form"} ·{" "}
                {readBrief(result.header).focus} first
              </p>
              <button className="primary" onClick={() => apply(result)}>
                Use this screen <Icon name="go" n={16} />
              </button>
            </div>
          ) : (
            <button className="primary" disabled={busy || !brief.trim()} onClick={model}>
              <Icon name="bolt" n={17} />
              {busy ? "Generating locally…" : "Generate locally"}
            </button>
          )}
        </>
      ) : (
        <p className="helper">
          Choose a saved Qwen3 response or adjust the controls yourself. For new briefs, connect the
          optional local model in the README.
        </p>
      )}
      <p className="eyebrow samples-title">Recorded OpenUI programs</p>
      <div className="spreads">
        {examples.map(({ brief: b, program }, i) => (
          <button
            key={i}
            disabled={busy}
            onClick={() => apply({ header: program, description: b, via: "Saved Qwen3" })}
          >
            <Icon name={readBrief(program).focus} n={19} />
            <span>{b}</span>
            <Icon name="go" n={16} />
          </button>
        ))}
      </div>
      <details className="guide">
        <summary>What do the presets assume?</summary>
        <p>
          These are starting points for a shortlist. Your software may require more. Check your
          ports and operating system separately.
        </p>
        {Object.entries(JOBS).map(([name, x]) => (
          <p key={name}>
            <strong>{name}</strong> · {x.ram} GB RAM, {size(x.disk)} storage
          </p>
        ))}
      </details>
    </Dialog>
  );
}
export function SourcePanel({ header, program, origin, current, close, errors }) {
  return (
    <Dialog title="Inside this screen" close={close} wide>
      <p className="helper">
        <strong>{origin}.</strong> The first four lines choose controls, layout and a test. A
        trusted template connects them to the comparison rules. Edits change the live variables
        below.
      </p>
      <div className="values">
        {Object.entries(current).map(([k, v]) => (
          <span key={k}>
            {k} = {v === "" ? "auto" : String(v)}
          </span>
        ))}
      </div>
      <pre className="program">
        <span>{header}</span>
        {program.slice(header.length)}
      </pre>
      <div className="meta">
        {errors.length ? errors.join(" · ") : "OpenUI Lang · React renderer · Local comparison"}
      </div>
      <a
        className="link"
        href="https://www.openui.com/docs/openui-lang/interactivity"
        rel="noreferrer"
        target="_blank"
      >
        How bindings work <Icon name="go" n={16} />
      </a>
    </Dialog>
  );
}

const APPLE = [
  ["Seller preparation", "102773", "Apple's instructions for backing up and erasing a Mac."],
  ["Activation Lock", "102541", "What an account prompt can mean during setup."],
  ["Battery cycles", "102888", "Where to check a laptop's cycle count."],
  ["Storage", "102624", "Where to read the capacity and available space."],
];
export function Sources({ close }) {
  return (
    <Dialog title="Where to check" close={close}>
      <p className="helper">
        A seller's claim is a starting point. These official guides explain what to check yourself.
        They do not verify a listing.
      </p>
      <div className="readings">
        {APPLE.map(([name, id, reason]) => (
          <a
            key={id}
            href={"https://support.apple.com/en-us/" + id}
            target="_blank"
            rel="noreferrer"
          >
            <div>
              <b>{name}</b>
              <p>{reason}</p>
            </div>
            <Icon name="go" />
          </a>
        ))}
      </div>
      <div className="source-foot">Source · Apple Support</div>
    </Dialog>
  );
}
