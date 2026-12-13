import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { useProjectData } from "@/lib/ledger/use-project";
import { useLedger } from "@/lib/ledger/store";
import { formatWhen, formatDay, inr } from "@/lib/ledger/format";
import type { Drawing, DrawingVersion } from "@/lib/ledger/types";
import { day } from "@/lib/ledger/spec";
import { StudioShell, Modal } from "./shell";
import { Sheet } from "./sheet";
import { Photo } from "./primitives";
import { Segments } from "./parts";
import { DateField, indiaToday } from "./date-field";
import { Exports } from "./records";
import { Viewer } from "./drawings";
import { local } from "./practice";

export function Walk({
  d,
  v,
  client = false,
}: {
  d: Drawing;
  v: DrawingVersion;
  client?: boolean;
}) {
  const [open, show] = useState(false),
    [step, set] = useState(0),
    [mode, switchTo] = useState("Pair"),
    { requests } = useProjectData(d.projectId);
  const prev = d.versions
    .filter(
      (x) =>
        x.uploadedAt < v.uploadedAt &&
        (!client ||
          x.id === "ver-m-plan-a" ||
          x.id === "ver-m-kit-a" ||
          requests.some((r) => r.versionId === x.id)),
    )
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0];
  if (!prev) return null;
  const plan = v.id === "ver-m-plan-b",
    kit = v.id === "ver-m-kit-b";
  const steps = plan
    ? [
        "The stair moves from the west wall to the east side.",
        "The opening from the living room shifts towards the mango tree.",
        "Dining now sits separately along the north edge.",
      ]
    : kit
      ? ["Compare the length of the island.", "Look at the stone splashback and brass tap."]
      : [v.note || "Compare the two issues."];
  return (
    <>
      <button className="more" onClick={() => show(true)}>
        Walk through revisions ↗
      </button>
      {open && (
        <Modal wide title={d.sheet + " · " + d.title} close={() => show(false)}>
          <div className="stack5">
            <Segments
              label="Comparison"
              items={["Pair", "Before", "After"]}
              value={mode}
              set={switchTo}
            />
            <div className={mode === "Pair" ? "pair5" : "stack5"}>
              {[prev, v].map((x, i) => {
                const [left, top, width, height] =
                  [
                    [i ? 64 : 15, 48, 10, 24],
                    [i ? 33 : 38, 39, 13, 34],
                    [37, 16, 21, 21],
                  ][step] || [];
                return mode === (i ? "Before" : "After") ? null : (
                  <section key={x.id}>
                    <div className="frame5">
                      {kit ? (
                        <Photo src={x.image} alt={x.label} className="wide5" />
                      ) : (
                        <Sheet drawing={d} version={x} />
                      )}
                      {plan && (
                        <i
                          style={{
                            left: left + "%",
                            top: top + "%",
                            width: width + "%",
                            height: height + "%",
                          }}
                        />
                      )}
                    </div>
                    <h3>
                      {x.label} · {formatDay(x.uploadedAt)}
                    </h3>
                    <p>{x.note}</p>
                  </section>
                );
              })}
            </div>
            <p aria-live="polite" className="note5">
              {step + 1} / {steps.length} · {steps[step]}
            </p>
            {steps.length > 1 && (
              <div className="between">
                <button className="btn" disabled={!step} onClick={() => set(step - 1)}>
                  Back
                </button>
                <button
                  className="btn primary"
                  onClick={() => (step === steps.length - 1 ? show(false) : set(step + 1))}
                >
                  {step === steps.length - 1 ? "Done" : "Next change"}
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
export function Rewind() {
  const { requests, drawings, decisions, invoices } = useProjectData(),
    [date, set] = useState(indiaToday),
    [start, from] = useState("");
  const events = [
    ...requests.map((r) => ({ at: r.createdAt, title: "Issued · " + r.title, request: r.id })),
    ...requests
      .filter((r) => r.decidedAt)
      .map((r) => ({
        at: r.decidedAt!,
        title: (r.status === "approved" ? "Approved" : "Changes requested") + " · " + r.title,
        request: r.id,
      })),
    ...drawings.flatMap((d) =>
      d.versions.map((v) => ({
        at: v.uploadedAt,
        title: d.sheet + " · " + v.label + " · " + v.note,
        request: "",
      })),
    ),
    ...decisions
      .filter((d) => d.status !== "pending" && (!d.requestId || d.status === "noted"))
      .map((d) => ({ at: d.createdAt, title: d.actor + " · " + d.body, request: d.requestId })),
    ...invoices.flatMap((i) =>
      i.payment
        ? [
            {
              at: i.payment.date,
              title: i.number + " · Paid " + inr(i.amount),
              request: "",
            },
          ]
        : [],
    ),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const dates = Array.from(new Set([...events.map((e) => day(e.at)), indiaToday()]))
      .filter((s) => s <= indiaToday())
      .sort(),
    idx = dates.filter((s) => s <= date).length - 1;
  const snapshot = (s: string) => {
    const approved = requests
      .filter((r) => r.status === "approved" && r.decidedAt && day(r.decidedAt) <= s)
      .sort((a, b) => Date.parse(b.decidedAt!) - Date.parse(a.decidedAt!));
    return {
      approved,
      pending: requests.filter(
        (r) => day(r.createdAt) <= s && (!r.decidedAt || day(r.decidedAt) > s),
      ).length,
      extra: approved.reduce((sum, r) => sum + (r.feeImpact || 0), 0),
    };
  };
  const end = snapshot(date),
    past = snapshot(start),
    list = events.filter((e) => day(e.at) <= date && day(e.at) > start);
  return (
    <StudioShell title="Project rewind">
      <div className="stack5">
        <section className="panel5 stack5">
          <div className="between">
            <div>
              End of day · India
              <DateField
                label="End of day"
                value={date}
                days={dates}
                select={(v) => {
                  set(v || indiaToday());
                  if (v < start) from("");
                }}
                max={indiaToday()}
              />
            </div>
            <div>
              Compare from
              <DateField label="Compare from" value={start} days={dates} select={from} max={date} />
            </div>
          </div>
          <div className="actions">
            <button
              className="icon"
              disabled={idx <= 0}
              aria-label="Previous day with activity"
              onClick={() => {
                set(dates[idx - 1]);
                if (start > dates[idx - 1]) from("");
              }}
            >
              <ArrowLeft />
            </button>
            <input
              className="scrub5"
              type="range"
              min="0"
              max={dates.length - 1}
              value={Math.max(0, idx)}
              aria-label="Activity date"
              aria-valuetext={date}
              onChange={(e) => {
                const d = dates[Number(e.target.value)];
                set(d);
                if (start > d) from("");
              }}
            />
            <button
              className="icon"
              aria-label="Next day with activity"
              disabled={idx === dates.length - 1}
              onClick={() => set(dates[idx + 1])}
            >
              <ArrowRight />
            </button>
          </div>
          <div className="feeSplit">
            <span>
              Approvals · {start && past.approved.length + " → "}
              {end.approved.length}
            </span>
            <span>
              Waiting · {start && past.pending + " → "}
              {end.pending}
            </span>
            <span>
              Agreed extras · {start && inr(past.extra) + " → "}
              {inr(end.extra)}
            </span>
          </div>
        </section>
        <div className="pair5">
          <section>
            <h2>Recorded approvals</h2>
            {drawings.map((d) => {
              const r = end.approved.find((x) => x.drawingId === d.id),
                v = d.versions.find((x) => x.id === r?.versionId);
              return (
                r &&
                v && (
                  <Link
                    key={d.id}
                    className="rowlink"
                    to="/approve/$requestId"
                    params={{ requestId: r.id }}
                  >
                    {d.sheet} · {d.title} · {v.label} ↗
                  </Link>
                )
              );
            })}
            {end.approved
              .filter((r) => !r.drawingId)
              .map((r) => (
                <Link
                  key={r.id}
                  className="rowlink"
                  to="/approve/$requestId"
                  params={{ requestId: r.id }}
                >
                  {r.title} ↗
                </Link>
              ))}
            {!end.approved.length && <p>No dated approvals yet.</p>}
          </section>
          <section>
            <h2>{start ? "Changes between dates" : "Activity"}</h2>
            <small>Only dated records are included.</small>
            {list.map((e, i) => (
              <div key={i} className="line5">
                <small>
                  {e.at.length === 10 ? formatDay(e.at + "T00:00:00+05:30") : formatWhen(e.at)}
                </small>
                {e.request ? (
                  <Link to="/reviews" hash={e.request}>
                    {e.title} ↗
                  </Link>
                ) : (
                  e.title
                )}
              </div>
            ))}
            {!list.length && <p>No activity during this period.</p>}
          </section>
        </div>
      </div>
    </StudioShell>
  );
}
export function Meeting() {
  const { id, project: p, drawings, requests, phases } = useProjectData(),
    [ids, save] = local(
      "show" + id,
      drawings.map((d) => d.id),
    ),
    [note, set] = local("minutes" + id, ""),
    [index, go] = useState(0),
    [live, present] = useState(false),
    [view, open] = useState(false),
    [mode, change] = useState("Sheet");
  const queue = ids.flatMap((k) => drawings.filter((d) => d.id === k)),
    n = Math.min(index, Math.max(0, queue.length - 1)),
    d = queue[n],
    v = d?.versions[0];
  useEffect(() => {
    if (!live) return;
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") present(false);
      if (e.key === "ArrowRight") go(Math.min(n + 1, queue.length - 1));
      if (e.key === "ArrowLeft") go(Math.max(n - 1, 0));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [live, n, queue.length]);
  if (!p) return null;
  const stage = d && (
    <div className="stack5">
      <div className="between">
        <h3>
          {d.sheet} · {d.title} · {v.label} · {v.status.replaceAll("_", " ")}
        </h3>
        <Segments items={["Sheet", "View"]} value={mode} set={change} label="Meeting view" />
      </div>
      <button className="frame5" disabled={live} onClick={() => open(true)}>
        {mode === "Sheet" ? (
          <Sheet drawing={d} version={v} />
        ) : (
          <Photo className="wide5" src={v.image} alt={d.title} />
        )}
      </button>
      <div className="between">
        <button className="btn" disabled={!n} onClick={() => go(n - 1)}>
          Previous
        </button>
        <span>
          {n + 1} / {queue.length}
        </span>
        <button className="btn" disabled={n === queue.length - 1} onClick={() => go(n + 1)}>
          Next
        </button>
      </div>
    </div>
  );
  if (live)
    return (
      <main className="live5">
        <div className="between">
          <h2>{p.name}</h2>
          <button autoFocus className="btn" onClick={() => present(false)}>
            End presentation
          </button>
        </div>
        {stage}
      </main>
    );
  return (
    <StudioShell
      title="Meeting"
      action={
        <button className="btn primary" disabled={!d} onClick={() => present(true)}>
          <Play />
          Present
        </button>
      }
    >
      <div className="work5">
        <div className="stack5">
          {stage}
          {!d && <p>Choose sheets for this meeting.</p>}
          {requests
            .filter((r) => r.status === "pending")
            .map((r) => (
              <Link className="rowlink" to="/reviews" hash={r.id} key={r.id}>
                Review · {r.title} ↗
              </Link>
            ))}
          <label>
            Meeting minutes
            <textarea
              rows={5}
              className="control"
              value={note}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="actions">
            <button
              className="btn primary"
              disabled={!note.trim() || !phases.length}
              onClick={() => {
                const s = useLedger.getState();
                useLedger.setState({
                  decisions: [
                    {
                      id: crypto.randomUUID(),
                      actor: p.architect || p.firm,
                      actorRole: "architect",
                      projectId: id,
                      phaseId: d?.phaseId || phases[0].id,
                      drawingId: d?.id,
                      versionId: v?.id,
                      createdAt: new Date().toISOString(),
                      source: "meeting",
                      title: "Meeting · " + (d?.title || p.name),
                      status: "noted",
                      body: note,
                    },
                    ...s.decisions,
                  ],
                });
                set("");
                location.assign("/decisions");
              }}
            >
              Record minutes
            </button>
            <Exports />
          </div>
        </div>
        <aside className="panel5 stack5">
          <h3>Presentation order</h3>
          {[...queue, ...drawings.filter((x) => !ids.includes(x.id))].map((x, i) => (
            <div key={x.id} className="between">
              <label className="feeCheck">
                <input
                  type="checkbox"
                  checked={ids.includes(x.id)}
                  onChange={() =>
                    save(ids.includes(x.id) ? ids.filter((k) => k !== x.id) : [...ids, x.id])
                  }
                />
                {x.sheet}
              </label>
              <button className="more" disabled={i >= queue.length} onClick={() => go(i)}>
                {x.title}
              </button>
              {i < queue.length && (
                <button
                  className="icon"
                  aria-label={"Move " + x.sheet + " earlier"}
                  disabled={!i}
                  onClick={() => {
                    const keys = queue.map((x) => x.id);
                    keys.splice(i - 1, 0, ...keys.splice(i, 1));
                    save(keys);
                  }}
                >
                  ↑
                </button>
              )}
            </div>
          ))}
        </aside>
      </div>
      {view && d && (
        <Viewer
          d={d}
          version={v}
          initial={mode === "View" ? "Photo" : "Sheet"}
          close={() => open(false)}
        />
      )}
    </StudioShell>
  );
}
