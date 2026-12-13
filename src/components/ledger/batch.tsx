import {library} from "./report"
import {useState} from "react"
import {useProjectData} from "@/lib/ledger/use-project"
import {useLedger} from "@/lib/ledger/store"
import type {Drawing} from "@/lib/ledger/types"
import {raster,asset,photos} from "./assets"
import {Picker,phaseItems} from "./picker"
import {Modal} from "./shell"
import {StatusMark} from "./primitives"
import {Sheet} from "./sheet"
import {Viewer} from "./drawings"
export function Batch({close}:{close:()=>void}){
 const {id,drawings,phases}=useProjectData()
 const [rows,set]=useState<{f:File,p:Awaited<ReturnType<typeof raster>>,sheet:string,title:string}[]>([]),[busy,wait]=useState(""),[err,warn]=useState(""),[phase,choose]=useState(phases.find(x=>x.status==="current")?.id||phases[0].id)
 async function read(files:File[]){
  warn("");const next=[...rows]
  try{for(const f of files){let count=1;for(let page=1;page<=count;page++){
   wait(f.name+" · "+page+" / "+count)
   const p=await raster(f,page);count=p.count
   next.push({f,p,sheet:"A-"+(101+drawings.length+next.length),title:f.name.replace(/\.[^.]+$/,"")+(count>1?" · "+page:"")})
  }}}catch{warn("One file could not be read. Check the pages and retry.")}
  set(next);wait("")
 }
 async function save(){
 const ids=new Set(drawings.map(x=>x.sheet.toUpperCase())),keys=new Set(drawings.flatMap(d=>d.versions.map(v=>v.image)))
 const added:Drawing[]=[]
 try{for(const {f,p,sheet,title} of rows){
  const image="sheet-"+p.file.key+"-"+p.file.page,code=sheet.trim().toUpperCase()
  if(!code||!title.trim()||ids.has(code)||keys.has(image))throw Error("Check "+sheet+" for a duplicate page, sheet number or missing title.")
  ids.add(code);keys.add(image);wait("Saving "+code)
  await asset(p.file.key,f);await asset(image,p.blob);photos()[image]=URL.createObjectURL(p.blob)
  added.push({projectId:id,id:crypto.randomUUID(),sheet:code,title:title.trim(),phaseId:phase,versions:[{id:crypto.randomUUID(),image,file:p.file,note:"",status:"draft",uploadedAt:new Date().toISOString(),label:"Rev A"}]})
 }
 useLedger.setState({drawings:[...added,...useLedger.getState().drawings]});close()
 }catch(e){warn(String(e));wait("")}
 }
 return <Modal title="Import drawing set" close={close} wide><div className="recStack">
 <label className="dropFile batchFiles"><input type="file" multiple disabled={!!busy} accept="application/pdf,image/png,image/webp,image/jpeg" onChange={e=>{read(Array.from(e.target.files||[]));e.target.value=""}}/><b>{busy||"Drop drawings here or choose files"}</b><small>PDF · JPG · PNG · WebP</small>{busy&&<progress/>}</label>
 <small>Keep the pages you need. Original files, including omitted pages, stay in your studio archive.</small>
 <Picker label="Phase" choices={phaseItems(phases)} choose={choose} value={phase}/>
 {rows.map((r,i)=><div className="actions" key={r.p.src}><img width="100" src={r.p.src} alt={"Page "+r.p.file.page}/>{(["sheet","title"] as const).map(k=><label key={k}>{k==="sheet"?"Sheet":"Title"}<input className="control" value={r[k]} onChange={e=>set(rows.map(x=>x===r?{...x,[k]:e.target.value}:x))}/></label>)}<button disabled={!!busy} className="more" onClick={()=>set(rows.filter(x=>x!==r))}>Remove</button></div>)}
 <small role="status">{busy||err}</small><button className="btn primary" aria-busy={!!busy} disabled={!!busy||!rows.length} onClick={save}>Save {rows.length} drafts</button></div></Modal>
}
export function Register({rows,details}:{rows:Drawing[];details:(id:string)=>void}){
 const [ids,set]=useState<string[]>([]),[active,pick]=useState(""),[error,warn]=useState("")
 const selected=rows.filter(d=>ids.includes(d.id)),drawing=rows.find(d=>d.id===active)
 async function download(){
 try{
 await library('fflate','zip.js');const files:Record<string,Uint8Array>={}
 for(const [i,d] of selected.entries()){
 const v=d.versions[0],key=(i+1)+"-"+d.sheet.replace(/[^a-zA-Z0-9-]/g,"_")
 if(v.file)files[key+"-"+v.file.name.replace(/[^a-zA-Z0-9.-]/g,"_")]=new Uint8Array(await (await asset(v.file.key)).arrayBuffer())
 else files[key+".svg"]=new TextEncoder().encode(new XMLSerializer().serializeToString(document.getElementById("art-"+d.id)!.querySelector("svg")!))
 }
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([(window as any).fflate.zipSync(files,{level:0})]));a.download="Drawing-set.zip";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{warn("Check that the original files are available and retry.")}}
 return <><div className="actions"><button className="more" onClick={()=>set(selected.length===rows.length?[]:rows.map(d=>d.id))}>{selected.length===rows.length?"Clear selection":"Select all"}</button>{!!selected.length&&<button className="btn" onClick={download}>Download originals ({selected.length})</button>}{error}</div><div className="register3">
 {rows.map(d=>{const v=d.versions[0];return <div key={d.id}><input type="checkbox" aria-label={"Select "+d.sheet} checked={ids.includes(d.id)} onChange={()=>set(ids.includes(d.id)?ids.filter(x=>x!==d.id):[...ids,d.id])}/><b>{d.sheet}</b><button onClick={()=>pick(d.id)}>{d.title}</button><small>{v.label}</small><StatusMark status={v.status}/><button className="more" onClick={()=>details(d.id)}>Details ↗</button></div>})}</div>
 <div hidden>{selected.map(d=><div key={d.id} id={"art-"+d.id}><Sheet drawing={d} version={d.versions[0]}/></div>)}</div>
 {drawing&&<Viewer d={drawing} version={drawing.versions[0]} initial="Sheet" close={()=>pick("")}/>}</>
}
