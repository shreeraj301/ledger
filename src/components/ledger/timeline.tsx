import {Collection} from "./collection"
import {RequiredText} from "./controls"
import {useLedger} from "@/lib/ledger/store";
import {Exports} from "./records";
import { useCover } from "./studioTools";
import { SlidersHorizontal } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Check, MapPin, Users, ArrowRight, FileText, ChevronRight } from "lucide-react";
import { firstName, formatDay, inr, kindLabel } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import { StudioShell, Modal } from "./shell";
import { CopyLink, Photo, StatusMark } from "./primitives";

export function TimelinePage(){
 const {project,phases,drawings,requests,invoices,decisions}=useProjectData();
 const [editing,toggle]=useState(false);
 const [selected,set]=useState("");
 const [position,save]=useCover(project);
 const [draft,edit]=useState<number|null>(null);
 const changes=requests.filter(r=>r.status==="change_requested"&&(!r.versionId||!requests.some(next=>next.drawingId===r.drawingId&&next.createdAt>r.createdAt)));
 if(!project)return null;
 const phase=phases.find(p=>p.id===selected);
 const waiting=requests.filter(r=>r.status==="pending");
 const recent=[...decisions].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,3);
 const due=invoices.filter(i=>i.status==="due").reduce((n,i)=>n+i.amount,0);
 return <StudioShell title="Overview">
 <div className="vHead projectHeader"><div><h1>{project.shortName.split(",")[0]}</h1><span>{project.typology} · {project.location}</span></div><Link to="/drawings" className="btn primary">Open drawing desk <ArrowUpRight/></Link></div>
 {project.cover&&<section className="hero editable" style={{"--crop":(draft??position)+"%"} as React.CSSProperties}>
 {project.cover&&<button className="adjust icon" aria-label="Reposition cover" data-tip="Reposition cover" onClick={()=>edit(draft===null?position:null)}><SlidersHorizontal/></button>}
 {project.cover&&<Photo src={project.cover} alt="" sizes="100vw" eager/>}
 <Collection/>{drawings.find(d=>d.sheet==="A-101")&&<Link className="photoJump planJump" to="/drawings" hash={drawings.find(d=>d.sheet==="A-101")?.id}><FileText/> A-101 <ArrowUpRight/></Link>}
 </section>}
 {draft!==null&&<div className="cropBar"><span>Cover position</span><input aria-label="Cover position" type="range" style={{"--level":draft+"%"} as React.CSSProperties} value={draft} onChange={e=>edit(+e.target.value)}/><button className="btn" onClick={()=>edit(null)}>Cancel</button><button className="btn primary" onClick={()=>{save(draft);edit(null)}}>Save</button></div>}
 <div className="between titles3" style={{marginTop:16}}><button className="more" onClick={()=>toggle(true)}>Edit project</button><Link className="more" to="/reviews">Reviews · {waiting.length} pending ↗</Link></div>
 {editing&&<Modal title="Project details" close={()=>toggle(false)}><form noValidate className="recStack" onSubmit={e=>{e.preventDefault();if(!e.currentTarget.checkValidity())return;const form=new FormData(e.currentTarget),get=(k:string)=>String(form.get(k)).trim();useLedger.setState({projects:useLedger.getState().projects.map(p=>p.id===project.id?{...p,name:get("Project"),shortName:get("Project"),location:get("Location"),clientName:get("Client"),household:get("Household"),typology:get("Type")}:p)});toggle(false)}}>{[["Project",project.shortName],["Client",project.clientName],["Household",project.household],["Location",project.location],["Type",project.typology]].map(([k,x])=><RequiredText key={k} label={k} name={k} initial={x}/>)}<button className="btn primary">Save changes</button></form></Modal>}
 <ol className={phases.length===1?"stages single":"stages"} aria-label="Project timeline">{phases.map((p,i)=><li key={p.id} className={p.status}>
 <button onClick={()=>set(p.id)} aria-current={p.status==="current"?"step":undefined}><span className="node">{p.status==="completed"?<Check/>:i+1}</span>
 <span>{p.name}<small>{p.status==="current"?"In progress":p.span||"Upcoming"}</small></span></button></li>)}</ol>
 <div className="split">
 <section>{changes.length>0&&<div className="followUp"><h2>Needs your revision</h2>{changes.map(r=><Link key={r.id} className="rowlink" to={r.drawingId?"/drawings":"/changes"} hash={r.drawingId||r.id}><span>{r.title}<small>{r.changeNote}</small></span><ArrowRight/></Link>)}</div>}<div className="between sectionTitle"><h2>Waiting on {firstName(project.clientName)} <sup>{waiting.length}</sup></h2></div>
 {waiting.length===0&&!changes.length&&<p className="empty">All caught up. New requests will appear here.</p>}
 {waiting.length===0&&changes.length>0&&<p className="empty">No requests waiting on the client.</p>}
 {waiting.map(r=><div className="request" key={r.id}>
 <Link to="/approve/$requestId" params={{requestId:r.id}}>
 {r.projectId==="mehta"&&r.kind==="drawing"?<span className="stamp4"><FileText/>{drawings.find(d=>d.id===r.drawingId)?.sheet}</span>:r.image?<Photo src={r.id==="req-m-puja"?"/photos/mehta-opening.jpg":r.image} alt=""/>:<span className="fallback"><FileText/></span>}
 <div><small className="kicker">{kindLabel(r.kind)} · {formatDay(r.createdAt)}</small><h3>{r.title}</h3>
 <small>{r.feeImpact?inr(r.feeImpact)+" additional fee":phases.find(p=>p.id===r.phaseId)?.name}</small></div></Link>
 <CopyLink requestId={r.id}/></div>)}
 <div className="between sectionTitle recent"><h2>Recent activity</h2><Link to="/decisions" className="more">All decisions <ArrowRight/></Link></div>
 {recent.map(d=><Link key={d.id} to="/decisions" hash={d.id} className="activity"><StatusMark status={d.status}/><span>{d.title}<small>{d.actor}</small></span><small>{formatDay(d.createdAt)}</small></Link>)}
 {!recent.length&&<p className="empty">No decisions recorded yet.</p>}
 </section>
 <section className="summary"><div className="between sectionTitle"><h2>Project details</h2></div>
 <dl>{[["Client",project.household||project.clientName],[project.architect?"Architect":"Studio",project.architect||project.firm],["Drawings",drawings.length+" sheets"]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <Link to="/billing" className="dueBox"><div><small>Due now</small><strong>{inr(due)}</strong></div><ArrowUpRight/></Link></section></div>
 {phase&&<Modal title={phase.name} close={()=>set("")}><StatusMark status={phase.status}/><p>{phase.span}</p><p>{phase.clientRole}</p>
 {drawings.some(d=>d.phaseId===phase.id)&&<h3 className="kicker groupHead">Sheets</h3>}
 {drawings.filter(d=>d.phaseId===phase.id).map(d=><Link key={d.id} className="rowlink" to="/drawings" hash={d.id}>{d.sheet} · {d.title}<ChevronRight/></Link>)}
 {requests.some(r=>r.phaseId===phase.id)&&<h3 className="kicker groupHead">Approvals</h3>}
 {requests.filter(r=>r.phaseId===phase.id).map(r=><Link className="rowlink" key={r.id} to="/approve/$requestId" params={{requestId:r.id}}>{r.title}<StatusMark status={r.status}/></Link>)}
 {decisions.some(d=>d.phaseId===phase.id&&!d.requestId)&&<h3 className="kicker groupHead">Notes</h3>}
 {decisions.filter(d=>d.phaseId===phase.id&&!d.requestId).map(d=><Link key={d.id} to="/decisions" hash={d.id} className="rowlink">{d.title}<ChevronRight/></Link>)}
 {invoices.some(i=>i.phaseId===phase.id)&&<h3 className="kicker groupHead">Fees</h3>}
 {invoices.filter(i=>i.phaseId===phase.id).map(i=><Link key={i.id} to="/billing" hash={i.id} className="rowlink"><span>{i.number} · {inr(i.amount)}</span><StatusMark status={i.status}/></Link>)}
 </Modal>}
 <div className="handover between"><div><h2>Project record</h2><small>Includes studio notes. ZIP includes complete original files.</small></div><Exports/></div>
 </StudioShell>
}
