import {library} from "./report"
import {useState} from "react"
import type {Drawing} from "@/lib/ledger/types"
import {asset} from "./assets"
import {StatusMark} from "./primitives"
import {Sheet} from "./sheet"
import {Viewer} from "./drawings"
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
