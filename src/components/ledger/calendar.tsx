import {useState} from "react";
import {CalendarDays,ChevronLeft,ChevronRight} from "lucide-react";
import {Modal} from "./shell";
import {formatDay} from "@/lib/ledger/format";

export function dayKey(iso:string){
  return new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,10)
}

export function Calendar({days,value,select}:{days:string[];value:string;select:(date:string)=>void}){
 const [open,setOpen]=useState(false);
 const months=Array.from(new Set(days.map(day=>day.slice(0,7)))).sort();
 const [month,go]=useState("");
 const current=month||value.slice(0,7)||months.at(-1)||"";
 const index=months.indexOf(current);
 const [year,m]=current.split("-").map(Number);
 const first=new Date(year,m-1,1);
 const count=new Date(year,m,0).getDate();
 function choose(day:string){select(day);setOpen(false)}
 return <>
 <button className="btn dates" disabled={!months.length} onClick={()=>{go(value.slice(0,7));setOpen(true)}}><CalendarDays/>{value?formatDay(value+"T12:00:00+05:30"):"Any date"}</button>
 {open&&<Modal title="Decision date" close={()=>setOpen(false)}>
 <div className="between"><button className="icon" aria-label="Previous month with activity" onClick={()=>go(months[index-1])} disabled={index<=0}><ChevronLeft/></button>
 <strong aria-live="polite">{first.toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</strong>
 <button className="icon" aria-label="Next month with activity" onClick={()=>go(months[index+1])} disabled={index>=months.length-1}><ChevronRight/></button></div>
 <div className="monthGrid">
 {["Mo","Tu","We","Th","Fr","Sa","Su"].map(s=><small key={s}>{s}</small>)}
 {Array.from({length:count},(_,i)=>{
 const day=current+"-"+String(i+1).padStart(2,"0");
 const records=days.filter(d=>d===day).length;
 return <button key={day} style={i===0?{gridColumnStart:(first.getDay()+6)%7+1}:undefined} aria-pressed={day===value} disabled={!records} aria-label={formatDay(day+"T12:00:00+05:30")+", "+records+" records"} onClick={()=>choose(day)}>{i+1}</button>
 })}
 </div>
 <div className="between"><small>Only dates with records are available.</small><button className="btn" onClick={()=>choose("")}>All dates</button></div>
 </Modal>}
 </>
}
