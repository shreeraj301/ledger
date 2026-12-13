import {Menu,MenuTrigger,MenuContent,MenuItem} from "@ui-sdk/react/menu"
import {Ellipsis,Layers,PanelsTopLeft} from "lucide-react"
import {Segments,Select4} from "./parts"
import {LayoutGrid,List,MapPin,ChevronRight,Inbox} from "lucide-react"
import {DateField,indiaToday} from "./date-field"
import {message,Clear} from "./controls"
import {library} from "./report"
import {useState,useEffect} from "react"
import {useNavigate,Link} from "@tanstack/react-router"
import {useLedger} from "@/lib/ledger/store"
import {useProjectData} from "@/lib/ledger/use-project"
import {formatDay,formatWhen,inr} from "@/lib/ledger/format"
import {StudioShell,Modal} from "./shell"
import {Photo,StatusMark} from "./primitives"
import {ArrowUpRight,Pin,Archive,Search,Plus,ArrowRight} from "lucide-react"
import {Sheet} from "./sheet"
import {Viewer} from "./drawings"
import {asset} from "./assets"
import {Exports} from "./records"
import {Picker} from "./picker"
function local<T,>(key:string,initial:T){
 const [v,set]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem("l3-"+key)??"null")??initial}catch{return initial}})
 return [v,(n:T)=>{set(n);try{localStorage.setItem("l3-"+key,JSON.stringify(n))}catch{void message("Storage full. Save a backup before closing.")}}] as const
}
function go(id:string,path="/overview"){useLedger.getState().setActiveProject(id);location.assign(path)}
export function Studio(){
 const navigate=useNavigate()
 const projects=useLedger(s=>s.projects),requests=useLedger(s=>s.requests),ph=useLedger(s=>s.phases),decisions=useLedger(s=>s.decisions)
 const [prefs,set]=local<Record<string,string>>("prefs",{}),[q,search]=useState(""),[filter,show]=useState("Active"),[mode,view]=local("layout","Gallery"),[tab,select]=useState("Reviews")
 const live=projects.filter(p=>prefs[p.id]!=="hidden"),rows=projects.filter(p=>(filter==="Archived")===(prefs[p.id]==="hidden")&&(p.name+p.location+p.clientName).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>Number(prefs[b.id]==="pin")-Number(prefs[a.id]==="pin"))
 const todo=requests.filter(r=>live.some(p=>p.id===r.projectId)&&(r.status==="pending"||r.status==="change_requested"&&!requests.some(x=>x.drawingId&&x.drawingId===r.drawingId&&x.createdAt>r.createdAt))).sort((a,b)=>Number(b.status==="change_requested")-Number(a.status==="change_requested")||b.createdAt.localeCompare(a.createdAt))
 const [undo,recall]=useState<{id:string;prev:string;title:string}|null>(null)
 useEffect(()=>{if(!undo)return;const timer=setTimeout(()=>recall(null),5500);return()=>clearTimeout(timer)},[undo])
 function archive(id:string){set({...prefs,[id]:filter==="Active"?"hidden":""});recall({id,prev:prefs[id]||"",title:filter==="Active"?"Project archived":"Project restored"})}
 const [limit,more]=useState(4)

 const [opened,display]=useState(false)
 const [find,toggleFind]=useState(false)
 useEffect(()=>{function view(e:Event){select(e.type==="inbox"?"Reviews":"Activity");display(true)}
 window.addEventListener("inbox",view);window.addEventListener("activity",view)
 return ()=>{window.removeEventListener("inbox",view);window.removeEventListener("activity",view)}},[])
 return <StudioShell title="Studio">
 <div className="vHead"><h1>Projects <sup>{rows.length}</sup></h1>
 <button className="btn primary" onClick={()=>window.dispatchEvent(new Event("new-project"))}><Plus/>New project</button></div>
 <div className="vTools"><div className="actions">
 <Select4 label="Project status" items={["All projects","Archived"]} value={filter==="Active"?"All projects":filter} set={v=>show(v==="All projects"?"Active":v)}/>
 <button className="vInbox" onClick={()=>{select("Reviews");display(true)}}><Inbox/>Reviews <span>{todo.length}</span></button></div>
 <div className="actions">
 <button aria-label="Filter projects" aria-expanded={find} className="icon" onClick={()=>{toggleFind(!find);search("")}}><Search/></button>
 <Segments label="Display projects" items={[{value:"Gallery",label:<><LayoutGrid/><span className="sr-only">Gallery</span></>},{value:"List",label:<><List/><span className="sr-only">List</span></>}]} value={mode} set={view}/></div></div>
 {find&&<div className="find vFind"><Search/><input autoFocus aria-label="Search projects" placeholder="Project, client or city" value={q} onChange={e=>search(e.target.value)}/>{q&&<Clear reset={()=>search("")}/>}</div>}
 {opened&&<Modal title={tab==="Reviews"?"Review inbox":"Activity"} wide close={()=>display(false)}><div className="queue3"><div className="between"><Segments label="Inbox" items={["Reviews","Activity"]} value={tab} set={select}/></div>
 {tab==="Reviews"?<> {todo.slice(0,limit).map(r=><button key={r.id} className="line3" onClick={()=>go(r.projectId,r.drawingId?"/drawings#"+r.drawingId:"/reviews#"+r.id)}><small>{projects.find(p=>p.id===r.projectId)?.shortName.split(",")[0]}</small><b>{r.title}</b><StatusMark status={r.status} label={r.status==="pending"?"Awaiting review":"Needs revision"}/><ArrowRight/></button>)}
 {!todo.length&&<p>All reviews complete.</p>}{todo.length>4&&<button className="more" onClick={()=>more(limit===4?todo.length:4)}>{limit===4?"View all "+todo.length+" reviews":"Show fewer"}</button>}</>:decisions.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5).map(d=><button key={d.id} className="rowlink" onClick={()=>go(d.projectId,"/decisions#"+d.id)}>{d.title}<small>{d.actor} · {formatDay(d.createdAt)}</small></button>)}</div>
 </Modal>}
 <div className={"folio4 "+mode}>{rows.map(p=>{
 const phase=ph.find(x=>x.projectId===p.id&&x.status==="current")?.name|| (ph.some(x=>x.projectId===p.id)?"Completed":"New project")
 return <article key={p.id}><button className="project4" onClick={()=>{useLedger.getState().setActiveProject(p.id);void navigate({to:"/overview"})}}>
 <div className="portrait4">{p.cover?<Photo src={p.cover} alt="" eager/>:<div className="blank3">{p.name[0]}</div>}</div>
 <div className="caption4"><div><h2>{p.shortName.split(",")[0]}</h2><span>{p.location}</span></div><span className="phase4"><i data-phase={phase}/>{phase}</span></div></button>
 <div className="actions cardMenu">
 {prefs[p.id]==="pin"&&<Pin className="pinned4" size={16}/>}
 <Menu onAction={action=>{
 if(action==="archive")archive(p.id)
 if(action==="pin")set({...prefs,[p.id]:prefs[p.id]==="pin"?"":"pin"})
 if(action==="project"||action==="desk"){useLedger.getState().setActiveProject(p.id);void navigate({to:action==="desk"?"/drawings":"/overview"})}
 }}>
 <MenuTrigger className="icon" aria-label={"Actions for "+p.shortName}><Ellipsis/></MenuTrigger>
 <MenuContent className="menu4" align="end" side="bottom">
 <MenuItem value="project"><PanelsTopLeft/>Overview</MenuItem>
 <MenuItem value="desk"><Layers/>Drawing desk</MenuItem>
 {filter==="Active"&&<MenuItem value="pin"><Pin/>{prefs[p.id]==="pin"?"Unpin":"Pin project"}</MenuItem>}
 <MenuItem value="archive"><Archive/>{filter==="Active"?"Archive":"Restore"}</MenuItem>
 </MenuContent></Menu></div></article>})}</div>
 {!rows.length&&<p className="empty">No matching projects.</p>}{undo&&<div className="recall" role="status">{undo.title}<button onClick={()=>{set({...prefs,[undo.id]:undo.prev});recall(null)}}>Undo</button></div>}<Backup/></StudioShell>
}
function Backup(){
 const [msg,set]=useState(""),[size,measure]=useState("")
 useEffect(()=>{navigator.storage?.estimate?.().then(x=>measure(((x.usage||0)/1048576).toFixed(1)+" MB in browser storage")).catch(()=>{})},[])
 async function save(){
 try{
 set("Preparing files…");await library("fflate","zip.js")
 const raw=localStorage.getItem(useLedger.persist.getOptions().name!)||JSON.stringify({state:(useLedger.persist.getOptions() as any).partialize(useLedger.getState())})
 const pack:Record<string,Uint8Array>={"ledger.json":new TextEncoder().encode(raw)}
 for(const d of useLedger.getState().drawings)for(const v of d.versions)if(v.file)for(const key of [v.image,v.file.key])pack[key]=new Uint8Array(await (await asset(key)).arrayBuffer())
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([(window as any).fflate.zipSync(pack,{level:0})]));a.download="Ledger-studio.zip";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);set("Backup prepared")
 }catch{set("Backup failed. Check the original files and retry.")}}
 async function read(f:File){
 try{
 await library("fflate","zip.js");const files=(window as any).fflate.unzipSync(new Uint8Array(await f.arrayBuffer())),raw=new TextDecoder().decode(files["ledger.json"]),s=JSON.parse(raw).state
 if(!s.projects?.length||!s.projects.some((p:any)=>p.id===s.activeProjectId)||!["projects","phases","drawings","requests","decisions","invoices"].every(k=>Array.isArray(s[k])))throw Error()
 for(const d of s.drawings)for(const v of d.versions)if(v.file&&(!files[v.image]||!files[v.file.key]))throw Error()
 if(!await message("Replacing this studio will overwrite local projects. Save a backup first.","Replace projects"))return
 for(const k of Object.keys(files))if(/^(sheet-)?[a-f0-9]{64}(-\d+)?$/.test(k))await asset(k,new Blob([files[k]],{type:k.startsWith("sheet-")?"image/jpeg":"application/octet-stream"}))
 localStorage.setItem(useLedger.persist.getOptions().name!,JSON.stringify({state:Object.fromEntries(["activeProjectId","projects","phases","drawings","requests","decisions","invoices"].map(k=>[k,s[k]]))}));location.reload()
 }catch{set("Cannot restore. Choose a complete Ledger studio ZIP.")}}
 return <div className="handover between"><small role="status">This browser only · {size} {msg}</small><div className="actions"><button className="btn" aria-busy={msg==="Preparing files."} disabled={msg==="Preparing files."} onClick={save}>Back up studio</button><button className="more" onClick={()=>document.getElementById("restore")?.click()}>Restore backup</button><input id="restore" hidden type="file" accept=".zip" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)read(f)}}/></div></div>
}
export function Reviews(){
 const {id,requests,drawings}=useProjectData(),[picked,set]=useState<string[]>([]),[preview,open]=useState(false),[note,write]=local("brief"+id,""),[filter,choose]=useState("All")
 const drafts=drawings.filter(d=>d.versions[0]?.status==="draft"),selected=drafts.filter(d=>picked.includes(d.id))
 function issue(){
 const group=crypto.randomUUID()
 for(const d of selected){const v=d.versions[0];const rid=useLedger.getState().createRequest({projectId:id,phaseId:d.phaseId,drawingId:d.id,versionId:v.id,kind:"drawing",title:d.sheet+" · "+d.title+" · "+v.label,prompt:[note,v.note].filter(Boolean).join("\n")});useLedger.setState({requests:useLedger.getState().requests.map(r=>r.id===rid?{...r,group}:r)})}
 open(false);set([]);write("");choose("All")
 }
 return <StudioShell title="Reviews" action={<Link className="btn primary" to="/client/$projectId" params={{projectId:id}}>Homeowner view ↗</Link>}>
 <details className="queue3" open={!!drafts.length}><summary>Prepare a review · {drafts.length} drafts</summary>
 {!drafts.length&&<Link to="/drawings" className="more">Add drawings to begin ↗</Link>}
 {drafts.map(d=><label className="feeCheck" key={d.id}><input type="checkbox" checked={picked.includes(d.id)} onChange={()=>set(picked.includes(d.id)?picked.filter(x=>x!==d.id):[...picked,d.id])}/>{d.sheet} · {d.title} · {d.versions[0].label}</label>)}
 {!!selected.length&&<div className="recStack"><label>What should the homeowner check?<textarea className="control" value={note} onChange={e=>write(e.target.value)}/></label><button disabled={!note.trim()} className="btn" onClick={()=>open(true)}>Preview {selected.length} sheets</button></div>}</details>
 {preview&&<Modal title="Review package" close={()=>open(false)}><p>{note}</p>{selected.map(d=><div key={d.id}><Sheet drawing={d} version={d.versions[0]}/><p>{d.title} · {d.versions[0].note}</p></div>)}<p>No additional fee or time. Use Drawings to propose a variation.</p><button className="btn primary" onClick={issue}>Issue for review</button></Modal>}
 {Array.from(new Set(requests.map(x=>(x as any).group).filter(Boolean))).map((g,i)=>{const group=requests.filter(x=>(x as any).group===g);return <div className="feeSplit" key={g}>Review package {i+1} · {group.filter(x=>x.status!=="pending").length} of {group.length} answered · {group.filter(x=>x.status==="approved").length} approved</div>})}
 <div className="actions"><Picker label="Review status" value={filter} choose={choose} choices={["All","pending","approved","change_requested"].map(id=>({id,label:id.replace("_"," ")}))}/></div>
 {requests.filter(r=>filter==="All"||filter===r.status).map(r=><section className="invoice" key={r.id} id={r.id}><div className="between"><small>{formatDay(r.createdAt)}</small><StatusMark status={r.status} label={r.comment&&r.status==="pending"?"In discussion":undefined}/></div><h3>{r.title}</h3><p>{r.prompt}</p>{r.comment&&<p>Question · {r.comment}</p>}{r.changeNote&&<p>{r.changeNote}</p>}<div className="actions"><Link className="more" to="/approve/$requestId" params={{requestId:r.id}}>Open review ↗</Link>{r.drawingId&&<Link to="/drawings" className="more" hash={r.drawingId}>Drawing ↗</Link>}</div></section>)}</StudioShell>
}
export function Rewind(){
 const {requests,drawings,decisions}=useProjectData(),[date,set]=useState(indiaToday)
 const past=(x?:string)=>!!x&&new Date(x)<=new Date(date+"T23:59:59+05:30")
 const approved=requests.filter(r=>r.status==="approved"&&past(r.decidedAt))
 return <StudioShell title="Project rewind"><DateField label="End of day · India" value={date} select={set} max={indiaToday()}/><div className="feeSplit"><span>{approved.length} approvals</span><span>{requests.filter(r=>past(r.createdAt)&&!past(r.decidedAt)).length} awaiting review</span><span>{inr(approved.reduce((a,r)=>a+(r.feeImpact||0),0))} agreed extras</span></div>
 <h2>Approved drawings</h2>{drawings.map(d=>{const r=approved.filter(r=>r.drawingId===d.id).sort((a,b)=>Date.parse(b.decidedAt!)-Date.parse(a.decidedAt!))[0];return r&&<Link key={d.id} to="/approve/$requestId" params={{requestId:r.id}} className="rowlink">{d.sheet} · {r.title}<ArrowUpRight/></Link>})}
 <h2 className="recent">Recorded events</h2><small>Based on dated entries only. Earlier activity may be incomplete.</small>{[...requests.filter(r=>past(r.createdAt)).map(r=>({at:r.createdAt,title:"Issued · "+r.title})),...decisions.filter(d=>past(d.createdAt)&&d.status!=="pending").map(d=>({at:d.createdAt,title:d.actor+" · "+d.body}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).map((x,i)=><p className="invoice" key={i}><small>{formatWhen(x.at)}</small><br/>{x.title}</p>)}</StudioShell>
}
export function Meeting(){
 const {project:p,id,drawings,phases,requests}=useProjectData(),[note,set]=local("minutes"+id,""),[sheet,pick]=useState(drawings[0]?.id),[open,view]=useState(false)
 const d=drawings.find(x=>x.id===sheet)
 return <StudioShell title="Meeting mode"><div className="uploadGrid"><div>{d&&<><Picker label="Present drawing" choices={drawings.map(x=>({id:x.id,label:x.sheet+" · "+x.title}))} value={sheet} choose={pick}/><button className="sheetButton" onClick={()=>view(true)}><Sheet drawing={d} version={d.versions[0]}/></button>{open&&<Viewer d={d} initial="Sheet" version={d.versions[0]} close={()=>view(false)}/>}</>}</div><div className="recStack"><h2>{p?.shortName}</h2>{requests.filter(r=>r.status==="pending").map(r=><small key={r.id}>Open · {r.title}</small>)}<label>Meeting minutes<textarea className="control" rows={8} value={note} onChange={e=>set(e.target.value)}/></label><button className="btn primary" disabled={!note.trim()} onClick={()=>{const s=useLedger.getState();useLedger.setState({decisions:[{id:crypto.randomUUID(),actor:p?.architect||p!.firm,actorRole:"architect",projectId:id,phaseId:d?.phaseId||phases[0].id,drawingId:d?.id,createdAt:new Date().toISOString(),source:"meeting",title:"Meeting · "+(d?.title||p!.name),status:"noted",body:note},...s.decisions]});set("");location.assign("/decisions")}}>Record minutes</button><Exports/></div></div></StudioShell>
}
