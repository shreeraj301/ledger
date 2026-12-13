import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { formatDay, inr } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import { RequestComposer, SentNote } from "./composer";
import { CopyLink, OpenClient, Photo, PrimaryButton, StatusMark } from "./primitives";
import { StudioShell } from "./shell";

export function ChangesPage() {
  const { project, phases, requests, invoices,drawings } = useProjectData();
  const changes = requests.filter((r) => r.kind === "change");
  const [open, setOpen] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const hash=useRouterState({select:s=>s.location.hash});
  useEffect(()=>{if(hash==="new")setOpen(true)},[hash]);
  const openRef = useRef<HTMLButtonElement>(null);

  if (!project) return null;

  return <StudioShell
      title="Changes"
      action={open ? null : (
        <PrimaryButton
          buttonRef={openRef}
          onClick={() => {
            setOpen(true);
            setSentId(null);
          }}
        >
          Record a change
        </PrimaryButton>
      )}>
      {open ? (
        <RequestComposer
          projectId={project.id}
          kind="change"
          onCancel={() => {
            setOpen(false);
            requestAnimationFrame(() => openRef.current?.focus());
          }}
          onDone={(id) => {
            setOpen(false);
            setSentId(id);
          }}
        />
      ) : null}
      {sentId ? <SentNote requestId={sentId} /> : null}

{!changes.length&&<p className="empty">No changes outside the agreed scope.</p>}
{changes.map(r=>{
 const invoice=invoices.find(i=>i.approvalIds.includes(r.id));
 return <section id={r.id} className="change" key={r.id}>
 {r.image&&<Photo src={r.image} alt={r.title} sizes="32vw"/>}
 <div><div className="between"><small className="kicker">{phases.find(p=>p.id===r.phaseId)?.name} · {formatDay(r.createdAt)}</small><StatusMark status={r.status}/></div>
 <h2>{r.title}</h2>{r.original&&<div className="note5"><small>Original scope</small>{r.original}</div>}<p>{r.prompt}</p><div className="actions">{drawings.filter(d=>r.affected?.includes(d.sheet)).map(d=><Link key={d.id} className="more" to="/drawings" hash={d.id}>{d.sheet} ↗</Link>)}</div>
 <div className="impact"><small>{r.outOfScope?"Outside agreed scope":"Change fee"}</small><span className="amount">{inr(r.feeImpact??0)}</span><p>{r.timeImpact}</p>
 {invoice&&<Link to="/billing" hash={invoice.id} className="more">{invoice.number} · View invoice ↗</Link>}</div>
 {r.changeNote&&<p>Client feedback · {r.changeNote}</p>}
 {r.decidedBy&&<small>{r.decidedBy} · {r.decidedAt&&formatDay(r.decidedAt)}</small>}
 <div className="actions">{r.status==="pending"&&<CopyLink requestId={r.id}/>}<OpenClient requestId={r.id}/></div></div></section>
})}
</StudioShell>
}
