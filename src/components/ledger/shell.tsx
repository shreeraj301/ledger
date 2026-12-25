import {ControlBook,RequiredText} from "./controls"
import {Picker} from "./picker";
import {Archive, Palette, Toast, useStudioProjects, type Panel} from "./studioTools";
import {BookOpen,House,Search,Library} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Layers, MessagesSquare, Receipt, Plus, ArrowUpRight, X } from "lucide-react";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { SkipLink, usePageTitle } from "./primitives";
import { ThemeToggle } from "./theme";
import { useLedger } from "@/lib/ledger/store";
import { hasHouse } from "@/lib/house/places";

const nav = [
  ["/","House",House],["/drawings","Drawings",Layers],["/decisions","Decisions",MessagesSquare],["/billing","Fees",Receipt],["/handover","Handover",BookOpen]
] as const;

export function Logo(){
 return <span className="wordmark"><svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M2 6 8 3v21l17 5H13L2 26zM11 5l6-3v18l12 4v4l-18-6zM20 5l6-3v15l4 1v4l-10-3z"/></svg>Ledger</span>
}
export function Modal({title,children,close,wide=false}:{title:string;children:ReactNode;close:()=>void;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!; el.showModal();el.querySelector<HTMLInputElement>(".find input,form input")?.focus();return ()=>el.close()},[])
 return <dialog aria-label={title} ref={ref} className={wide?"wide":title==="Search Ledger"?"finder":title==="Ledger"?"dialogMenu":""} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
  <div className="inside"><div className="between"><h2>{title}</h2><button className="icon" onClick={close} aria-label="Close"><X/></button></div>{children}</div>
 </dialog>
}
export function StudioShell({title,children,action,full=false}:{title:string;children:ReactNode;action?:ReactNode;full?:boolean}){
 const [book,showBook]=useState(false)
 const path=useRouterState({select:s=>s.location.pathname});
 const requests=useLedger(s=>s.requests);
 const projects=useLedger(s=>s.projects),active=useLedger(s=>s.activeProjectId);
 const setProject=useLedger(s=>s.setActiveProject),create=useLedger(s=>s.createProject);
 const project=projects.find(p=>p.id===active)??projects[0];
 const [panel,open]=useState<Panel>(null);
 const choices=useStudioProjects();
 useEffect(()=>{const f=()=>open("add");window.addEventListener("new-project",f);return()=>window.removeEventListener("new-project",f)},[]);
 useEffect(()=>{
   const keys=(e:KeyboardEvent)=>{
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"&&!e.repeat){
       if(document.querySelector("dialog[open]")&&panel!=="find")return;
       e.preventDefault();if(e.altKey){showBook(true);return}open(panel==="find"?null:"find");
     }
   };
   window.addEventListener("keydown",keys);
   return ()=>window.removeEventListener("keydown",keys);
 },[panel]);
 usePageTitle(title,project?.shortName);
 if(!project)return null;
 const close=()=>open(null);
 const at=path==="/overview"?"/":path==="/reviews"||path==="/changes"||path==="/history"?"/decisions":path;
 const waiting=requests.filter(r=>r.projectId===project.id&&r.status==="pending").length;
 return <div className={"studio"+(full?" full":"")}><SkipLink/>
 <header className="top">
  <div className="topLeft"><Link to="/" aria-label="Ledger, the house"><Logo/></Link>
  <Picker label="Switch project" value={project.id} choices={choices} search
   choose={id=>{setProject(id);window.scrollTo(0,0);close();window.dispatchEvent(new CustomEvent("ledger-notice",{detail:choices.find(p=>p.id===id)?.label}))}}
   footer={<><Link to="/projects"><Library/>All projects</Link><button type="button" onClick={()=>open("add")}><Plus/>New project</button></>}/></div>
  <nav className="places" aria-label="Project">{nav.map(([url,label,Icon])=><Link key={url} to={url} aria-current={at===url?"page":undefined}><Icon/><span>{url==="/"&&!hasHouse(project.id)?"Overview":label}</span>{url==="/decisions"&&waiting>0&&<b aria-label={waiting+" waiting"}>{waiting}</b>}</Link>)}</nav>
  <div className="actions"><button className="icon" aria-label="Search Ledger" data-tip="Search" aria-keyshortcuts="Control+k Meta+k" onClick={()=>open("find")}><Search/></button><ThemeToggle/><Link className="btn" to="/client/$projectId" params={{projectId:project.id}}>Homeowner <ArrowUpRight/></Link></div>
 </header>
 <div className="workspace">
 <main key={project.id} className={full?"fullPage":"bound page"} id="content" tabIndex={-1}>
 {!full&&path!=="/drawings"&&path!=="/overview"&&path!=="/"&&path!=="/projects"&&<div className="between heading"><h1>{title}</h1>{action}</div>}
 {children}</main></div>
 <Toast/>{book&&<Modal title="Ledger controls" close={()=>showBook(false)}><ControlBook/></Modal>}
 {panel==="archive"&&<Modal key="archive" wide title="All projects" close={close}><Archive open={open}/></Modal>}
 {panel==="find"&&<Modal key="find" title="Search Ledger" close={close}><Palette open={open}/></Modal>}

 {panel==="add"&&<Modal title="New project" close={close}><form noValidate className="stack" onSubmit={e=>{e.preventDefault();if(!e.currentTarget.checkValidity())return;const data=new FormData(e.currentTarget);const get=(key:string)=>String(data.get(key)).trim();create({name:get("project"),clientName:get("client"),location:get("location"),firm:project.firm});close();location.assign("/overview")}}>
 {["Project","Client","Location"].map(label=><RequiredText key={label} label={label} name={label.toLowerCase()}/>)}<button className="btn primary">Create project</button></form></Modal>}
 </div>
}
