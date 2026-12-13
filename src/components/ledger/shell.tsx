import {ControlBook,RequiredText} from "./controls"
import {Picker} from "./picker";
import {PanelLeftClose,PanelLeftOpen} from "lucide-react"
import {photoSource} from "./primitives"
import {Archive, Palette, Toast, useStudioProjects, type Panel} from "./studioTools";
import {ClipboardCheck,BookOpen,Boxes,PanelsTopLeft as RoomsIcon,Search, Library} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { PanelsTopLeft, Layers, MessagesSquare, GitPullRequest, Receipt, Plus, ArrowUpRight, RotateCcw, X, Menu, ChevronRight } from "lucide-react";
import { useState, useRef, useEffect, useLayoutEffect, type ReactNode } from "react";
import { SkipLink, usePageTitle } from "./primitives";
import { ThemeToggle } from "./theme";
import { useLedger } from "@/lib/ledger/store";

const nav = [
  ["/","Studio",Library],["/overview","Overview",PanelsTopLeft],["/drawings","Drawings",Layers],["/reviews","Reviews",ClipboardCheck],["/decisions","Decisions",MessagesSquare],
  ["/changes","Changes",GitPullRequest],["/billing","Fees",Receipt],["/rooms","Rooms",RoomsIcon],["/materials","Materials",Boxes],["/history","Project rewind",RotateCcw],["/handover","Handover",BookOpen]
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
export function StudioShell({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}){
 const [folded,fold]=useState(false)
 useEffect(()=>{try{fold(localStorage.getItem("ledger-fold")==="yes")}catch{}},[])
 function sidebar(state:boolean){fold(state);try{localStorage.setItem("ledger-fold",state?"yes":"no")}catch{}}
 const [book,showBook]=useState(false)
 const path=useRouterState({select:s=>s.location.pathname});
 const projects=useLedger(s=>s.projects),active=useLedger(s=>s.activeProjectId);
 const setProject=useLedger(s=>s.setActiveProject),reset=useLedger(s=>s.reset),create=useLedger(s=>s.createProject);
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
 useLayoutEffect(()=>{
   const index=nav.findIndex(item=>item[0]===path);
   const active=document.querySelector<HTMLElement>(".rail nav .navInk");
   if(!active)return;
   try{
     const prev=Number(sessionStorage.getItem("ledger-nav")??index);
     if(prev!==index&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
       active.animate([{transform:"translateY("+((prev-index)*42)+"px)"},{transform:"translateY(0)"}],{duration:220,easing:"cubic-bezier(.2,.75,.2,1)"});
     }
     sessionStorage.setItem("ledger-nav",String(index))
   }catch{/* Tab storage is optional */}
 },[path]);
 usePageTitle(title,project?.shortName);
 if(!project)return null;
 const close=()=>open(null);
 const home=path==="/"||path==="/studio"; const menu=<>
  {!home&&<><div className="railLabel between">Project<button aria-label="New project" className="icon" onClick={()=>open("add")}><Plus/></button></div>
  <Picker label="Switch project" value={project.id} choices={choices} search
   choose={id=>{setProject(id);window.scrollTo(0,0);close();window.dispatchEvent(new CustomEvent("ledger-notice",{detail:choices.find(p=>p.id===id)?.label}))}}
   footer={<><button type="button" onClick={()=>open("archive")}><Library/>All projects</button><button type="button" onClick={()=>open("add")}><Plus/>New project</button></>}/>
  </>}<nav className="vNav"><span aria-hidden className="navInk" style={{top:42*nav.findIndex(item=>item[0]===path)}}/>{nav.filter(([url])=>!home||url==="/").map(([url,label,Icon])=><Link key={url} to={url} onClick={close} aria-current={path===url?"page":undefined}><Icon/>{url==="/"?"Projects":url==="/drawings"?"Drawing desk":label}</Link>)}</nav>
 {home&&<><button className="navItem" onClick={()=>{close();location.assign("/reviews#studio")}}><MessagesSquare/>Review inbox</button><button className="navItem" onClick={()=>{close();window.dispatchEvent(new Event("activity"))}}><RotateCcw/>Activity</button>
 <div className="projNav">{choices.map(c=><Link key={c.id} to="/overview" onClick={()=>{close();setProject(c.id)}}>{c.image?<img src={photoSource(c.image).replace(".webp","-sm.webp")} alt=""/>:<Library/>}<span>{c.label}</span></Link>)}</div></>}
  <div className="railEnd"><button className="reset" onClick={()=>open("archive")}><Library/>All projects</button><Link to="/meeting" className="reset"><PanelsTopLeft/>Meeting mode</Link>
  <div className="user"><span>{(project.architect||project.firm).split(" ").map(x=>x[0]).join("").slice(0,2)}</span><div>{project.architect||project.firm}<small>{project.architect?project.firm:"Studio"}</small></div></div></div>
 </>;
 return <div className={"studio"+(home?" home4":"")+(folded?" folded":"")}><SkipLink/>
 <aside className="rail"><div className="railTop"><Link to="/"><Logo/></Link><button className="icon" aria-label="Collapse sidebar" onClick={()=>sidebar(true)}><PanelLeftClose/></button></div>{menu}</aside>
 <div className="workspace">
 <header className="bar"><div className="between bound">
 <div className="crumb"><button className="icon railRestore" aria-label="Expand sidebar" onClick={()=>sidebar(false)}><PanelLeftOpen/></button><button className="icon mobileMenu" aria-label="Navigation" onClick={()=>open("menu")}><Menu/></button><Link to="/"><span className="mobLogo"><Logo/></span><span className="firm">{project.firm}</span></Link>{!home&&<><ChevronRight/><span>{project.shortName.split(",")[0]}</span></>}</div>
 <div className="actions"><button className="quick" aria-label="Search Ledger" aria-keyshortcuts="Control+k Meta+k" onClick={()=>open("find")}><Search/><span>Search</span><kbd>Ctrl K</kbd></button><ThemeToggle/>{!home&&<Link className="btn" to="/client/$projectId" params={{projectId:project.id}}>Homeowner <ArrowUpRight/></Link>}</div></div></header>
 <main key={project.id} className="bound page" id="content" tabIndex={-1}>
 {path!=="/drawings"&&path!=="/overview"&&path!=="/"&&path!=="/studio"&&<div className="between heading"><h1>{title}</h1>{action}</div>}
 {children}</main></div>
 <Toast/>{book&&<Modal title="Ledger controls" close={()=>showBook(false)}><ControlBook/></Modal>}
 {panel==="archive"&&<Modal key="archive" wide title="All projects" close={close}><Archive open={open}/></Modal>}
 {panel==="find"&&<Modal key="find" title="Search Ledger" close={close}><Palette open={open}/></Modal>}
 {panel==="menu"&&<Modal title="Ledger" close={close}>{menu}</Modal>}

 {panel==="add"&&<Modal title="New project" close={close}><form noValidate className="stack" onSubmit={e=>{e.preventDefault();if(!e.currentTarget.checkValidity())return;const data=new FormData(e.currentTarget);const get=(key:string)=>String(data.get(key)).trim();create({name:get("project"),clientName:get("client"),location:get("location"),firm:project.firm});close();location.assign("/overview")}}>
 {["Project","Client","Location"].map(label=><RequiredText key={label} label={label} name={label.toLowerCase()}/>)}<button className="btn primary">Create project</button></form></Modal>}
 </div>
}
