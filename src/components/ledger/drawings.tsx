import { useEffect, useState, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { formatDay } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import type {Drawing,DrawingVersion} from "@/lib/ledger/types";
import { RequestComposer, SentNote } from "./composer";
import { Photo, CopyLink, OpenClient, StatusMark } from "./primitives";
import { StudioShell, Modal } from "./shell";
import { Maximize2, Minimize2, Minus, Plus, ChevronsLeftRight, List, LayoutGrid, Search } from "lucide-react";

import {Sheet} from "./sheet";
import {Picker,phaseItems} from "./picker";
export function Viewer({d,version,initial,close}:{d:Drawing;version:DrawingVersion;initial:string;close:()=>void}){
 const [mode,show]=useState(initial),[zoom,scale]=useState(1),[divider,move]=useState(48);
 const [rev,pick]=useState(version.id),[full,expand]=useState(false);
 const canvas=useRef<HTMLDivElement>(null);
 const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
 const versions=[...d.versions].sort((a,b)=>a.uploadedAt.localeCompare(b.uploadedAt));
 const before=versions[0],after=versions[versions.length-1],v=versions.find(item=>item.id===rev)??version;
 const compare=mode==="Compare"||mode==="Overlay"||mode==="Side by side";
 const {requests}=useProjectData(d.projectId);
 function zoomTo(n:number){
   const el=canvas.current;
   if(!el)return;
   const x=(el.scrollLeft+el.clientWidth/2)/el.scrollWidth,y=(el.scrollTop+el.clientHeight/2)/el.scrollHeight;
   scale(n);
   requestAnimationFrame(()=>{el.scrollLeft=el.scrollWidth*x-el.clientWidth/2;el.scrollTop=el.scrollHeight*y-el.clientHeight/2})
 }
 function note(item:DrawingVersion){
   const signed=requests.find(r=>r.versionId===item.id&&r.status==="approved");
   return <div key={item.id}><div className="actions"><b>{item.label}</b><StatusMark status={item.status}/></div>
     <p>{item.note}</p><small>{signed?.decidedBy&&signed.decidedAt?"Approved by "+signed.decidedBy+" · "+formatDay(signed.decidedAt):"Issued "+formatDay(item.uploadedAt)}</small></div>
 }
 return <Modal wide title={d.sheet+" · "+d.title} close={close}>
  <div className={"viewer "+(full?"expanded":"")}>
  <div className="viewTools between">
   <div className="segmented">{["Sheet","Photo",...(versions.length>1?["Compare","Side by side","Overlay"]:[])].map(m=>
    <button key={m} onClick={()=>{show(m);scale(1)}} aria-pressed={mode===m}>{m}</button>)}</div>
   <div className="actions">
    <button className="icon" data-tip="Zoom out" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>zoomTo(zoom-.5)}><Minus/></button>
    <button className="percent" aria-label="Reset zoom" onClick={()=>zoomTo(1)}>{zoom*100}%</button>
    <button className="icon" data-tip="Zoom in" aria-label="Zoom in" disabled={zoom>=4} onClick={()=>zoomTo(zoom+.5)}><Plus/></button>
    <button className="icon" aria-label={full?"Exit full screen":"Full screen"} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Maximize2/>}</button>
   </div>
  </div>
  <div className="draftBed" ref={canvas} tabIndex={0} role="region" aria-label="Drawing preview" data-zoom={zoom>1}
    onPointerDown={e=>{
      if(zoom===1||e.pointerType==="touch"||(e.target as Element).closest(".divider"))return;
      const el=e.currentTarget;el.setPointerCapture(e.pointerId);
      drag.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
    }}
    onPointerMove={e=>{const start=drag.current;if(start){e.currentTarget.scrollLeft=start.left+start.x-e.clientX;e.currentTarget.scrollTop=start.top+start.y-e.clientY}}}
    onLostPointerCapture={()=>drag.current=null}
    onDragStart={e=>e.preventDefault()}>
    <div className="canvasInner" style={{width:zoom*100+"%"}}>
    {mode==="Photo"?<Photo src={v.image} alt={v.note} sizes="100vw" eager/>:
     mode==="Side by side"?<div className="pair">{[before,after].map(item=><Sheet key={item.id} drawing={d} version={item}/>)}</div>:
     compare?<div className="wipe">
       <Sheet drawing={d} version={after}/>
       <div className="old" style={mode==="Compare"?{clipPath:"inset(0 "+(100-divider)+"% 0 0)"}:{opacity:divider/100}}><Sheet drawing={d} version={before}/></div>
       {mode==="Compare"&&<div className="divider" style={{left:divider+"%"}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
         onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const r=e.currentTarget.parentElement!.getBoundingClientRect();move(Math.min(100,Math.max(0,Math.round(100*(e.clientX-r.left)/r.width))))}}}><ChevronsLeftRight/></div>}
      </div>:<Sheet drawing={d} version={v}/>}
    </div>
  </div>
  {compare?<label className="sliderLine"><span>{before.label}</span>
   <input aria-label={mode==="Overlay"?"Earlier revision opacity":"Revision divider"} type="range" min="0" max="100" value={divider} onChange={e=>move(+e.target.value)} hidden={mode==="Side by side"}/>
   {mode==="Side by side"&&<small>Linked zoom and pan</small>}<span>{after.label}</span></label>:
   versions.length>1&&<div className="actions revisions">{versions.map(item=><button key={item.id} aria-pressed={item.id===rev} onClick={()=>pick(item.id)}>{item.label}</button>)}</div>}
  <div className="notes">{compare?[note(before),note(after)]:note(v)}</div>
  </div>
 </Modal>
}
function RegisterRow({d}:{d:Drawing}){
 const {requests,phases}=useProjectData(d.projectId);
 const versions=[...d.versions].sort((a,b)=>b.uploadedAt.localeCompare(a.uploadedAt));
 const [index,pick]=useState(0),[view,setView]=useState(""),[asking,ask]=useState(false),[sent,setSent]=useState("");
 const v=versions[index],approved=versions.find(a=>a.status==="latest_approved");
 if(!v)return null;
 const pending=requests.find(r=>r.versionId===v.id&&r.status==="pending");
 const feedback=!pending&&v.status==="pending"?requests.find(r=>r.versionId===v.id&&r.status==="change_requested"):undefined;
 const close=()=>{setView("")};
 return <article className="drawing" id={d.id}>
 <button className="previewSheet" aria-label={"Enlarge "+d.title} onClick={()=>setView("Sheet")}><Sheet drawing={d} version={v}/><Maximize2/></button>
 <div><div className="between"><small className="kicker">{d.sheet} · {phases.find(p=>p.id===d.phaseId)?.name}</small><StatusMark status={feedback?"change_requested":v.status}/></div>
 <h2>{d.title}</h2>
 <div className="actions revisions">{versions.map((item,i)=><button key={item.id} disabled={asking} aria-pressed={i===index} onClick={()=>{pick(i);setSent("")}}>{item.label}</button>)}<small>{formatDay(v.uploadedAt)}</small></div>
 <p>{v.note}</p>
 {feedback&&<div className="feedback"><small>{feedback.decidedBy} · {feedback.decidedAt&&formatDay(feedback.decidedAt)}</small><p>{feedback.changeNote}</p></div>}
 {approved&&approved!==v&&<p>Latest approved · {approved.label}</p>}
 <div className="actions">
 {pending?<><CopyLink requestId={pending.id}/><OpenClient requestId={pending.id}/></>:v.status!=="superseded"&&v.status!=="latest_approved"&&!asking&&<button className="btn primary" onClick={()=>ask(true)}>{feedback?"Prepare follow-up":"Request approval"}</button>}
 <Picker label="Sheet actions" placeholder="View" value="" choices={[{id:"Sheet",label:"Open sheet"},{id:"Photo",label:"Photo reference"},...(versions.length>1?[{id:"Side by side",label:"Side by side"},{id:"Overlay",label:"Overlay revisions"}]:[])]} choose={setView}/>
 {versions.length>1&&<button className="more" onClick={()=>setView("Compare")}>Compare revisions ↔</button>}</div>
 {asking&&<RequestComposer projectId={d.projectId} phaseId={d.phaseId} drawingId={d.id} versionId={v.id} kind="drawing" image={v.image} initialTitle={d.title+", "+v.label} initialPrompt={feedback?"":v.note} onCancel={()=>ask(false)} onDone={id=>{ask(false);setSent(id)}}/>}
 {sent&&<SentNote requestId={sent}/>}</div>
 {view&&<Viewer d={d} version={v} initial={view} close={close}/>}
 </article>
}
export function DrawingsPage(){
 const {drawings,phases}=useProjectData();
 const hash=useRouterState({select:s=>s.location.hash.replace(/^#/,"")});
 const [layout,setLayout]=useState("List"),[q,search]=useState(""),[discipline,filter]=useState("all"),[phase,choose]=useState("all");
 useEffect(()=>{
   if(!hash)return;
   filter("all");choose("all");search("");
   requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:"center"}))
 },[hash]);
 const visible=drawings.filter(d=>(phase==="all"||d.phaseId===phase)&&(discipline==="all"||d.sheet.startsWith(discipline+"-"))&&
  (d.sheet+" "+d.title).toLowerCase().includes(q.trim().toLowerCase()));
 return <StudioShell title="Drawings" action={<div className="segmented">{["List","Grid"].map(mode=><button key={mode} onClick={()=>setLayout(mode)} aria-pressed={layout===mode}>{mode==="List"?<List/>:<LayoutGrid/>}{mode}</button>)}</div>}>
 <div className="drawingBar"><label className="find"><Search/><input type="search" aria-label="Find a drawing" placeholder="Sheet number or title" value={q} onChange={e=>search(e.target.value)}/></label>
 <Picker label="Discipline" choices={[{id:"all",label:"All disciplines"},{id:"A",label:"Architecture"},{id:"ID",label:"Interiors"}]} choose={filter} value={discipline}/>
 <Picker label="Project phase" choices={[{id:"all",label:"All phases"},...phaseItems(phases)]} choose={choose} value={phase}/></div>
 <div className="between countLine"><small role="status">{visible.length} of {drawings.length} sheets</small><small>Illustrations only · Not for construction</small></div>
 <div className={layout==="Grid"?"registerGrid":"registerList"}>
 {visible.map(d=><RegisterRow key={d.id} d={d}/>)}</div>
 {!drawings.length?<p className="empty">No sheets issued yet.</p>:!visible.length&&<button className="btn" onClick={()=>{search("");choose("all");filter("all")}}>Clear filters</button>}</StudioShell>
}
