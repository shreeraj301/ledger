import {rooms,finishes} from "@/lib/ledger/spec"
import {Clear} from "./controls"
import {useEffect, useRef, useState, type ReactNode} from "react";
import {Link} from "@tanstack/react-router";
import {ArrowUpRight, Check, Search, File, CornerDownLeft, Plus, X} from "lucide-react";
import {useLedger} from "@/lib/ledger/store";
import {useProjectData} from "@/lib/ledger/use-project";
import {inr,formatDay} from "@/lib/ledger/format";
import {Photo} from "./primitives";
import type {Project} from "@/lib/ledger/types";

export type Panel = "menu"|"add"|"reset"|"archive"|"find"|null;
export function useStudioProjects(){
  const projects=useLedger(s=>s.projects), requests=useLedger(s=>s.requests), phases=useLedger(s=>s.phases);
  return projects.map(p=>{
    const stage=phases.find(s=>s.projectId===p.id&&s.status==="current")?.name??"Closed";
    const count=requests.filter(r=>r.projectId===p.id&&r.status==="pending").length;
    return {p,id:p.id,label:p.shortName.split(",")[0],image:p.cover,stage,count,
      detail:[p.location,stage,count?count+" waiting":"Up to date"].filter(Boolean).join(" · ")};
  });
}
export function useCover(p:Project|undefined){
  const [position,set]=useState(56);
  useEffect(()=>{
    try{set(Number(localStorage.getItem("ledger-cover-"+p?.id)??56))}catch{set(56)}
  },[p?.id]);
  return [position,(n:number)=>{set(n);try{localStorage.setItem("ledger-cover-"+p?.id,String(n))}catch{/* private mode */}}] as const
}
function Cover({p}:{p:Project}){
 const [y]=useCover(p);
 return p.cover?<div className="folioPhoto" style={{"--crop":y+"%"} as React.CSSProperties}><Photo src={p.cover} alt="" sizes="480px"/></div>:<div className="folioPhoto blank"><File/></div>
}
export function Archive({open}:{open:(p:Panel)=>void}){
 const items=useStudioProjects(),[q,set]=useState("");
 const select=useLedger(s=>s.setActiveProject),active=useLedger(s=>s.activeProjectId);
 const visible=items.filter(item=>(item.label+" "+item.detail+" "+item.p.household).toLowerCase().includes(q.toLowerCase().trim()));
 return <>
 <div className="between archiveBar"><div className="find"><Search/><input autoFocus aria-label="Filter projects" placeholder="Project, client or city" value={q} onChange={e=>set(e.target.value)}/>{q&&<Clear reset={()=>set("")}/>}</div><button className="btn primary" onClick={()=>open("add")}><Plus/>New project</button></div>
 <div className="folios">{visible.map(({p,stage,count,label})=>
 <Link key={p.id} to="/overview" onClick={()=>{select(p.id);open(null);window.scrollTo(0,0)}}>
 <Cover p={p}/><div className="between"><h3>{label}</h3>{p.id===active?<Check/>:<ArrowUpRight/>}</div>
 <small>{p.location} · {stage}</small><span className={"status "+(count?"pending":"approved")}>{count?count+" waiting":"Up to date"}</span></Link>)}</div>
 {!visible.length&&<p className="empty">No projects match your search.</p>}
 </>
}
const clean=(s:string)=>s.toLowerCase().replace(/[,₹]/g,"").trim();
export function Palette({open}:{open:(p:Panel)=>void}){
 const {requests,drawings,decisions,invoices,project}=useProjectData();
 const projects=useStudioProjects(),select=useLedger(s=>s.setActiveProject);
 const [q,set]=useState(""),[cursor,point]=useState(0);
 const results=useRef<HTMLDivElement>(null);
 const matches:{group:string;node:ReactNode}[]=[];
 const close=()=>open(null);
 const add=(group:string,name:string,detail:string,node:(label:ReactNode)=>ReactNode)=>{
   const haystack=clean(group+" "+name+" "+detail);
   if(!clean(q).split(/\s+/).every(term=>haystack.includes(term)))return;
   matches.push({group,node:node(<><span>{name}<small>{detail}</small></span><CornerDownLeft/></>)});
 };
 add("Actions","New change","Record an additional fee",x=><Link to="/changes" hash="new" onClick={close}>{x}</Link>);
 add("Actions","New project","Create a project",x=><button onClick={()=>open("add")}>{x}</button>);
 add("Actions","All projects","Browse the studio",x=><button onClick={()=>open("archive")}>{x}</button>);
 add("Actions","Review inbox","All projects",x=><Link to="/reviews" hash="studio" onClick={close}>{x}</Link>)
 add("Actions","Handover book","Drawings and approvals",x=><Link to="/handover" onClick={close}>{x}</Link>)
 add("Actions","Project rewind","Compare two dates",x=><Link to="/history" onClick={close}>{x}</Link>)
 add("Actions","Meeting","Present drawings",x=><Link to="/meeting" onClick={close}>{x}</Link>)
 if(project){
 rooms(project).forEach(r=>add("Rooms",r.name,r.sheets.join(" · "),x=><Link to="/rooms" hash={encodeURIComponent(r.name)} onClick={close}>{x}</Link>))
 finishes(project).forEach(a=>add("Materials",a.name,a.spec,x=><Link to="/materials" hash={"finish-"+a.id} onClick={close}>{x}</Link>))
 }
 projects.forEach(row=>add("Projects",row.label,row.detail,x=><Link to="/overview" onClick={()=>{select(row.id);close()}}>{x}</Link>));
 requests.filter(r=>r.status==="pending").forEach(r=>add("Pending approvals",r.title,r.feeImpact?inr(r.feeImpact):"With "+project?.clientName,x=><Link to="/approve/$requestId" params={{requestId:r.id}} onClick={close}>{x}</Link>));
 drawings.forEach(d=>add("Drawings",d.sheet+" · "+d.title,d.versions.map(v=>v.label).join(" · "),x=><Link to="/drawings" hash={d.id} onClick={close}>{x}</Link>));
 invoices.forEach(i=>add("Invoices",i.number+" · "+i.title,inr(i.amount)+" · "+i.status,x=><Link to="/billing" hash={i.id} onClick={close}>{x}</Link>));
 decisions.forEach(d=>add("Decisions",d.title,d.actor+" · "+formatDay(d.createdAt)+" · "+d.body,x=><Link to="/decisions" hash={d.id} onClick={close}>{x}</Link>));
 useEffect(()=>{results.current?.querySelector(".pointed")?.scrollIntoView({block:"nearest"})},[q,cursor]);
 return <div className="palette">
 <div className="find"><Search/><input autoFocus value={q} placeholder="Search sheets, decisions, invoices or actions" aria-label="Search Ledger" onChange={e=>{set(e.target.value);point(0)}} onKeyDown={e=>{
 if(!matches.length)return;
 if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();point((cursor+matches.length+(e.key==="ArrowDown"?1:-1))%matches.length)}
 if(e.key==="Enter"){e.preventDefault();results.current?.querySelector<HTMLElement>(".pointed > :first-child")?.click()}
 }}/>{q&&<Clear reset={()=>{set("");point(0)}}/>}</div>
 <div role="status" className="sr-only">{matches.length} results</div>
 <div ref={results} className="results">{matches.map((r,i)=><div key={i}>
 {matches[i-1]?.group!==r.group&&<h3 className="kicker">{r.group}</h3>}
 <div onMouseMove={()=>point(i)} className={cursor===i?"pointed":""}>{r.node}</div></div>)}
 {!matches.length&&<p className="empty">No matches in this project. Try a sheet number or invoice amount.</p>}</div>
 <small>↑ ↓ Navigate · Enter Open · Esc Close</small>
 </div>
}
export function Toast(){
 const [msg,show]=useState("");
 useEffect(()=>{
  let timer:number;
  const receive=(event:Event)=>{show((event as CustomEvent<string>).detail);clearTimeout(timer);timer=window.setTimeout(()=>show(""),2200)};
  window.addEventListener("ledger-notice",receive);
  return ()=>{clearTimeout(timer);window.removeEventListener("ledger-notice",receive)}
 },[]);
 return <div className="toast" role="status">{msg&&<span><Check/>{msg}</span>}</div>
}
