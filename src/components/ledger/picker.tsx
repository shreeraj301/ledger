import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref, type ReactNode } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Photo } from "./primitives";
import type { Phase } from "@/lib/ledger/types";

export type Choice = {id:string; label:string; detail?:string; image?:string; mark?:string; initials?:string; tone?:string};
export const phaseItems = (phases:Phase[]) => phases.map(p=>({
  id:p.id,label:p.name,mark:String(p.order).padStart(2,"0"),
  detail:p.status==="current"?"In progress":p.status==="completed"?"Complete":"Upcoming"
}));

export function Picker({label,id,value,choices,choose,placeholder,buttonRef,invalid,footer,search=false}:{
  label:string;id?:string;value:string;choices:Choice[];choose:(value:string)=>void;
  placeholder?:string;buttonRef?:Ref<HTMLButtonElement>;invalid?:boolean;footer?:ReactNode;search?:boolean
}){
  const uuid=useId(), listId="items-"+uuid;
  const root=useRef<HTMLDivElement>(null), box=useRef<HTMLDivElement>(null);
  const [open,setOpen]=useState(false), [query,setQuery]=useState(""), [cursor,setCursor]=useState(0);
  const buffer=useRef({time:0,word:""});
  const current=choices.find(c=>c.id===value);
  const matches=choices.filter(c=>(c.label+" "+(c.detail||"")).toLowerCase().includes(query.toLowerCase().trim()));
  const active=matches[cursor];
  const trigger=()=>root.current?.querySelector("button");
  function dismiss(focus=true){
    if(focus)trigger()?.focus({preventScroll:true});
    setOpen(false);
  }
  function show(){
    setCursor(Math.max(0,choices.findIndex(c=>c.id===value)));
    setQuery(""); setOpen(true);
  }
  function accept(id:string){dismiss();choose(id)}
  useLayoutEffect(()=>{
    const panel=box.current;
    if(!open||!panel)return;
    const button=trigger()!;
    function place(){
      const rect=button.getBoundingClientRect(),el=box.current!;
      const w=window.innerWidth, h=window.visualViewport?.height??window.innerHeight;
      const width=Math.min(w-24,Math.max(search?336:240,rect.width));
      const flip=rect.bottom+Math.min(360,el.scrollHeight+24)>h&&rect.top>h-rect.bottom;
      Object.assign(el.style,w<=600?{left:"8px",right:"8px",top:"auto",bottom:Math.max(8,innerHeight-h+8)+"px",width:"auto",maxHeight:h-24+"px",transformOrigin:"bottom"}:{
        width:width+"px",left:Math.max(12,Math.min(w-width-12,rect.left))+"px",
        top:flip?"auto":rect.bottom+6+"px",bottom:flip?innerHeight-rect.top+6+"px":"auto",
        maxHeight:Math.max(120,(flip?rect.top:h-rect.bottom)-20)+"px",transformOrigin:flip?"bottom":"top"
      });
    }
    panel.showPopover?.(); place();
    panel.querySelector<HTMLElement>(search?"input":"[role=listbox]")?.focus({preventScroll:true});
    function outside(e:Event){if(!root.current?.contains(e.target as Node))setOpen(false)}
    function scroll(e:Event){if(!panel?.contains(e.target as Node))place()}
    document.addEventListener("pointerdown",outside,true);
    document.addEventListener("focusin",outside,true);
    window.addEventListener("resize",place);
    window.visualViewport?.addEventListener("resize",place);
    window.addEventListener("scroll",scroll,true);
    return ()=>{
      document.removeEventListener("pointerdown",outside,true);
      document.removeEventListener("focusin",outside,true);
      window.removeEventListener("resize",place);
      window.visualViewport?.removeEventListener("resize",place);
      window.removeEventListener("scroll",scroll,true);
    }
  },[open,search]);
  useLayoutEffect(()=>{
    if(open)box.current?.querySelector(".pointed")?.scrollIntoView({block:"nearest"});
  },[open,cursor,query]);
  function keys(e:KeyboardEvent){
    const n=matches.length;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();dismiss();return}
    if(!n||e.target instanceof HTMLButtonElement)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      setCursor((cursor+(e.key==="ArrowDown"?1:-1)+n)%n)
    }else if(e.key==="Enter"||(!search&&e.key===" ")){if(active)accept(active.id)}
    else if(!search&&e.key==="Home")setCursor(0);
    else if(!search&&e.key==="End")setCursor(n-1);
    else if(!search&&e.key.length===1&&!e.metaKey&&!e.ctrlKey){
      const time=Date.now(),word=(time-buffer.current.time>600?"":buffer.current.word)+e.key.toLowerCase();
      buffer.current={time,word};
      const index=matches.findIndex(c=>c.label.toLowerCase().startsWith(word));
      if(index>=0)setCursor(index)
    }else return;
    e.preventDefault();
  }
  const activeId=active?listId+"-"+cursor:undefined;
  return <div className={"pick "+(search?"projectPick":"")} ref={root}>
    <button type="button" className="pickTrigger" ref={buttonRef} aria-haspopup="listbox" aria-expanded={open}
      id={id} aria-label={label+", "+(current?.label||placeholder||"Choose")} aria-controls={open?listId:undefined}
      aria-invalid={invalid} aria-describedby={invalid?id+"-error":undefined}
      onClick={()=>open?dismiss():show()} onKeyDown={e=>{if(["ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();show()}}}>
      {current?.image&&<Photo src={current.image} alt=""/>}
      {current?.tone&&<i className={"status "+current.tone}/>}
      <span>{current?.label??placeholder??label}</span><ChevronDown/>
    </button>
    {open&&<div ref={box} className="pop" popover="manual" onKeyDown={keys}>
      <div className="popTitle">{label}<button className="icon" type="button" aria-label="Close menu" onClick={()=>dismiss()}><X/></button></div>
      {search&&<div className="find"><Search/><input value={query} role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={activeId} placeholder="Find a project" aria-label="Find a project" onChange={e=>{setQuery(e.target.value);setCursor(0)}}/>{query&&<button type="button" className="icon clearField" aria-label="Clear search" onClick={()=>{setQuery("");setCursor(0);box.current?.querySelector("input")?.focus()}}><X/></button>}</div>}
      <div className="options" role="listbox" aria-label={label} id={listId} tabIndex={search?-1:0} aria-activedescendant={activeId}>
        {matches.map((c,i)=><div key={c.id} role="option" id={listId+"-"+i} aria-selected={value===c.id}
          className={cursor===i?"pointed":""} onMouseMove={()=>setCursor(i)} onClick={()=>accept(c.id)}>
          {c.image&&<Photo src={c.image} alt=""/>}
          {c.initials&&<b className="avatar">{c.initials}</b>}{c.mark&&<span className="ordinal">{c.mark}</span>}
          {c.tone&&<i className={"status "+c.tone}/>}
          <span>{c.label}{c.detail&&<small>{c.detail}</small>}</span>{c.id===value&&<Check/>}
        </div>)}
      </div>
      {!matches.length&&<small role="status">No matches</small>}
      {footer&&<div className="popEnd" onClick={()=>dismiss(false)}>{footer}</div>}
    </div>}
  </div>
}
