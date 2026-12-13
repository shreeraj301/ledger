import { useState, useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useLedger } from "@/lib/ledger/store";
import { useProjectData } from "@/lib/ledger/use-project";
import { patchReview, updateDecision, day } from "@/lib/ledger/spec";
import type { ApprovalRequest, Decision } from "@/lib/ledger/types";
import { formatDay, formatWhen, inr } from "@/lib/ledger/format";
import { Modal } from "./shell";
import { Picker } from "./picker";
import { Photo, StatusMark, CopyLink } from "./primitives";
import { DateField, indiaToday } from "./date-field";
import { Segments, Select4 } from "./parts";
import { Sheet } from "./sheet";
import { Receipt } from "./records";
import { Palette } from "./spaces";
import { Walk } from "./time";

export function Thread({ r, studio = false }: { r: ApprovalRequest; studio?: boolean }) {
  const { project, decisions } = useProjectData(r.projectId),
    [note, set] = useState("");
  const comments = decisions
    .filter((d) => d.requestId === r.id && d.status === "noted")
    .map((d) => ({ actor: d.actor, body: d.body, at: d.createdAt }));
  const rows = [...comments, ...(r.responses || [])].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <div className="stack5">
      {r.comment && !comments.length && <p>{r.comment}</p>}
      {rows.map((x, i) => (
        <div className="note5" key={i}>
          <small>
            {x.actor} · {formatWhen(x.at)}
          </small>
          {x.body}
        </div>
      ))}
      {studio && r.status === "pending" && (
        <form
          className="actions"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) {
              patchReview(r.id, {
                responses: [
                  ...(r.responses || []),
                  {
                    actor: project?.architect || project!.firm,
                    at: new Date().toISOString(),
                    body: note.trim(),
                  },
                ],
              });
              set("");
            }
          }}
        >
          <input
            className="control"
            aria-label="Reply to homeowner"
            placeholder="Reply to homeowner"
            value={note}
            onChange={(e) => set(e.target.value)}
          />
          <button className="btn" disabled={!note.trim()}>
            Reply
          </button>
        </form>
      )}
    </div>
  );
}
export function Inbox() {
  const hash = useRouterState({ select: (s) => s.location.hash }),
    { id } = useProjectData(),
    all = useLedger((s) => s.requests),
    projects = useLedger((s) => s.projects);
  const [scope, choose] = useState(hash === "studio" ? "Studio" : "Project"),
    [status, set] = useState(hash && hash !== "studio" ? "All" : "Pending"),
    [q, search] = useState(""),
    [selected, pick] = useState(hash);
  useEffect(() => {
    pick(hash);
    choose(hash === "studio" ? "Studio" : "Project");
    set(hash && hash !== "studio" ? "All" : "Pending");
    search("");
  }, [id, hash]);
  const list = all
    .filter(
      (x) =>
        (scope === "Studio" || x.projectId === id) &&
        (status === "All" ||
          x.status === (status === "Changes" ? "change_requested" : status.toLowerCase())) &&
        [x.title, x.prompt, projects.find((p) => p.id === x.projectId)?.shortName]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        (a.deadline || "z").localeCompare(b.deadline || "z") ||
        b.createdAt.localeCompare(a.createdAt),
    );
  const r = list.find((a) => a.id === selected) || list[0];
  return (
    <div className="stack5">
      <div className="between">
        <div className="actions">
          <Segments label="Scope" items={["Project", "Studio"]} value={scope} set={choose} />
          <Select4
            label="Status"
            items={["All", "Pending", "Changes", "Approved"]}
            value={status}
            set={set}
          />
        </div>
        <input
          className="control find5"
          placeholder="Search reviews"
          aria-label="Search reviews"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {r ? (
        <div className="split5">
          <nav className="rail5" aria-label="Review queue">
            {list.map((x) => (
              <button key={x.id} aria-pressed={x === r} onClick={() => pick(x.id)}>
                <span>
                  <small>
                    {projects.find((p) => p.id === x.projectId)?.shortName} ·{" "}
                    {formatDay(x.createdAt)}
                  </small>
                  {x.title}
                  <small>
                    {x.followUp && x.status === "pending" && x.followUp <= indiaToday()
                      ? "Follow up · " + x.followUp
                      : x.deadline && x.status === "pending"
                        ? (x.deadline < indiaToday() ? "Overdue · " : "Due · ") + x.deadline
                        : x.status === "change_requested"
                          ? "Changes requested"
                          : x.status === "approved"
                            ? "Approved"
                            : "Awaiting response"}
                  </small>
                </span>
              </button>
            ))}
          </nav>
          <Review key={r.id} r={r} />
        </div>
      ) : (
        <p className="empty">
          No reviews in this view.{" "}
          <button
            className="more"
            onClick={() => {
              search("");
              set("All");
            }}
          >
            See all
          </button>
        </p>
      )}
    </div>
  );
}
function Review({ r }: { r: ApprovalRequest }) {
  const { project, drawings, invoices } = useProjectData(r.projectId),
    d = drawings.find((x) => x.id === r.drawingId),
    v = d?.versions.find((x) => x.id === r.versionId),
    pending = r.status === "pending",
    marks = v?.marks?.filter((m) => !m.resolved) || [];
  const activate = () => useLedger.getState().setActiveProject(r.projectId);
  return (
    <article className="stack5 panel5">
      <div className="between">
        <small>
          {project?.name} · {formatDay(r.createdAt)}
        </small>
        <StatusMark status={r.status} />
      </div>
      <h2>{r.title}</h2>
      {r.original && <p>Original scope · {r.original}</p>}
      <p>{r.prompt}</p>
      {d && v ? (
        <>
          <Link to="/drawings" hash={d.id} onClick={activate}>
            <Sheet drawing={d} version={v} />
          </Link>
          <Walk d={d} v={v} />
          {!!marks.length && <small>{marks.length} open annotations</small>}
        </>
      ) : (
        r.image && !r.options && <Photo className="wide5" src={r.image} alt={r.title} />
      )}
      {r.options && (
        <div className="pair5">
          {r.options.map((o) => (
            <div key={o.id}>
              {o.board ? (
                <Palette board={o.board} />
              ) : (
                <Photo className="wide5" src={o.image} alt={o.label} />
              )}
              <h3>
                {o.label}
                {r.selectedOptionId === o.id && " ✓"}
              </h3>
              <p>{o.note}</p>
            </div>
          ))}
        </div>
      )}
      {r.kind === "change" && (
        <p>
          {inr(r.feeImpact || 0)} · {r.timeImpact || "No time impact recorded"}
        </p>
      )}
      {r.changeNote && <p className="note5">{r.changeNote}</p>}
      {pending && (
        <div className="pair5">
          <div className="stack5">
            Review by
            <DateField
              label="Review by"
              value={r.deadline || ""}
              select={(deadline) => patchReview(r.id, { deadline })}
              min={day(r.createdAt)}
            />
          </div>
          <div className="stack5">
            Studio follow-up
            <DateField
              label="Follow up"
              value={r.followUp || ""}
              select={(followUp) => patchReview(r.id, { followUp })}
              min={day(r.createdAt)}
            />
          </div>
        </div>
      )}
      <div className="actions">
        <Link className="btn primary" to="/approve/$requestId" params={{ requestId: r.id }}>
          Homeowner review ↗
        </Link>
        <CopyLink requestId={r.id} />
        {d && (
          <Link className="more" to="/drawings" hash={d.id} onClick={activate}>
            Drawing desk ↗
          </Link>
        )}
      </div>
      <Thread studio r={r} />
      {!pending && r.status === "approved" && <Receipt r={r} studio />}
      {invoices
        .filter((i) => i.approvalIds.includes(r.id))
        .map((i) => (
          <Link className="rowlink" to="/billing" hash={i.id} key={i.id} onClick={activate}>
            {i.number} · {inr(i.amount)}
            <StatusMark status={i.status} />
          </Link>
        ))}
    </article>
  );
}
export function Inspect({ d }: { d: Decision }) {
  const { drawings, requests, decisions, invoices } = useProjectData(d.projectId),
    [open, show] = useState(false),
    [note, set] = useState("");
  const r = requests.find((x) => x.id === d.requestId),
    sheet = drawings.find((x) => x.id === (d.drawingId || r?.drawingId)),
    v = sheet?.versions.find((x) => x.id === (d.versionId || r?.versionId));
  return (
    <>
      <button className="more" onClick={() => show(true)}>
        Trace decision ↗
      </button>
      {open && (
        <Modal title={d.title} close={() => show(false)}>
          <div className="stack5">
            <small>
              {formatWhen(d.createdAt)} · {d.actor}
            </small>
            <p>{d.body}</p>
            {sheet && v && (
              <>
                <Sheet drawing={sheet} version={v} />
                <Link to="/drawings" hash={sheet.id} className="more">
                  {sheet.sheet} · {v.label} ↗
                </Link>
              </>
            )}
            {r && (
              <Link className="more" to="/reviews" hash={r.id}>
                Review · {r.title} ↗
              </Link>
            )}
            {invoices
              .filter((i) => i.approvalIds.includes(d.requestId || ""))
              .map((i) => (
                <Link key={i.id} className="more" to="/billing" hash={i.id}>
                  {i.number} · {inr(i.amount)} ↗
                </Link>
              ))}
            <Picker
              label="Related decision"
              placeholder="Link another decision"
              choices={[
                { id: "", label: "No link" },
                ...decisions
                  .filter((x) => x.id !== d.id)
                  .map((x) => ({ id: x.id, label: x.title })),
              ]}
              value={d.related || ""}
              choose={(related) => updateDecision(d.id, { related })}
              search
            />
            {decisions
              .filter((x) => x.id === d.related || x.related === d.id)
              .map((x) => (
                <p className="note5" key={x.id}>
                  {x.title} · {x.body}
                </p>
              ))}
            {d.amendments?.map((a) => (
              <p key={a.at}>
                {formatWhen(a.at)} · {a.body}
              </p>
            ))}
            <textarea
              className="control"
              placeholder="Add a studio note"
              aria-label="Studio note"
              value={note}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="btn"
              disabled={!note.trim()}
              onClick={() => {
                updateDecision(d.id, {
                  amendments: [
                    ...(d.amendments || []),
                    { body: note.trim(), at: new Date().toISOString() },
                  ],
                });
                set("");
              }}
            >
              Append note
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
