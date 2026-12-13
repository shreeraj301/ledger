import {Workspace} from "./desk"
import {Clear} from "./controls"
import {Batch,Register} from "./batch";
import {Upload,disciplines} from "./assets";
import {Board} from "./markup";
import {Activity} from "./records";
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
export function Viewer({photo,d,version,initial,close,client=false}:{photo?:string;d:Drawing;version:DrawingVersion;initial:string;close:()=>void;client?:boolean}){
 const [target,set]=useState(d.id),{drawings}=useProjectData(d.projectId)
 const active=target===d.id?d:drawings.find(x=>x.id===target)||d
 const [first,reset]=useState(true)
 return <Desk photo={first?photo:undefined} key={active.id} d={active} version={first?version:active.versions[0]} initial={first?initial:"Sheet"} client={client} close={close} navigate={k=>{set(k);reset(false)}}/>
}
function Desk({photo,d,version,initial,close,client=false,navigate}:{photo?:string;navigate:(id:string)=>void;client?:boolean;d:Drawing;version:DrawingVersion;initial:string;close:()=>void}){
 const [mode,show]=useState(initial==="Entrance"?"Photo":initial),[zoom,scale]=useState(1),[divider,move]=useState(48);
 const [rev,pick]=useState(version.id),[full,expand]=useState(true);
 const [tools,attach]=useState<HTMLDivElement|null>(null);
 const canvas=useRef<HTMLDivElement>(null);
 const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
 const versions=[...d.versions].sort((a,b)=>a.uploadedAt.localeCompare(b.uploadedAt));
 const [left,setLeft]=useState(versions.find(x=>x.status==="latest_approved"&&x.id!==versions.at(-1)?.id)?.id||versions.at(-2)?.id),[right,setRight]=useState(versions.at(-1)?.id);
 const before=versions.find(x=>x.id===left)||versions[0],after=versions.find(x=>x.id===right)||versions.at(-1)!,v=versions.find(item=>item.id===rev)??version;
 const compare=mode==="Compare"||mode==="Overlay"||mode==="Side by side";
 const {requests,drawings}=useProjectData(d.projectId);
 const [fit,width]=useState(false)
 useEffect(()=>{
 const el=canvas.current;if(!el)return
 const wheel=(e:WheelEvent)=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoomTo(zoom+(e.deltaY<0?.25:-.25),e.clientX,e.clientY)}
 const key=(e:KeyboardEvent)=>{if((e.target as Element)?.closest("textarea,input,select")||e.ctrlKey||e.metaKey)return;if(["+","=","-","0"].includes(e.key)){e.preventDefault();zoomTo(e.key==="0"?1:zoom+(e.key==="-"?-.25:.25))}}
 el.addEventListener("wheel",wheel,{passive:false});window.addEventListener("keydown",key)
 return()=>{el.removeEventListener("wheel",wheel);window.removeEventListener("keydown",key)}
 },[zoom])
 function zoomTo(n:number,x0?:number,y0?:number){
   n=Math.max(1,Math.min(4,n))
   const el=canvas.current;
   if(!el)return;
   const rect=el.getBoundingClientRect(),dx=x0===undefined?el.clientWidth/2:x0-rect.left,dy=y0===undefined?el.clientHeight/2:y0-rect.top,x=(el.scrollLeft+dx)/el.scrollWidth,y=(el.scrollTop+dy)/el.scrollHeight;
   scale(n);
   requestAnimationFrame(()=>{el.scrollLeft=el.scrollWidth*x-dx;el.scrollTop=el.scrollHeight*y-dy})
 }
 function note(item:DrawingVersion){
   const signed=requests.find(r=>r.versionId===item.id&&r.status==="approved");
   return <div key={item.id}><div className="actions"><b>{item.label}</b><StatusMark status={item.status}/></div>
     <p>{item.note}</p><small>{signed?.decidedBy&&signed.decidedAt?"Approved by "+signed.decidedBy+" · "+formatDay(signed.decidedAt):"Issued "+formatDay(item.uploadedAt)}</small></div>
 }
 return <Modal wide title={d.sheet+" · "+d.title} close={close}>
  <div className={"viewer "+(full?"expanded":"")}>
  <div className="viewTools between">
   {!client&&<Picker label="Open drawing" choices={drawings.map(x=>({id:x.id,label:x.sheet+" · "+x.title}))} value={d.id} choose={navigate}/>}
   {mode==="Sheet"&&<button className="more" onClick={()=>{width(!fit);scale(1)}}>{fit?"Fit page":"Fit width"}</button>}
   <div className="segmented">{["Sheet",...(!v.file?["Photo"]:[]),...(versions.length>1?["Compare","Side by side","Overlay"]:[])].map(m=>
    <button key={m} onClick={()=>{show(m);scale(1)}} aria-pressed={mode===m}>{m}</button>)}</div>
   {compare&&versions.length>2&&<div className="actions">{[before,after].map((a,i)=><Picker key={i} label={i?"Right revision":"Left revision"} value={a.id} choices={versions.filter(x=>x.id!==(i?before:after).id).map(x=>({id:x.id,label:x.label}))} choose={i?setRight:setLeft}/>)}</div>}
   <div className="actions">
    <button className="icon" data-tip="Zoom out" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>zoomTo(zoom-.5)}><Minus/></button>
    <button className="percent" aria-label="Reset zoom" onClick={()=>zoomTo(1)}>{zoom*100}%</button>
    <button className="icon" data-tip="Zoom in" aria-label="Zoom in" disabled={zoom>=4} onClick={()=>zoomTo(zoom+.5)}><Plus/></button>
    <button className="icon" aria-label={full?"Exit full screen":"Full screen"} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Maximize2/>}</button>
   </div>
  </div>
  <div className={"draftBed"+(fit?" fitWide":"")} ref={canvas} tabIndex={0} role="region" aria-label="Drawing preview" data-zoom={zoom>1}
    onPointerDown={e=>{
      if(zoom===1||e.pointerType==="touch"||(e.target as Element).closest(".divider,.markTools"))return;
      const el=e.currentTarget;el.setPointerCapture(e.pointerId);
      drag.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
    }}
    onPointerMove={e=>{const start=drag.current;if(start){e.currentTarget.scrollLeft=start.left+start.x-e.clientX;e.currentTarget.scrollTop=start.top+start.y-e.clientY}}}
    onLostPointerCapture={()=>drag.current=null}
    onDragStart={e=>e.preventDefault()}>
    <div className="canvasInner" style={{width:zoom*100+"%","--zoom":zoom} as React.CSSProperties}>
    {mode==="Photo"?<Photo src={photo&&v.id===version.id?photo:v.image} alt={initial==="Entrance"&&v.id===version.id?"Courtyard entrance":v.note} sizes="100vw" eager/>:
     mode==="Side by side"?<div className="pair">{[before,after].map(item=><Sheet key={item.id} drawing={d} version={item}/>)}</div>:
     compare?<div className="wipe">
       <Sheet drawing={d} version={after}/>
       <div className="old" style={mode==="Compare"?{clipPath:"inset(0 "+(100-divider)+"% 0 0)"}:{opacity:divider/100}}><Sheet drawing={d} version={before}/></div>
       {mode==="Compare"&&<div className="divider" style={{left:divider+"%"}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
         onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const r=e.currentTarget.parentElement!.getBoundingClientRect();move(Math.min(100,Math.max(0,Math.round(100*(e.clientX-r.left)/r.width))))}}}><ChevronsLeftRight/></div>}
      </div>:<Board key={v.id} d={d} v={v} client={client} tools={tools}/>}
    </div>
  </div>
  <div ref={attach}/>
  {compare?<label className="sliderLine"><span>{before.label}</span>
   <input aria-label={mode==="Overlay"?"Earlier revision opacity":"Revision divider"} type="range" style={{"--level":divider+"%"} as React.CSSProperties} min="0" max="100" value={divider} onChange={e=>move(+e.target.value)} hidden={mode==="Side by side"}/>
   {mode==="Side by side"&&<small>Linked zoom and pan</small>}<span>{after.label}</span></label>:
   versions.length>1&&<div className="actions revisions">{versions.map(item=><button key={item.id} aria-pressed={item.id===rev} onClick={()=>{pick(item.id);show("Sheet")}}>{item.label}</button>)}</div>}
  <div className="notes">{compare?[note(before),note(after)]:note(v)}</div>
  </div>
 </Modal>
}
function RegisterRow({d}:{d:Drawing}){
 const {requests,phases}=useProjectData(d.projectId);
 const versions=[...d.versions].sort((a,b)=>b.uploadedAt.localeCompare(a.uploadedAt));
 const [index,pick]=useState(0),[view,setView]=useState(""),[asking,ask]=useState(false),[sent,setSent]=useState("");
 const [upload,add]=useState(false),[extra,charge]=useState(false);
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
 {v.file&&<small>{v.file.name} · Page {v.file.page}</small>}
 {feedback&&<div className="feedback"><small>{feedback.decidedBy} · {feedback.decidedAt&&formatDay(feedback.decidedAt)}</small><p>{feedback.changeNote}</p></div>}
 {approved&&approved!==v&&<p>Latest approved · {approved.label}</p>}
 <div className="actions">
 <button className="btn" onClick={()=>setView("Sheet")}>{["pending","draft"].includes(v.status)?"Mark up":"Open sheet"}{v.marks?.length?" · "+v.marks.length:""}</button>
 {pending?<><CopyLink requestId={pending.id}/><OpenClient requestId={pending.id}/></>:!feedback&&index===0&&v.status!=="superseded"&&v.status!=="latest_approved"&&!asking&&<button className="btn primary" onClick={()=>ask(true)}>Request approval</button>}
 {!index&&!pending&&!asking&&<button className={feedback?"btn primary":"btn"} onClick={()=>add(true)}>{feedback?"Prepare revision":"New revision"}</button>}
 {(!v.file||versions.length>1)&&<Picker label="Sheet actions" placeholder="View" value="" choices={[...(!v.file?[{id:"Photo",label:"Photo reference"}]:[]),...(versions.length>1?[{id:"Side by side",label:"Side by side"},{id:"Overlay",label:"Overlay revisions"}]:[])]} choose={setView}/> }
 {versions.length>1&&<button className="more" onClick={()=>setView("Compare")}>Compare revisions ↔</button>}</div>
 <Activity d={d} v={v}/>
 {upload&&<Upload d={d} close={()=>add(false)} done={()=>{add(false);pick(0);setSent("")}}/>}
 {asking&&<label className="feeCheck"><input type="checkbox" checked={extra} onChange={e=>charge(e.target.checked)}/> Include additional fee or time</label>}
 {asking&&<RequestComposer key={String(extra)} projectId={d.projectId} phaseId={d.phaseId} drawingId={d.id} versionId={v.id} kind={extra?"change":"drawing"} image={v.image} initialTitle={d.title+", "+v.label} initialPrompt={feedback?"":v.note} onCancel={()=>ask(false)} onDone={id=>{ask(false);setSent(id)}}/>}
 {sent&&<SentNote requestId={sent}/>}</div>
 {view&&<Viewer d={d} version={v} initial={view} close={close}/>}
 </article>
}
export function DrawingsPage(){
 const {drawings,phases}=useProjectData();
 const hash=useRouterState({select:s=>s.location.hash.replace(/^#/,"")});
 const [register,list]=useState(false)
 const [batch,importSet]=useState(false);
 const [order,sort]=useState("Recent"),[status,match]=useState("All");
 const [upload,add]=useState(false);
 const [layout,setLayout]=useState("List"),[q,search]=useState(""),[discipline,filter]=useState("all"),[phase,choose]=useState("all");
 useEffect(()=>{
   if(!hash)return;
   match("All");filter("all");choose("all");search("");
   requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:"center"}))
 },[hash]);
 const visible=drawings.filter(d=>(status==="All"||d.versions[0]?.status===status)&&(phase==="all"||d.phaseId===phase)&&(discipline==="all"||(d.discipline||d.sheet.split("-")[0])===discipline)&&
  (d.sheet+" "+d.title).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>order==="Recent"?Date.parse(b.versions[0].uploadedAt)-Date.parse(a.versions[0].uploadedAt):order==="Title"?a.title.localeCompare(b.title):a.sheet.localeCompare(b.sheet));
 return <StudioShell title="Drawings"><div className="deskHead"><h1>Drawing desk</h1><div className="actions"><button className="btn" onClick={()=>list(!register)}>{register?"Workspace":"Register"}</button><button className="btn primary" onClick={()=>add(true)}><Plus/>Add drawing</button><button className="btn" onClick={()=>importSet(true)}>Import set</button>{register&&<div className="segmented">{["List","Grid","Table"].map(mode=><button key={mode} onClick={()=>setLayout(mode)} aria-pressed={layout===mode}>{mode==="List"?<List/>:<LayoutGrid/>}{mode}</button>)}</div>}</div></div>
 {upload&&<Upload close={()=>add(false)} done={()=>{add(false);match("All");search("");choose("all");filter("all")}}/>}
 {!register&&drawings.length>0&&<Workspace key={hash} drawings={drawings} hash={hash}/>}<div hidden={!register&&!!drawings.length}><div className="drawingBar"><div className="find"><Search/><input type="search" aria-label="Find a drawing" placeholder="Sheet number or title" value={q} onChange={e=>search(e.target.value)}/>{q&&<Clear reset={()=>search("")}/>}</div>
 <Picker label="Discipline" choices={[{id:"all",label:"All disciplines"},...disciplines]} choose={filter} value={discipline}/>
 <Picker label="Project phase" choices={[{id:"all",label:"All phases"},...phaseItems(phases)]} choose={choose} value={phase}/></div>
 <div className="between countLine"><small role="status">{visible.length} of {drawings.length} sheets</small><div className="actions"><Picker label="Drawing status" value={status} choose={match} choices={["All","draft","pending","latest_approved"].map(id=>({id,label:id==="All"?"All statuses":id.replace("_"," ")}))}/><Picker label="Sort" value={order} choose={sort} choices={["Recent","Title","Sheet"].map(id=>({id,label:id}))}/></div></div>

 {layout==="Table"?<Register rows={visible} details={id=>{setLayout("List");requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"center"}))}}/>:<div className={layout==="Grid"?"registerGrid":"registerList"}>
 {visible.map(d=><RegisterRow key={d.id} d={d}/>)}</div>}
 {!drawings.length?<p className="empty">No sheets issued yet.</p>:!visible.length&&<button className="btn" onClick={()=>{match("All");search("");choose("all");filter("all")}}>Clear filters</button>}</div>{batch&&<Batch close={()=>{importSet(false);list(true)}}/>}</StudioShell>
}

