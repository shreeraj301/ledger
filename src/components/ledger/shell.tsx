import { Link, useRouterState } from "@tanstack/react-router";
import { PanelsTopLeft, Layers, MessagesSquare, GitPullRequest, Receipt, Plus, ArrowUpRight, ChevronsUpDown, RotateCcw, X, Menu, ChevronRight } from "lucide-react";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { SkipLink, usePageTitle } from "./primitives";
import { ThemeToggle } from "./theme";
import { useLedger } from "@/lib/ledger/store";

const nav = [
  ["/","Overview",PanelsTopLeft],["/drawings","Drawings",Layers],["/decisions","Decisions",MessagesSquare],
  ["/changes","Changes",GitPullRequest],["/billing","Billing",Receipt]
] as const;

export function Logo(){
 return <span className="wordmark"><svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M2 6 8 3v21l17 5H13L2 26zM11 5l6-3v18l12 4v4l-18-6zM20 5l6-3v15l4 1v4l-10-3z"/></svg>Ledger</span>
}
export function Modal({title,children,close,wide=false}:{title:string;children:ReactNode;close:()=>void;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!; el.showModal();return ()=>el.close()},[])
 return <dialog aria-label={title} ref={ref} className={wide?"wide":""} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className="inside"><div className="between"><h2>{title}</h2><button className="icon" onClick={close} aria-label="Close"><X/></button></div>{children}</div>
 </dialog>
}
export function StudioShell({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}){
 const path=useRouterState({select:s=>s.location.pathname});
 const projects=useLedger(s=>s.projects),active=useLedger(s=>s.activeProjectId);
 const setProject=useLedger(s=>s.setActiveProject),reset=useLedger(s=>s.reset),create=useLedger(s=>s.createProject);
 const project=projects.find(p=>p.id===active)??projects[0];
 const [panel,open]=useState<"add"|"reset"|"menu"|null>(null);
 usePageTitle(title,project?.shortName);
 if(!project)return null;
 const close=()=>open(null);
 const menu=<>
  <div className="railLabel between">Project<button aria-label="New project" title="New project" className="icon" onClick={()=>open("add")}><Plus/></button></div>
  <label className="picker"><span>{project.shortName.split(",")[0]}</span><ChevronsUpDown/>
   <select aria-label="Switch project" value={project.id} onChange={e=>{setProject(e.target.value);window.scrollTo(0,0);close()}}>{projects.map(p=><option key={p.id} value={p.id}>{p.shortName}</option>)}</select>
  </label>
  <nav>{nav.map(([url,label,Icon])=><Link key={url} to={url} onClick={close} aria-current={path===url?"page":undefined}><Icon/>{label}</Link>)}</nav>
  <div className="railEnd"><button className="reset" onClick={()=>open("reset")}><RotateCcw/>Reset demo</button>
  <div className="user"><span>{(project.architect||project.firm).split(" ").map(x=>x[0]).join("").slice(0,2)}</span><div>{project.architect||project.firm}<small>{project.architect?project.firm:"Studio"}</small></div></div></div>
 </>;
 return <div className="studio"><SkipLink/>
 <aside className="rail"><Link to="/"><Logo/></Link>{menu}</aside>
 <div className="workspace">
 <header className="bar"><div className="between bound">
 <div className="crumb"><button className="icon mobileMenu" aria-label="Navigation" onClick={()=>open("menu")}><Menu/></button><Link to="/">{project.firm}</Link><ChevronRight/><span>{title}</span></div>
 <div className="actions"><ThemeToggle/><Link className="btn" to="/client/$projectId" params={{projectId:project.id}}>Client view <ArrowUpRight/></Link></div></div></header>
 <main className="bound page" id="content" tabIndex={-1}>
 {path!=="/"&&<div className="between heading"><h1>{title}</h1>{action}</div>}
 {children}</main></div>
 {panel==="menu"&&<Modal title="Ledger" close={close}>{menu}</Modal>}
 {panel==="reset"&&<Modal title="Reset demo?" close={close}><p>This restores the sample projects and removes your local edits and new projects.</p><div className="actions"><button className="btn" onClick={close}>Cancel</button><button className="btn primary" onClick={()=>{reset();close()}}>Reset demo</button></div></Modal>}
 {panel==="add"&&<Modal title="New project" close={close}><form className="stack" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);const get=(key:string)=>String(data.get(key)).trim();create({name:get("project"),clientName:get("client"),location:get("location"),firm:project.firm});close()}}>
 {["Project","Client","Location"].map(label=><label key={label}>{label}<input name={label.toLowerCase()} required pattern={".*\\S.*"} className="control"/></label>)}<button className="btn primary">Create project</button></form></Modal>}
 </div>
}
