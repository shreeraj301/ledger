import {createPortal} from "react-dom";
import {useState,useRef,useId} from "react";
import {MapPin,Square,MoveUpRight,Pencil,Type,Hand,Undo2,Redo2} from "lucide-react";
import type {Drawing,DrawingVersion,Mark} from "@/lib/ledger/types";
import {useLedger} from "@/lib/ledger/store";
import {useProjectData} from "@/lib/ledger/use-project";
import {Sheet} from "./sheet";
import {formatWhen} from "@/lib/ledger/format";
const tools={Pan:Hand,Pin:MapPin,Box:Square,Arrow:MoveUpRight,Ink:Pencil,Text:Type};
export function recordMarks(d:Drawing,v:DrawingVersion,marks:Mark[]){
 const state=useLedger.getState();
 useLedger.setState({drawings:state.drawings.map(x=>x.id===d.id?{...x,versions:x.versions.map(y=>y.id===v.id&&["draft","pending"].includes(y.status)?{...y,marks}:y)}:x)})
}
export function Board({d,v,client,tools:mount}:{tools:HTMLElement|null;d:Drawing;v:DrawingVersion;client:boolean}){
 const {project,requests}=useProjectData(d.projectId);
 const [tool,pick]=useState("Pan"),[draft,draw]=useState<number[][]>([]),[body,write]=useState(""),[active,focus]=useState(""),[filter,show]=useState("All");
 const [reply,type]=useState("");
 const [undo,back]=useState<Mark[][]>([]),[redo,forward]=useState<Mark[][]>([]);
 const id=useId(),pen=useRef(false),input=useRef<HTMLInputElement>(null);
 const locked=client?!requests.some(r=>r.versionId===v.id&&r.status==="pending"):!["draft","pending"].includes(v.status);
 const author=client?project?.clientName:project?.architect||project?.firm;
 const marks=v.marks||[];
 const visible=(m:Mark)=>filter==="All"||(filter==="Open"?!m.resolved:!!m.resolved);
 function commit(next:Mark[]){back([...undo,marks]);forward([]);recordMarks(d,v,next);show("All")}
 function point(e:React.PointerEvent){
  const rect=e.currentTarget.getBoundingClientRect();
  return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height].map(x=>Math.round(1000*Math.max(0,Math.min(1,x))))
 }
 function edit(points:number[][]){draw(points);requestAnimationFrame(()=>input.current?.focus({preventScroll:true}))}
 function select(key:string,where:string){
  focus(key);document.getElementById(id+where+key)?.scrollIntoView({block:"nearest",inline:"nearest"})
 }
 const stack=[...marks,...(draft.length?[{id:"preview",points:draft,tool,body} as Mark]:[])];
 return <>
 <div className="board" style={{"--ratio":v.file?v.file.width/v.file.height:1.6} as React.CSSProperties}>
 <Sheet drawing={d} version={v}/>
 <div className="inkLayer" data-active={tool!=="Pan"&&!locked} tabIndex={tool==="Pan"?-1:0} role="group" aria-label="Markup surface. Enter places a mark at the centre. Arrow keys move it."
 onKeyDown={e=>{
 if(tool==="Pan"||locked)return;
 if(e.key==="Enter"&&!draft.length){e.preventDefault();draw([[500,500],[650,650]])}
 if(e.key.startsWith("Arrow")&&draft.length){e.preventDefault();draw(draft.map(([x,y])=>[x+(e.key==="ArrowLeft"?-10:e.key==="ArrowRight"?10:0),y+(e.key==="ArrowUp"?-10:e.key==="ArrowDown"?10:0)].map(n=>Math.max(0,Math.min(n,1000)))))}
 }}
 onPointerDown={e=>{if(locked||tool==="Pan"||!e.isPrimary)return;e.stopPropagation();pen.current=true;e.currentTarget.setPointerCapture(e.pointerId);draw([point(e)])}}
 onPointerMove={e=>{if(!pen.current||!e.isPrimary)return;const p=point(e);draw(a=>tool==="Ink"?[...a,p]:["Pin","Text"].includes(tool)?[p]:[a[0],p])}}
 onPointerCancel={()=>{pen.current=false;draw([])}}
 onPointerUp={e=>{if(!pen.current||!e.isPrimary)return;pen.current=false;edit(draft.length===1?[draft[0],point(e)]:draft)}}>
 {stack.map((m,i)=>{
 if(m.id!=="preview"&&!visible(m))return null;
 const [x,y]=m.points[0],[u,w]=m.points.at(-1)!;
 const pos={left:x/10+"%",top:y/10+"%"};
 return <div key={m.id} className="stroke" data-done={!!m.resolved}>
 <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
 <defs><marker id={id+i} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="currentColor" d="M0 0L6 3L0 6Z"/></marker></defs>
 {m.tool==="Box"?<rect x={Math.min(x,u)} y={Math.min(y,w)} width={Math.abs(u-x)} height={Math.abs(w-y)}/>:["Ink","Arrow"].includes(m.tool)&&<polyline points={m.points.map(p=>p.join(",")).join(" ")} markerEnd={m.tool==="Arrow"?"url(#"+id+i+")":undefined}/>}</svg>
 <button type="button" id={id+"pin"+m.id} style={pos} aria-pressed={m.id===active} aria-label={"Note "+(i+1)+" "+m.body} disabled={m.id==="preview"} onPointerDown={e=>e.stopPropagation()} onClick={()=>select(m.id,"note")}>{i+1}</button>
 {m.tool==="Text"&&<b style={pos}>{m.body}</b>}</div>
 })}
 </div></div>
 {mount&&createPortal(<div className="markTools" onPointerDown={e=>e.stopPropagation()}>
 {!locked&&<div className="actions">{Object.entries(tools).filter(([k])=>!client||["Pin","Pan"].includes(k)).map(([k,Icon])=><button key={k} className="btn" aria-pressed={tool===k} onClick={()=>{pick(k);draw([])}}><Icon/>{client&&k==="Pin"?"Add a pin":k}</button>)}
 <button aria-label="Undo" className="icon" disabled={!undo.length} onClick={()=>{forward([...redo,marks]);recordMarks(d,v,undo.at(-1)!);back(undo.slice(0,-1))}}><Undo2/></button>
 <button aria-label="Redo" className="icon" disabled={!redo.length} onClick={()=>{back([...undo,marks]);recordMarks(d,v,redo.at(-1)!);forward(redo.slice(0,-1))}}><Redo2/></button></div>}
 {!locked&&tool!=="Pan"&&<form className="actions" onSubmit={e=>{
 e.preventDefault();if(!draft.length||!body.trim())return;
 const key=crypto.randomUUID();commit([...marks,{tool,points:draft,id:key,author:author||"Studio",at:new Date().toISOString(),body:body.trim()}]);focus(key);draw([]);write("");pick("Pan")
 }}>
 <input className="control" ref={input} value={body} placeholder={draft.length?"Write a note":tool==="Pin"||tool==="Text"?"Tap the sheet to place your note":"Drag on the sheet to draw"} aria-label="Markup note" onChange={e=>write(e.target.value)}/>
 <button className="btn primary" disabled={!draft.length||!body.trim()}>Save note</button></form>}
 {!!marks.length&&<><div className="actions">{["All","Open","Resolved"].map(k=><button key={k} className="more" aria-pressed={filter===k} onClick={()=>show(k)}>{k}</button>)}</div>
 {marks.map((m,i)=>visible(m)&&<div key={m.id} id={id+"note"+m.id} className="markRow between" data-focus={active===m.id}>
 <button onClick={()=>select(m.id,"pin")}><small>{i+1} · {m.author} · {formatWhen(m.at)} {m.resolved?" · Resolved":""}</small><br/>{m.body}{((m as any).thread||[]).map((x:string,j:number)=><div key={j}>{x}</div>)}</button>
 {!locked&&!client&&<button className="more" onClick={()=>commit(marks.map(x=>x.id===m.id?{...x,resolved:x.resolved?undefined:new Date().toISOString()}:x))}>{m.resolved?"Reopen":"Resolve"}</button>}</div>)}
 {!locked&&marks.some(m=>m.id===active)&&<form className="actions" onSubmit={e=>{e.preventDefault();if(reply.trim())commit(marks.map(m=>m.id===active?{...m,thread:[...((m as any).thread||[]),author+" · "+reply.trim()]}:m));type("")}}><input className="control" aria-label="Reply" placeholder="Reply to selected note" value={reply} onChange={e=>type(e.target.value)}/><button className="btn">Reply</button></form>}{client&&!locked&&<small>Pins are shared notes. Use Request a change below the drawing to ask for a revision.</small>}</>}
 </div>,mount)}</>
}
