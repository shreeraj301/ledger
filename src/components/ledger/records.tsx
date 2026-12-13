import {useState} from "react";
import {Link} from "@tanstack/react-router";
import {Download} from "lucide-react";
import {useProjectData} from "@/lib/ledger/use-project";
import {useLedger} from "@/lib/ledger/store";
import {formatWhen,formatDay,inr} from "@/lib/ledger/format";
import type {ApprovalRequest,Drawing,DrawingVersion,Invoice} from "@/lib/ledger/types";
import {Modal} from "./shell";
import {Sheet} from "./sheet";
import {makeFile,receiptLines,summary} from "./report";
export function Exports({req,invoice,owner}:{owner?:string;req?:ApprovalRequest;invoice?:Invoice}){
 const data=useProjectData(owner||req?.projectId||invoice?.projectId);
 const [busy,set]=useState(""),[error,warn]=useState("");
 async function run(zip=false){
  set(zip?"ZIP":"PDF");warn("");
  try{
   const result=await makeFile(owner?{...data,drawings:data.drawings.map(d=>({...d,versions:d.versions.filter(v=>v.status==="latest_approved")})).filter(d=>d.versions.length),decisions:data.decisions.filter(d=>d.status==="approved"),invoices:data.invoices.filter(i=>["paid","due"].includes(i.status)),requests:data.requests.filter(r=>r.status==="approved"&&(!r.versionId||data.drawings.some(d=>d.versions.some(v=>v.id===r.versionId&&v.status==="latest_approved"))))}:data,req,invoice,zip);
   const a=document.createElement("a");a.download=result.name;a.href=URL.createObjectURL(result.blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }catch(e){warn(e instanceof Error?e.message:"Download failed. Retry.")}finally{set("")}
 }
 const full=!req&&!invoice;
 return <div className="actions exports">
 <button className="btn" disabled={!!busy} onClick={()=>run()}><Download/>{busy?"Preparing "+busy:owner?"Homeowner PDF":full?"Project PDF":req?"Receipt PDF":"Invoice PDF"}</button>
 {full&&!owner&&<button className="btn" disabled={!!busy} onClick={()=>run(true)}>ZIP with originals</button>}
 {error&&<small role="alert">{error}</small>}
 <div hidden>{!invoice&&data.drawings.flatMap(d=>d.versions.filter(v=>!v.file&&(!req||req.versionId===v.id)).map(v=><div key={v.id} data-art={v.id}><Sheet drawing={d} version={v}/></div>))}</div>
 </div>
}
export function Receipt({r,studio=false}:{r:ApprovalRequest;studio?:boolean}){
 const data=useProjectData(r.projectId),[body,set]=useState("");
 if(r.status!=="approved")return null;
 return <section className="paperRecord">
 <small className="kicker">Approval receipt · {r.id}</small>
 <h3>{r.title}</h3>
 {receiptLines(data,r).map((x,i)=><p key={i}>{x}</p>)}
 <Exports req={r}/>
 <small>Local record · Identity is self-reported</small>
 {studio&&<details><summary>Append a correction</summary>
 <textarea aria-label="Correction" className="control" value={body} onChange={e=>set(e.target.value)}/>
 <button className="btn" disabled={!body.trim()} onClick={()=>{
 const s=useLedger.getState(),at=new Date().toISOString(),actor=data.project?.architect||data.project?.firm||"Studio";
 useLedger.setState({requests:s.requests.map(x=>x.id===r.id?{...x,corrections:[...(x.corrections||[]),{at,body:body.trim(),actor}]}:x),
 decisions:[{id:crypto.randomUUID(),projectId:r.projectId,phaseId:r.phaseId,requestId:r.id,title:"Correction · "+r.title,body:body.trim(),actor,createdAt:at,source:"note",actorRole:"architect",status:"noted"},...s.decisions]});set("")
 }}>Append to record</button></details>}
 </section>
}
export function Activity({d,v}:{d:Drawing;v:DrawingVersion}){
 const {requests,decisions}=useProjectData(d.projectId);
 const list=requests.filter(r=>r.drawingId===d.id);
 const items=d.versions.flatMap(x=>[{at:x.uploadedAt,text:x.label+" · "+x.note},...(x.marks||[]).flatMap((m,i)=>[{at:m.at,text:x.label+" · Note "+(i+1)+" · "+m.author+" · "+m.body},...(m.resolved?[{at:m.resolved,text:x.label+" · Resolved note "+(i+1)}]:[])])]);
 list.forEach(r=>{items.push({at:r.createdAt,text:"Sent · "+r.title});decisions.filter(y=>y.requestId===r.id&&y.status!=="pending").forEach(y=>items.push({at:y.createdAt,text:y.actor+" · "+y.body}))});
 const signed=list.find(x=>x.versionId===v.id&&x.status==="approved");
 return <details className="history24"><summary>Sheet history{signed?" & receipt":""} · {items.length}</summary>
 {signed&&<Receipt r={signed} studio/>}
 {items.sort((a,b)=>b.at.localeCompare(a.at)).map((x,i)=><p key={i}><small>{formatWhen(x.at)}</small><br/>{x.text}</p>)}</details>
}
export function markPaid(id:string,date:string,reference:string){
 const s=useLedger.getState();
 if(!date||!reference.trim()||date>today())return;
 useLedger.setState({invoices:s.invoices.map(i=>i.id===id&&i.status==="due"&&date>=i.issuedAt.slice(0,10)?{...i,why:"Full payment recorded outside Ledger.",status:"paid",payment:{date,reference:reference.trim()}}:i)})
}
function today(){return new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)}
export function InvoiceView({i,client=false}:{i:Invoice;client?:boolean}){
 const [open,set]=useState(false),[date,when]=useState(today),[reference,write]=useState("");
 const {project,requests}=useProjectData(i.projectId);
 return <><button className="more" onClick={()=>set(true)}>View invoice ↗</button>
 {open&&<Modal title={i.number} close={()=>set(false)}><div className="recStack">
 <small>{project?.firm} · {project?.clientName}</small>
 <h3>{i.title}</h3><span className="amount">{inr(i.amount)} · {i.status}</span>
 <p>{formatDay(i.issuedAt)} · {i.why}</p>
 {i.payment&&<p>Paid {i.payment.date} · {i.payment.reference}</p>}
 {requests.filter(r=>i.approvalIds.includes(r.id)).map(r=><Link key={r.id} className="more" to="/approve/$requestId" params={{requestId:r.id}}>{r.title} ↗</Link>)}
 <Exports invoice={i}/>
 {!client&&i.status==="due"&&<details><summary>Record external payment</summary>
 <form className="recStack" onSubmit={e=>{e.preventDefault();markPaid(i.id,date,reference)}}>
 <label>Received on<input required className="control" type="date" min={i.issuedAt.slice(0,10)} max={today()} value={date} onChange={e=>when(e.target.value)}/></label>
 <label>Payment reference<input required className="control" value={reference} onChange={e=>write(e.target.value)}/></label>
 <small>Records full payment received outside Ledger. No money will move.</small>
 <button className="btn primary" disabled={!reference.trim()}>Mark {inr(i.amount)} paid</button></form></details>}
 </div></Modal>}</>
}
export function Fees({id}:{id:string}){
 const data=useProjectData(id);
 return <div className="feeSplit">{summary(data).map(s=><span key={s}>{s}</span>)}</div>
}
