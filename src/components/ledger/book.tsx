import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download, ArrowLeft, ArrowRight } from "lucide-react";
import { useProjectData } from "@/lib/ledger/use-project";
import type { ApprovalRequest, DrawingVersion } from "@/lib/ledger/types";
import { selectedBoard, updateProject } from "@/lib/ledger/spec";
import { formatDay, inr } from "@/lib/ledger/format";
import { Photo } from "./primitives";
import { Sheet } from "./sheet";
import { StudioShell, Modal } from "./shell";
import { Select4 } from "./parts";
import { summary } from "./report";
import { savePages, type Page } from "./pages";
import { Palette } from "./palette";
export function verified(v: DrawingVersion, requests: ApprovalRequest[]) {
  return (
    v.status === "latest_approved" &&
    requests.some(
      (r) => r.versionId === v.id && r.status === "approved" && r.decidedAt && r.decidedBy,
    )
  );
}
export function Handover() {
  return (
    <StudioShell title="Handover">
      <Book />
    </StudioShell>
  );
}
function count(n: number, unit: string) {
  return n + " " + unit + (n === 1 ? "" : "s");
}
export function Book({ owner }: { owner?: string }) {
  const data = useProjectData(owner),
    { project: p, drawings, requests, invoices } = data,
    [page, set] = useState(0),
    [busy, work] = useState(""),
    [err, warn] = useState(""),
    [add, show] = useState(false),
    [type, pick] = useState("Warranty");
  if (!p) return null;
  const signed = requests
      .filter((r) => r.status === "approved" && r.decidedAt && r.decidedBy)
      .sort((a, b) => Date.parse(b.decidedAt!) - Date.parse(a.decidedAt!)),
    sheets = drawings.flatMap((d) =>
      d.versions.filter((v) => verified(v, requests)).map((v) => ({ d, v })),
    ),
    missing = drawings.filter((d) =>
      d.versions.some((v) => v.status === "latest_approved" && !verified(v, requests)),
    ),
    pending = requests.filter((r) => r.status === "pending");
  const boards = signed
    .flatMap((r) => (selectedBoard(r) ? [selectedBoard(r)!] : []))
    .filter((b, i, items) => items.findIndex((x) => x.room === b.room) === i);
  const docs = p.documents || [],
    bills = invoices.filter((i) => ["paid", "due"].includes(i.status));
  const pages: Page[] = [
    {
      title: p.name,
      photo: p.cover,
      lines: [
        p.location + " · " + p.typology,
        p.household || p.clientName,
        p.firm,
        "Home record · " +
          count(sheets.length, "linked sheet") +
          " · " +
          count(signed.length, "approval"),
      ],
    },
    {
      title: "Drawing register",
      lines: sheets.length
        ? sheets.map(({ d, v }) => d.sheet + " · " + d.title + " · " + v.label)
        : ["No approved sheets with a named, dated record yet."],
    },
    ...sheets.map(({ d, v }) => {
      const r = signed.find((x) => x.versionId === v.id)!;
      return {
        title: d.sheet + " · " + d.title,
        sheet: { d, v },
        lines: [
          v.label + " · Approved by " + r.decidedBy + " · " + formatDay(r.decidedAt!),
          v.note,
          ...(r.corrections?.map((c) => c.actor + " · " + c.body) || []),
        ],
      };
    }),
    {
      title: "Decisions",
      lines: signed.length
        ? signed.map((r) =>
            [
              r.title,
              r.options?.find((o) => o.id === r.selectedOptionId)?.label,
              r.decidedBy,
              formatDay(r.decidedAt!),
              r.feeImpact ? inr(r.feeImpact) : "",
              r.timeImpact,
              ...(r.corrections?.map((c) => c.body) || []),
            ]
              .filter(Boolean)
              .join(" · "),
          )
        : ["No named, dated decisions yet."],
    },
    ...boards.map((b) => ({
      title: b.room + " · " + b.label,
      board: b,
      lines: b.items.map((x) => x.name + " · " + x.spec + " · " + x.care),
    })),
    {
      title: "Fees",
      lines: [
        ...summary(data),
        ...bills.map(
          (i) =>
            i.number +
            " · " +
            i.title +
            " · " +
            inr(i.amount) +
            " · " +
            i.status +
            (i.payment ? " · " + i.payment.date : ""),
        ),
      ],
    },
    {
      title: "Contacts & care",
      lines: [
        p.architect || p.firm,
        ...docs.map((x) => x.type + " · " + x.label + " · " + x.detail),
      ],
    },
  ];
  const index = Math.min(page, pages.length - 1),
    x = pages[index];
  async function download(zip: boolean) {
    work(zip ? "ZIP" : "PDF");
    warn("");
    try {
      await savePages(p!, pages, zip);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Export failed. Try again.");
    } finally {
      work("");
    }
  }
  return (
    <div className="stack5">
      <div className="between">
        <div className="actions">
          <button className="btn primary" disabled={!!busy} onClick={() => download(false)}>
            <Download />
            {busy ? "Preparing " + busy : "Save book PDF"}
          </button>
          {!owner && (
            <button className="btn" disabled={!!busy} onClick={() => download(true)}>
              Book + drawings ZIP
            </button>
          )}
        </div>
        {!owner && (
          <button className="more" onClick={() => show(true)}>
            Add handover entry +
          </button>
        )}
      </div>
      {err && <p role="alert">{err}</p>}
      {!owner && (
        <details className="line5">
          <summary>
            {count(sheets.length, "linked sheet")} ·{" "}
            {count(missing.length, "missing approval record")} ·{" "}
            {count(pending.length, "open review")}
          </summary>
          {missing.map((d) => (
            <Link key={d.id} className="rowlink" to="/drawings" hash={d.id}>
              {d.sheet} · {d.title} · Excluded from book ↗
            </Link>
          ))}
          {pending.map((r) => (
            <Link key={r.id} className="rowlink" to="/decisions" hash={r.id}>
              {r.title} ↗
            </Link>
          ))}
          {["Warranty", "Contact", "Care"]
            .filter((t) => !docs.some((x) => x.type === t))
            .map((t) => (
              <p key={t}>{t} · No entry recorded</p>
            ))}
        </details>
      )}
      <div className={owner ? "stack5" : "split5"}>
        <nav className={"rail5 " + (owner ? "scroll5" : "")} aria-label="Chapters">
          {pages.map((a, i) => (
            <button key={i} aria-pressed={i === index} onClick={() => set(i)}>
              <small>{String(i + 1).padStart(2, "0")}</small>
              {i ? a.title : "Cover"}
            </button>
          ))}
        </nav>
        <section className="desk5">
          <div className="between">
            <button
              className="icon"
              aria-label="Previous page"
              disabled={!index}
              onClick={() => set(index - 1)}
            >
              <ArrowLeft />
            </button>
            <span>
              {index + 1} / {pages.length}
            </span>
            <button
              className="icon"
              aria-label="Next page"
              disabled={index === pages.length - 1}
              onClick={() => set(index + 1)}
            >
              <ArrowRight />
            </button>
          </div>
          <article key={index} className="paper5">
            <small>
              {p.firm} / {String(index + 1).padStart(2, "0")}
            </small>
            <h2>{x.title}</h2>
            {x.photo && <Photo src={x.photo} className="wide5" alt={p.name} />}
            {x.sheet && <Sheet drawing={x.sheet.d} version={x.sheet.v} />}
            {x.board && <Palette board={x.board} />}
            {x.lines.map((t, j) => (
              <p key={j}>{t}</p>
            ))}
          </article>
        </section>
      </div>
      <div hidden>
        {pages.map(
          (a, i) =>
            a.sheet && (
              <div key={i} id={"book-sheet-" + i}>
                <Sheet drawing={a.sheet.d} version={a.sheet.v} />
              </div>
            ),
        )}
      </div>
      {add && (
        <Modal title="Add to homeowner book" close={() => show(false)}>
          <form
            className="stack5"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget),
                label = String(fd.get("title")).trim(),
                detail = String(fd.get("detail")).trim();
              if (label && detail) {
                updateProject(p.id, { documents: [...docs, { type, label, detail }] });
                show(false);
                set(pages.length - 1);
              }
            }}
          >
            <Select4
              label="Record type"
              items={["Warranty", "Contact", "Care", "Manual"]}
              value={type}
              set={pick}
            />
            <input className="control" required name="title" aria-label="Name" placeholder="Name" />
            <textarea
              className="control"
              required
              name="detail"
              placeholder="Details and reference"
              aria-label="Details and reference"
            />
            <button className="btn primary">Add to book</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
