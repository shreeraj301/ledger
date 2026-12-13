import {useState} from "react"
import {Select4} from "./parts"
import {Fees,InvoiceView} from "./records";
import { Link } from "@tanstack/react-router";
import { formatDay, inr } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import { StatusMark } from "./primitives";
import { StudioShell } from "./shell";

export function BillingPage() {
  const { project, phases, requests, invoices: projectInvoices } = useProjectData();
  const invoices = projectInvoices.slice().sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));

  const [filter,set]=useState("All"); if (!project) return null;

  const total = (status: string) => invoices.filter((inv) => inv.status === status).reduce((sum, inv) => sum + inv.amount, 0);
  const totals = [
    { label: "Due now", value: total("due") },
    { label: "Waiting on agreement", value: total("draft") },
    { label: "Paid", value: total("paid") },
  ];

  return <StudioShell title="Fees">
  <div className="totals">{totals.map(t=><div key={t.label}><small>{t.label}</small><span className="amount">{inr(t.value)}</span></div>)}</div>
  <Fees id={project.id}/>
  <div className="between"><h2>Invoices</h2><Select4 label="Invoice status" items={["All","Draft","Due","Paid","Withdrawn"]} value={filter} set={set}/></div>{filter!=="All"&&!invoices.some(i=>i.status===filter.toLowerCase())&&<p className="empty">No matching invoices</p>}
  {!invoices.length&&<p className="empty">Invoices and the decisions behind them will appear here.</p>}
  {invoices.filter(i=>filter==="All"||i.status===filter.toLowerCase()).map(i=><section key={i.id} id={i.id} className="invoice">
  <div className="between"><small className="kicker">{i.number} · {formatDay(i.issuedAt)}</small><StatusMark status={i.status}/></div>
  <div className="between"><h3>{i.title}</h3><strong>{inr(i.amount)}</strong></div>
  <small>{phases.find(p=>p.id===i.phaseId)?.name}</small><p>{i.why}</p>
  {requests.filter(r=>i.approvalIds.includes(r.id)).map(r=><Link key={r.id} className="rowlink" to="/approve/$requestId" params={{requestId:r.id}}><span>{r.title} ↗</span><StatusMark status={r.status}/></Link>)}<InvoiceView i={i}/></section>)}
  </StudioShell>
}
