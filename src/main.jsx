import React, { useCallback, useMemo, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Renderer } from "@openuidev/react-lang";
import { Mark, Icon } from "./art.jsx";
import { samples, CASES, JOBS } from "./decide.mjs";
import { compile, makeLibrary, readBrief, localBrief } from "./program.mjs";
import examples from "./examples.json";
import { components, Session } from "./views.jsx";
import { BriefPanel, SourcePanel, Sources, Editor } from "./panels.jsx";

const initial = {
  rows: samples("Desk or bag"),
  sample: "Desk or bag",
  budget: 500,
  header: examples[0].program,
  description: examples[0].brief,
  via: "Saved Qwen3",
  key: 0,
};
const none = { A: [], B: [] };

function Benchlist() {
  const [session, setSession] = useState(initial);
  const [updates, publish] = useState({});
  const [panel, setPanel] = useState(null);
  const [checked, setChecked] = useState(none);
  const [errors, setErrors] = useState([]);
  const [message, announce] = useState("");
  const [live, setLive] = useState(false);

  const { work, shape, focus } = readBrief(session.header);
  const program = useMemo(() => compile(session.header, session.rows, session.budget), [session]);
  const library = useMemo(() => makeLibrary(session.rows, components), [session.rows]);
  const close = () => setPanel(null);
  const current = {
    $work: updates.$work ?? work,
    $shape: updates.$shape ?? shape,
    $budget: updates.$budget ?? session.budget,
    $ramA: updates.$ramA ?? session.rows[0].ram ?? 0,
    $ramB: updates.$ramB ?? session.rows[1].ram ?? 0,
    $pin: updates.$pin || "",
  };
  const rows = session.rows.map((r) => ({ ...r, ram: current["$ram" + r.id] || null }));
  const manual = current.$work !== work || current.$shape !== shape;
  const changed = rows.some((r, i) => r.ram !== session.rows[i].ram);
  const edited = manual || session.via === "Manual settings";
  const friendlyShape = current.$shape === "Laptop" ? "a laptop" : "a desktop or laptop";
  const summary = edited
    ? "I need " + friendlyShape + " to " + JOBS[current.$work].task.toLowerCase() + "."
    : session.description;
  const title = session.sample && (changed ? "Edited examples" : session.sample);
  useEffect(() => {
    if (location.protocol !== "http:" || location.hostname !== "127.0.0.1") return;
    let stopped = false,
      retry;
    async function localModel(remaining) {
      try {
        const r = await fetch("/capabilities");
        if (!r.ok) return;
        const v = await r.json();
        if (stopped) return;
        setLive(Boolean(v.model));
        if (v.loading && remaining > 0) retry = setTimeout(() => localModel(remaining - 1), 1200);
      } catch {
        /* A normal static server has no model endpoint. */
      }
    }
    localModel(25);
    return () => {
      stopped = true;
      clearTimeout(retry);
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => announce(""), 2600);
    return () => clearTimeout(t);
  }, [message]);
  const errorReporter = useCallback((err) => setErrors(err.map((e) => e.code)), []);
  function edit(slot, focus) {
    setPanel({ kind: "edit", slot, focus });
  }
  function findSheet() {
    const t = document.querySelector("#next h2");
    t?.focus({ preventScroll: true });
    document.querySelector("#next")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function saveSheet(id, text) {
    const u = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = "Benchlist-" + id + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 15000);
    announce("Field sheet prepared for " + id + ".");
  }
  function start(fields) {
    const conserve = manual
      ? { header: localBrief(current.$work, current.$shape, focus), via: "Manual settings" }
      : {};
    setSession({
      ...session,
      rows,
      budget: current.$budget,
      ...conserve,
      ...fields,
      key: session.key + 1,
    });
    publish({});
    setChecked(none);
    setErrors([]);
    close();
  }
  const exampleButtons = Object.keys(CASES);
  const value = {
    edit,
    findSheet,
    announce,
    focus,
    saveSheet,
    work: current.$work,
    shape: current.$shape,
    budget: current.$budget,
    checked,
    setChecked,
    research: () => setPanel({ kind: "sources" }),
  };
  return (
    <Session.Provider value={value}>
      <div className="app">
        <header>
          <div className="wordmark">
            <Mark />
            <span>Benchlist</span>
          </div>
          <p className="caption">A field guide to used Macs</p>
          <div className="toolbar">
            <label className="picker">
              <Icon name="swap" n={16} />
              <span>{title ? "Sample · " + title : "Load example"}</span>
              <Icon name="down" n={15} />
              <select
                aria-label="Load example listings"
                value=""
                onChange={(e) => {
                  const name = e.target.value;
                  if (!name) return;
                  if (name === "Reset") start(initial);
                  else start({ sample: name, rows: samples(name) });
                }}
              >
                <option value="" disabled>
                  Example pairs
                </option>
                {exampleButtons.map((n) => (
                  <option key={n}>{n}</option>
                ))}
                <option value="Reset">Start over</option>
              </select>
            </label>
            <button className="top-btn" onClick={() => edit("A")}>
              <Icon name="pen" n={16} />
              Edit listings
            </button>
          </div>
        </header>
        <div className="intro">
          <div className="lead">
            <h1>Which Mac is worth a look?</h1>
            <button className="sentence" onClick={() => setPanel({ kind: "brief" })}>
              <span>{summary}</span>
              <Icon name="pen" n={15} />
            </button>
          </div>
          <button className="brief-open" onClick={() => setPanel({ kind: "brief" })}>
            <Icon name="swap" n={17} />
            Change brief
          </button>
        </div>
        <Renderer
          key={session.key}
          library={library}
          response={program}
          isStreaming={false}
          onStateUpdate={publish}
          onError={errorReporter}
        />
        <footer>
          <div className="footnote">
            <Icon name="lock" n={14} />
            {session.sample ? "Fictional listings" : "Your listing details"} · Local session · No
            data saved automatically
          </div>
          <button onClick={() => setPanel({ kind: "program" })}>
            <Icon name="code" n={15} />
            View OpenUI
          </button>
          <span>Webnomous</span>
        </footer>
        {message && (
          <div className="toast" role="status">
            <Icon name="check" />
            {message}
          </div>
        )}
        {errors.length > 0 && (
          <p role="alert">
            An OpenUI expression failed. Check the program and try a saved example.
          </p>
        )}
      </div>
      {panel?.kind === "edit" && (
        <Editor
          rows={rows}
          focus={panel.focus}
          slot={panel.slot}
          apply={(rows) => {
            start({ rows, sample: null });
            announce("Comparison updated.");
          }}
          close={close}
        />
      )}
      {panel?.kind === "brief" && (
        <BriefPanel
          session={{ ...session, description: summary }}
          live={live}
          apply={(newBrief) => start({ ...newBrief, sample: changed ? null : session.sample })}
          close={close}
        />
      )}
      {panel?.kind === "program" && (
        <SourcePanel
          close={close}
          header={session.header}
          origin={session.via}
          current={current}
          program={program}
          errors={errors}
        />
      )}
      {panel?.kind === "sources" && <Sources close={close} />}
    </Session.Provider>
  );
}
createRoot(document.getElementById("root")).render(<Benchlist />);
