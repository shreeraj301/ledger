import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { formatDay } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import type {Drawing,DrawingVersion} from "@/lib/ledger/types";
import { RequestComposer, SentNote } from "./composer";
import { Photo, CopyLink, OpenClient, StatusMark } from "./primitives";
import { StudioShell, Modal } from "./shell";
import { Maximize2, Minus, Plus } from "lucide-react";

export function Sheet({drawing:d,version:v}:{drawing:Drawing;version:DrawingVersion}){
 const b=v.label==="Rev B",plan=d.sheet==="A-101", stair=d.sheet==="A-301",kitchen=d.sheet==="ID-04";
 return <svg className="sheet" viewBox="0 0 480 300" role="img" aria-label={d.title+" "+v.label+" illustrative sketch"}>
 <defs><pattern id={"hatch"+v.id} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" stroke="#bab6a7" strokeWidth=".6"/></pattern></defs>
 <g fill="none" stroke="#43453d" strokeWidth="1">
 <path d="M12 12H468V288H12ZM12 256H468M350 256V288M417 256V288"/>
 <path stroke="#adafa5" strokeDasharray="5 3" d="M44 54H439M44 222H439M71 28V240M406 28V240M222 28V240"/>
 <path strokeWidth=".6" d="M60 38H419M54 48V228M50 58l8-8m-8 176 8-8M67 42l8-8m143 8 8-8m176 8 8-8"/>
 {plan?<><path strokeWidth="5" d="M71 54H406V222H71ZM170 54V108H71M170 222V168H71M290 54V109H345V54M290 222V170H406M170 108h25m60 0h35M170 168h25m60 0h35"/>
 <rect x="193" y="108" width="63" height="60" fill={"url(#hatch"+v.id+")"}/>
 <path d="M170 108v27a27 27 0 0 0 27-27M290 170v-27a27 27 0 0 0-27 27M90 70h50v30H90zM90 77h50M90 180h50v30H90zM90 188h50M204 66h47v22h-47z"/>
 {b&&<><circle cx="224" cy="139" r="19"/><circle cx="221" cy="137" r="15"/></>}
 <g transform={b?"translate(350 118)":"translate(76 114)"}>{Array.from({length:10},(_,i)=><rect key={i} x={i*5} width="5" height="42"/>)}</g></>:stair?<><path strokeWidth="3" d="M68 222H406M78 180L328 43H401M328 43V84M78 180V220"/>
 {Array.from({length:14},(_,i)=><path key={i} d={"M"+(78+18*i)+" "+(215-i*10)+"h22v3h-22z m3-35v35"}/>)}
 <path d="M75 225 330 86H405V96H330L98 225" fill={"url(#hatch"+v.id+")"}/></>:<>
 <path strokeWidth="3" d="M71 222V92H406V222ZM71 92H406V82H71ZM44 223H437"/>
 {Array.from({length:d.sheet==="A-201"?9:6},(_,i)=><rect key={i} x={80+i*(d.sheet==="A-201"?36:54)} y="103" width={d.sheet==="A-201"?35:53} height="110" fill={i%3===0?"url(#hatch"+v.id+")":"none"}/>)}
 {kitchen?<><rect x="134" y="136" width="216" height="38" fill={b?"url(#hatch"+v.id+")":"#fff"}/><rect x="105" y="174" width={b?270:180} height="48" fill="#faf9f3"/><path d="M105 179h180m-88-5v-14q8-10 16 0v4"/></>:d.sheet==="A-201"?<path d="M52 82H426V74H52ZM222 74V54H406V74M63 230H416M140 102v116M314 102v116"/>:<><rect x="154" y="136" width="170" height="86" fill="#fbfaf6"/><path d={d.sheet==="ID-02"?"M176 144h125v64H176z":"M162 177h153v44H162zM178 163h52v14h-52zM247 163h52v14h-52z"}/></>}</>}
 </g><g fill="#363832" fontFamily="monospace" fontSize="10"><text x="22" y="270">{d.title.toUpperCase()}</text><text x="22" y="282" fontSize="8">ILLUSTRATION / NOT FOR CONSTRUCTION</text><text x="365" y="276">{d.sheet}</text><text x="427" y="276">{v.label}</text></g></svg>
}
function RegisterRow({d}:{d:Drawing}){
 const {requests,phases}=useProjectData(d.projectId);
 const versions=[...d.versions].sort((a,b)=>b.uploadedAt.localeCompare(a.uploadedAt));
 const [index,pick]=useState(0),[view,setView]=useState(""),[zoom,scale]=useState(1),[asking,ask]=useState(false),[sent,setSent]=useState("");
 const v=versions[index],approved=versions.find(a=>a.status==="latest_approved");
 if(!v)return null;
 const pending=requests.find(r=>r.versionId===v.id&&r.status==="pending");
 const close=()=>{setView("");scale(1)};
 return <article className="drawing" id={d.id}>
 <button className="previewSheet" aria-label={"Enlarge "+d.title} onClick={()=>setView("Sheet")}><Sheet drawing={d} version={v}/><Maximize2/></button>
 <div><div className="between"><small className="kicker">{d.sheet} · {phases.find(p=>p.id===d.phaseId)?.name}</small><StatusMark status={v.status}/></div>
 <h2>{d.title}</h2>
 <div className="actions revisions">{versions.map((item,i)=><button key={item.id} disabled={asking} aria-pressed={i===index} onClick={()=>{pick(i);setSent("")}}>{item.label}</button>)}<small>{formatDay(v.uploadedAt)}</small></div>
 <p>{v.note}</p>
 {approved&&approved!==v&&<p>Latest approved · {approved.label}</p>}
 <div className="actions">
 {pending?<><CopyLink requestId={pending.id}/><OpenClient requestId={pending.id}/></>:v.status!=="superseded"&&v.status!=="latest_approved"&&!asking&&<button className="btn primary" onClick={()=>ask(true)}>Request approval</button>}
 <button className="more" onClick={()=>setView("Photo")}>Photo reference</button>
 {versions.length>1&&<button className="more" onClick={()=>setView("Compare")}>Compare revisions</button>}</div>
 {asking&&<RequestComposer projectId={d.projectId} phaseId={d.phaseId} drawingId={d.id} versionId={v.id} kind="drawing" image={v.image} initialTitle={d.title+", "+v.label} initialPrompt={v.note} onCancel={()=>ask(false)} onDone={id=>{ask(false);setSent(id)}}/>}
 {sent&&<SentNote requestId={sent}/>}</div>
 {view&&<Modal wide title={d.sheet+" · "+d.title} close={close}><div className="between"><div className="actions revisions">{["Sheet","Photo",...(versions.length>1?["Compare"]:[])].map(mode=><button key={mode} onClick={()=>setView(mode)} aria-pressed={mode===view}>{mode}</button>)}</div>
 <div className="actions"><button className="icon" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>scale(zoom-.5)}><Minus/></button><button className="icon" aria-label="Zoom in" disabled={zoom>=3} onClick={()=>scale(zoom+.5)}><Plus/></button></div></div>
 <div className="pan"><div style={{width:zoom*100+"%"}} className={view==="Compare"?"compare":""}>{(view==="Compare"?versions:[v]).map(item=><figure key={item.id}>{view==="Photo"?<Photo src={item.image} alt={item.note} sizes="100vw" eager/>:<Sheet drawing={d} version={item}/>}<figcaption>{item.label} · {item.note}<StatusMark status={item.status}/></figcaption></figure>)}</div></div></Modal>}
 </article>
}
export function DrawingsPage(){
 const {drawings}=useProjectData();
 const hash=useRouterState({select:s=>s.location.hash.replace(/^#/,"")});
 useEffect(()=>{if(hash)document.getElementById(hash)?.scrollIntoView()},[hash]);
 return <StudioShell title="Drawings"><small>Illustrative sheets · Open a sheet to inspect the sketch or see its photo reference.</small>
 {drawings.map(d=><RegisterRow key={d.id} d={d}/>)}{!drawings.length&&<p className="empty">No sheets issued yet.</p>}</StudioShell>
}
