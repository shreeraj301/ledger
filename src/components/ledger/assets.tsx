import {useState,useEffect} from "react";
import {useLedger} from "@/lib/ledger/store";
import {useProjectData} from "@/lib/ledger/use-project";
import type {Drawing,DrawingVersion} from "@/lib/ledger/types";
import {Picker,phaseItems} from "./picker";
import {Modal} from "./shell";
import {UploadCloud} from "lucide-react";
export const disciplines=["Architecture","Interiors","Structure","Electrical","Plumbing","Landscape","Other"].map((label,i)=>({id:["A","ID","S","E","P","L","O"][i],label}));
export const photos=()=>((globalThis as any).photos??={}) as Record<string,string>;
export async function asset(key:string,blob?:Blob):Promise<Blob>{
 const db=await new Promise<IDBDatabase>((ok,no)=>{
  const r=indexedDB.open("ledger-files-24",1);
  r.onupgradeneeded=()=>r.result.createObjectStore("files");
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
 });
 return new Promise((ok,no)=>{
  const tx=db.transaction("files",blob?"readwrite":"readonly"),table=tx.objectStore("files");
  const r=blob?table.put(blob,key):table.get(key);
  tx.oncomplete=()=>{db.close();if(!r.result)no(Error("Original missing. Restore this browser’s data."));else ok(blob||r.result)};
  tx.onabort=()=>{db.close();no(tx.error)}
 })
}
export async function restore(){
 const images=useLedger.getState().drawings.flatMap(d=>d.versions.filter(v=>v.file).map(v=>v.image));
 await Promise.all(images.map(async key=>{if(!photos()[key])photos()[key]=URL.createObjectURL(await asset(key))}))
}
let engine:Promise<any>;
async function pdf(data:ArrayBuffer){
 const url=(i:number)=>!(window as any).vendor?new URL("/ledger-vendor/"+(i?"worker.mjs":"reader.mjs"),location.origin).href:URL.createObjectURL(new Blob([Uint8Array.from(atob((window as any).vendor[i]),c=>c.charCodeAt(0))],{type:"text/javascript"}));
 if(!engine)engine=(async()=>{
  const lib=await import(/* @vite-ignore */url(0));
  lib.GlobalWorkerOptions.workerSrc=url(1);
  await import(/* @vite-ignore */lib.GlobalWorkerOptions.workerSrc);
  return lib
 })();
 const lib=await engine;
 return lib.getDocument({data,isEvalSupported:false,useWasm:false,useSystemFonts:true}).promise
}
export async function raster(f:File,page:number){
 const data=await f.arrayBuffer();
 const key=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),x=>x.toString(16).padStart(2,"0")).join("");
 const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d")!;
 let count=1;
 if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
  const doc=await pdf(data);
  try{
   count=doc.numPages;
   const p=await doc.getPage(page),box=p.getViewport({scale:1}),viewport=p.getViewport({scale:4096/Math.max(box.width,box.height)});
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   await p.render({canvas,canvasContext:ctx,viewport}).promise
  }finally{await doc.destroy()}
 }else{
  if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error("Use a PDF, JPG, PNG or WebP.");
  const img=await createImageBitmap(f),scale=Math.min(1,4096/Math.max(img.width,img.height));
  canvas.width=Math.max(1,img.width*scale);canvas.height=Math.max(1,img.height*scale);
  ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 }
 const blob=await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error("Cannot render page")),"image/jpeg",.95));
 return {count,blob,src:URL.createObjectURL(blob),file:{key,page,name:f.name,width:canvas.width,height:canvas.height}}
}
export function addSheet(d:Drawing|undefined,info:Omit<Drawing,"versions">,v:DrawingVersion){
 const {drawings,requests}=useLedger.getState();
 if(drawings.some(x=>x.projectId===info.projectId&&x.versions.some(a=>a.file?.key===v.file?.key&&a.file?.page===v.file?.page)))throw Error("This page is already in the project.");
 if(d){
  if(requests.some(r=>r.drawingId===d.id&&r.status==="pending"))throw Error("This sheet is awaiting a decision.");
  if(d.versions.some(x=>x.label.toLowerCase()===v.label.toLowerCase()))throw Error("Choose a new revision label.");
  useLedger.setState({drawings:drawings.map(x=>x.id===d.id?{...x,versions:[v,...x.versions.map(y=>["draft","pending"].includes(y.status)?{...y,status:"superseded" as const}:y)]}:x)})
 }else{
  if(drawings.some(x=>x.projectId===info.projectId&&x.sheet.toUpperCase()===info.sheet))throw Error("Sheet exists. Use New revision on that sheet.");
  useLedger.setState({drawings:[{...info,versions:[v]},...drawings]})
 }
}
export function Upload({d,close,done}:{d?:Drawing;close:()=>void;done:()=>void}){
 const {id,phases,requests}=useProjectData(d?.projectId);
 const [phase,setPhase]=useState(d?.phaseId||phases.find(p=>p.status==="current")?.id||phases[0]?.id||"");
 const [disc,setDisc]=useState("A"),[title,name]=useState(d?.title||""),[sheet,number]=useState(d?.sheet||""),[rev,label]=useState("Rev "+String.fromCharCode(65+(d?.versions.length||0))),[note,write]=useState("");
 const [file,set]=useState<File>(),[preview,show]=useState<Awaited<ReturnType<typeof raster>>>(),[error,warn]=useState(""),[busy,wait]=useState("");
 const [replies,reply]=useState<Record<string,string>>({});
 const previous=d?.versions[0],feedback=previous&&requests.find(r=>r.versionId===previous.id&&r.changeNote);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.src)},[preview]);
 async function open(f?:File,page=1){
  if(!f||busy)return;
  set(f);warn("");wait("Preparing page "+page);show(undefined);
  try{
   if(!d&&f!==file){
    const stem=f.name.replace(/\.[^.]+$/,""),match=stem.match(/^([a-z]{1,3})[-_ ]?(\d+)/i);
    number(match?match[1].toUpperCase()+"-"+match[2]:"");
    setDisc(disciplines.find(x=>x.id===match?.[1].toUpperCase())?.id||"A");
    name(stem.slice(match?.[0].length||0).replace(/[-_]+/g," ").trim())
   }
   show(await raster(f,page))
  }catch{warn("Couldn’t read this file. Try an unlocked PDF, JPG, PNG or WebP.")}finally{wait("")}
 }
 async function save(){
  if(!preview||!file||busy)return;
  wait("Saving locally");warn("");
  try{
   const {file:meta,blob}=preview,image="sheet-"+meta.key+"-"+meta.page;
   await asset(meta.key,file);await asset(image,blob);
   photos()[image]??=URL.createObjectURL(blob);
   addSheet(d,{projectId:id,id:crypto.randomUUID(),phaseId:phase,discipline:disc,sheet:sheet.trim().toUpperCase(),title:title.trim()},{file:meta,image,id:crypto.randomUUID(),label:rev.trim(),note:[note.trim(),...(previous?.marks||[]).filter(m=>!m.resolved).map(m=>(replies[m.id]||"Discuss")+" · "+m.body)].join("\n"),uploadedAt:new Date().toISOString(),status:"draft"});
   done()
  }catch(e){warn(e instanceof Error?e.message:"Unable to store this file. Check browser storage.");wait("")}
 }
 return <Modal wide title={d?"New revision · "+d.sheet:"Add a drawing"} close={close}>
 <div className="uploadGrid">
 <div className="filePane">
 <label className="dropFile" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();open(e.dataTransfer.files[0])}}>
 <input type="file" disabled={!!busy} accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e=>{open(e.target.files?.[0]);e.target.value=""}}/>
 {preview?<img src={preview.src} alt="Selected page"/>:<UploadCloud/>}
 <b>{busy||file?.name||"Drop a drawing or browse"}</b>
 <small>{file?"Choose another file":"PDF · JPG · PNG · WebP"}</small>{busy&&<progress/>}
 </label>
 {preview&&preview.count>1&&<Picker label="PDF page" value={String(preview.file.page)} choices={Array.from({length:preview.count},(_,i)=>({id:String(i+1),label:"Page "+(i+1)+" of "+preview.count}))} choose={n=>open(file,+n)}/>}
 <small>One page per sheet. The full original stays in this browser and is included in the studio ZIP.</small>
 </div>
 <div className="recStack">
 {d?<><h3>{title}</h3>{feedback&&<div className="feedback">{feedback.changeNote}</div>}{previous?.marks?.filter(m=>!m.resolved).map(m=><small key={m.id}>{previous.label} · {m.author} · {m.body}<Picker label="Resolution" value={replies[m.id]||"Discuss"} choose={x=>reply({...replies,[m.id]:x})} choices={["Addressed","Discuss","Deferred","Unchanged"].map(id=>({id,label:id}))}/></small>)}</>:<>
 <label>Sheet number<input className="control" value={sheet} placeholder="A-102" onChange={e=>number(e.target.value)}/></label>
 <label>Title<input className="control" value={title} placeholder="First floor plan" onChange={e=>name(e.target.value)}/></label>
 <div>Discipline<Picker label="Drawing discipline" choices={disciplines} value={disc} choose={setDisc}/></div>
 <div>Phase<Picker label="Phase" choices={phaseItems(phases)} value={phase} choose={setPhase}/></div></>}
 <label>Revision<input className="control" value={rev} onChange={e=>label(e.target.value)}/></label>
 <label>{d?"What changed?":"Review note"}<textarea className="control" rows={3} value={note} onChange={e=>write(e.target.value)}/></label>
 {error&&<div role="alert">{error} {file&&!preview&&<button className="more" onClick={()=>open(file)}>Retry</button>}</div>}
 <button className="btn primary" aria-busy={!!busy} disabled={!preview||!!busy||!title.trim()||!rev.trim()||!sheet.trim()||!phase||!!d&&!note.trim()} onClick={save}>Save draft</button></div></div></Modal>
}
