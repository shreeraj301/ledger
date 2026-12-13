import {useRef,useState,useEffect,useId,useLayoutEffect} from "react"
import {CalendarDays,ChevronLeft,ChevronRight,X} from "lucide-react"
import {Picker} from "./picker"

export function indiaToday(){return new Date(Date.now()+19800000).toISOString().slice(0,10)}
const pad=(n:number)=>String(n).padStart(2,"0")
const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString("en-IN",{month:"long"}))
const fmt=(s:string)=>s?new Date(s+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"Any date"
const iso=(d:Date)=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())
type Props={label:string,value:string,select:(s:string)=>void,min?:string,max?:string,days?:string[]}
export function DateField(props:Props){
 const [open,set]=useState(false),id=useId(),trigger=useRef<HTMLButtonElement>(null)
 const prior=useRef(false)
 useLayoutEffect(()=>{if(prior.current&&!open)trigger.current?.focus({preventScroll:true});prior.current=open},[open])
 return <div className="ledgerDate">
 {!props.days&&<span id={id}>{props.label}</span>}
 <button ref={trigger} type="button" className="btn dates" aria-label={props.label+", "+fmt(props.value)} aria-haspopup="dialog" aria-expanded={open} disabled={props.days?.length===0} onClick={()=>set(true)}>
 <CalendarDays/><span>{fmt(props.value)}</span></button>
 {open&&<DatePanel {...props} close={()=>set(false)}/>}</div>
}
function DatePanel({label,value,select,days,close,min="0001-01-01",max="9999-12-31"}:Props&{close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),today=indiaToday()
 const valid=(s:string)=>s>=min&&s<=max&&(!days||days.includes(s))
 const dates=days?[...new Set(days)].sort():null
 const start=value||dates?.at(-1)||(today>max?max:today<min?min:today)
 const [cursor,move]=useState(start),[raw,type]=useState(""),[error,warn]=useState("")
 const [y,m,d]=cursor.split("-").map(Number),month=cursor.slice(0,7)
 const first=new Date(y,m-1,1),count=new Date(y,m,0).getDate()
 const from=Number((dates?.[0]||min).slice(0,4)),to=Number((dates?.at(-1)||max).slice(0,4))
 const lo=Math.max(from,y-100),hi=Math.min(to,y+15)
 const possible=(key:string)=>dates?dates.some(v=>v.startsWith(key)):key>=min.slice(0,7)&&key<=max.slice(0,7)
 const options=(year:number)=>months.map((label,i)=>({id:year+"-"+pad(i+1),label})).filter(x=>possible(x.id))
 function change(key:string){
 const [yr,mo]=key.split("-").map(Number)
 const next=key+"-"+pad(Math.min(d,new Date(yr,mo,0).getDate()))
 move(valid(next)?next:dates?.find(x=>x.startsWith(key))|| (next<min?min:max))
 type("");warn("")
 }
 function adjacent(step:number){
 if(dates){const list=[...new Set(dates.map(x=>x.slice(0,7)))];return list[list.indexOf(month)+step]}
 return iso(new Date(y,m-1+step,1)).slice(0,7)
 }
 function choose(s:string){select(s);close()}
 useEffect(()=>{const el=ref.current!;el.showModal();el.querySelector<HTMLButtonElement>('[data-cursor=true]')?.focus();return ()=>el.close()},[])
 const keyFocus=useRef(false)
 useLayoutEffect(()=>{if(keyFocus.current)ref.current?.querySelector<HTMLButtonElement>('[data-cursor=true]')?.focus();keyFocus.current=false})
 function arrows(e:React.KeyboardEvent){
 const step=({ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7} as Record<string,number>)[e.key]
 if(!step&&!["PageDown","PageUp","Home","End"].includes(e.key))return
 e.preventDefault()
 const n=iso(new Date(y,m-1,d+(step||0)))
 if(step){
 const next=dates?(step>0?dates.find(x=>x>=n):dates.slice().reverse().find(x=>x<=n)):n
 if(next&&valid(next)){move(next);type("");warn("")}
 }else if(e.key==="Home"||e.key==="End"){
 const keys=Array.from({length:count},(_,i)=>month+"-"+pad(i+1)).filter(valid)
 move(e.key==="Home"?keys[0]:keys[keys.length-1])
 }else{const key=adjacent(e.key==="PageDown"?1:-1);if(key&&possible(key))change(key)}
 keyFocus.current=true;queueMicrotask(()=>{keyFocus.current=false})
 }
 const prev=adjacent(-1),next=adjacent(1)
 function apply(){
 const a=raw.trim().match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/)
 const s=a?a[3]+"-"+pad(+a[2])+"-"+pad(+a[1]):""
 if(!s||iso(new Date(s+"T12:00:00"))!==s)return warn("Enter a valid date as DD/MM/YYYY.")
 if(!valid(s))return warn(days?"No decisions on this date.":s>max?"Choose "+fmt(max)+" or earlier.":"Choose "+fmt(min)+" or later.")
 choose(s)
 }
 return <dialog className="datePanel" ref={ref} aria-label={label} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="dateInner">
 <div className="between"><h2>{label}</h2><button type="button" className="icon" aria-label="Close calendar" onClick={close}><X/></button></div>
 <div className="dateHead">
 <button className="icon" type="button" aria-label="Previous month" disabled={!prev||!possible(prev)} onClick={()=>change(prev)}><ChevronLeft/></button>
 <Picker label="Month" choices={options(y)} value={month} choose={change}/>
 <Picker label="Year" choices={Array.from({length:hi-lo+1},(_,i)=>String(lo+i)).filter(k=>!dates||dates.some(s=>s.startsWith(k))).map(id=>({id,label:id}))} value={String(y)} choose={k=>{const opts=options(+k);change(opts.find(x=>x.id.endsWith(month.slice(4)))?.id||opts[0].id)}}/>
 <button className="icon" type="button" aria-label="Next month" disabled={!next||!possible(next)} onClick={()=>change(next)}><ChevronRight/></button>
 </div>
 <div className="weekRow">{["Mo","Tu","We","Th","Fr","Sa","Su"].map(s=><span key={s}>{s}</span>)}</div>
 <div className="dayGrid" key={month} onKeyDown={arrows} role="group" aria-label={months[m-1]+" "+y}>
 {Array.from({length:count},(_,i)=>{
 const key=month+"-"+pad(i+1)
 return <button type="button" key={key} style={i===0?{gridColumnStart:(first.getDay()+6)%7+1}:undefined}
 data-cursor={key===cursor} tabIndex={cursor===key?0:-1} disabled={!valid(key)} aria-pressed={key===value} aria-current={key===today?"date":undefined} aria-label={fmt(key)} onClick={()=>choose(key)}>{i+1}</button>
 })}</div>
 {days?<small>Only days with decisions are available.</small>:<div className="dateType"><input className="control" aria-label="Enter date" aria-invalid={!!error} maxLength={10} placeholder="DD/MM/YYYY" value={raw} onChange={e=>{type(e.target.value);warn("")}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();apply()}}}/><button type="button" className="btn" disabled={!raw} onClick={apply}>Apply</button></div>}
 {error&&<small role="alert">{error}</small>}
 <div className="between dateFoot">
 {days?<button type="button" className="more" onClick={()=>choose("")}>Clear filter</button>:<small>{min==="0001-01-01"?"India time":"From "+fmt(min)}</small>}
 <button className="btn" type="button" disabled={!valid(today)} onClick={()=>choose(today)}>Today</button>
 </div></div></dialog>
}
