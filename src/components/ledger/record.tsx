import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { useProjectData } from "@/lib/ledger/use-project";
import { patchReview, updateDecision, day } from "@/lib/ledger/spec";
import type { ApprovalRequest, Decision } from "@/lib/ledger/types";
import { extraTime, firstName, formatWhen, inr } from "@/lib/ledger/format";
import { Modal } from "./shell";
import { Picker } from "./picker";
import { Photo, StatusMark, CopyLink } from "./primitives";
import { DateField } from "./date-field";
import { Sheet } from "./sheet";
import { Receipt } from "./records";
import { Palette } from "./palette";
import { Walk } from "./walk";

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
function Review({ r }: { r: ApprovalRequest }) {
  const { project, drawings, invoices } = useProjectData(r.projectId),
    sheets = drawings.filter((x) => r.affected?.includes(x.sheet)),
    d = drawings.find((x) => x.id === r.drawingId),
    v = d?.versions.find((x) => x.id === r.versionId),
    pending = r.status === "pending",
    marks = v?.marks?.filter((m) => !m.resolved) || [];
  return (
    <>
      <p>{r.prompt}</p>
      {(r.original || !!sheets.length || r.kind === "change") && (
        <dl className="facts">
          {r.original && (
            <div>
              <dt>In the scope today</dt>
              <dd>{r.original}</dd>
            </div>
          )}
          {!!sheets.length && (
            <div>
              <dt>Sheets redrawn</dt>
              <dd>
                {sheets.map((s) => (
                  <Link key={s.id} className="textlink" to="/drawings" hash={s.id}>
                    {s.sheet}
                  </Link>
                ))}
              </dd>
            </div>
          )}
          {r.kind === "change" && (
            <div>
              <dt>Extra fee</dt>
              <dd>{inr(r.feeImpact || 0)}</dd>
            </div>
          )}
          {r.kind === "change" && (
            <div>
              <dt>Extra time</dt>
              <dd>{r.timeImpact ? extraTime(r.timeImpact) : "None"}</dd>
            </div>
          )}
        </dl>
      )}
      {d && v ? (
        <>
          <Link to="/drawings" hash={d.id}>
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
      {r.changeNote && <p className="note5">{r.changeNote}</p>}
      {pending && (
        <div className="pair5">
          <div className="stack5">
            <DateField
              label="Review by"
              value={r.deadline || ""}
              select={(deadline) => patchReview(r.id, { deadline })}
              min={day(r.createdAt)}
            />
          </div>
          <div className="stack5">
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
        <Link
          className={pending ? "btn primary" : "btn"}
          to="/approve/$requestId"
          params={{ requestId: r.id }}
        >
          Open as {firstName(project?.clientName ?? "the client")}
        </Link>
        {pending && <CopyLink requestId={r.id} />}
        {d && (
          <Link className="more" to="/drawings" hash={d.id}>
            Open the sheet
          </Link>
        )}
      </div>
      <Thread studio r={r} />
      {!pending && r.status === "approved" && <Receipt r={r} studio />}
      {invoices
        .filter((i) => i.approvalIds.includes(r.id))
        .map((i) => (
          <Link className="rowlink" to="/billing" hash={i.id} key={i.id}>
            {i.number} · {inr(i.amount)}
            <StatusMark status={i.status} />
          </Link>
        ))}
    </>
  );
}
export function Inspect({ d }: { d: Decision }) {
  const { drawings, requests, decisions } = useProjectData(d.projectId),
    [open, show] = useState(false),
    [note, set] = useState("");
  const r = requests.find((x) => x.id === d.requestId),
    sheet = drawings.find((x) => x.id === (d.drawingId || r?.drawingId)),
    v = sheet?.versions.find((x) => x.id === (d.versionId || r?.versionId));
  return (
    <>
      <button className="more" onClick={() => show(true)}>
        Open the record
      </button>
      {open &&
        createPortal(
          <Modal title={d.title} close={() => show(false)}>
            <div className="stack5">
              <div className="between">
                <small>
                  {d.actor}, {formatWhen(d.createdAt)}
                </small>
                <StatusMark status={d.status} />
              </div>
              {r ? (
                <Review r={r} />
              ) : (
                <>
                  <p>{d.body}</p>
                  {sheet && v && (
                    <Link to="/drawings" hash={sheet.id}>
                      <Sheet drawing={sheet} version={v} />
                    </Link>
                  )}
                </>
              )}
              <Picker
                label="Related decision"
                placeholder="Link another decision"
                choices={[
                  ...(d.related ? [{ id: "", label: "No link" }] : []),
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
                Add note
              </button>
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}
