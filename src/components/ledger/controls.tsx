import {useEffect,useState} from "react"
import {Check,Plus,X} from "lucide-react"
import {DateField,indiaToday} from "./date-field"
import {Picker} from "./picker"

export function message(text:string,action?:string){
 return new Promise<boolean>(resolve=>{
 const dialog=document.createElement("dialog")
 dialog.className="ledgerMessage"
 dialog.setAttribute("aria-label",action?"Restore backup":"Storage notice")
 const box=document.createElement("div"),heading=document.createElement("h2"),copy=document.createElement("p"),row=document.createElement("div")
 box.className="inside";row.className="actions"
 heading.textContent=action?"Restore backup?":"Studio storage"
 copy.textContent=text
 function add(s:string,ok:boolean){
 const b=document.createElement("button")
 b.type="button";b.className=ok?"btn danger":"btn";b.textContent=s
 b.onclick=()=>dialog.close(ok?"yes":"no");row.append(b)
 }
 add(action?"Cancel":"Close",false)
 if(action)add(action,true)
 box.append(heading,copy,row);dialog.append(box)
 dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="yes")}
 document.body.append(dialog);dialog.showModal()
 })
}
export function Clear({reset}:{reset:()=>void}){
 return <button className="icon clearField" type="button" aria-label="Clear search" onClick={e=>{e.currentTarget.parentElement?.querySelector("input")?.focus();reset()}}><X/></button>
}
export function RequiredText({label,name,initial}:{label:string,name:string,initial?:string}){
 const [bad,flag]=useState(false)
 return <label>{label}<input required name={name} defaultValue={initial} pattern={".*\\S.*"} className="control" aria-invalid={bad} onInvalid={e=>{e.preventDefault();flag(true);const el=e.currentTarget;if(el.form?.querySelector(":invalid")===el)requestAnimationFrame(()=>el.focus())}} onInput={e=>flag(!e.currentTarget.validity.valid)}/>
 {bad&&<small role="alert">Enter the {label.toLowerCase()}{["Client","Project"].includes(label)?" name":""}.</small>}</label>
}
export function useControlHints(){
 useEffect(()=>{
 let timer=0,keyboard=false
 function track(e:Event){keyboard=e.type==="keydown"&&(e as KeyboardEvent).key==="Tab";hide()}
 const tip=document.createElement("div")
 tip.className="ledgerHint";tip.setAttribute("popover","manual");tip.setAttribute("aria-hidden","true")
 function hide(){clearTimeout(timer);tip.remove()}
 function show(e:Event){
 if(e.type==="focusin"&&!keyboard)return
 if(e.type==="pointerover"&&(e as PointerEvent).pointerType==="touch")return
 const target=(e.target as Element)?.closest?.("button[aria-label],a[aria-label],[data-tip]")
 hide()
 if(!target||target.closest("[title]")||target.textContent?.trim()&&!target.hasAttribute("data-tip"))return
 timer=window.setTimeout(()=>{
 if(!target.isConnected||!target.getClientRects().length)return
 tip.textContent=target.getAttribute("data-tip")||target.getAttribute("aria-label")
 document.body.append(tip);tip.showPopover?.()
 const r=target.getBoundingClientRect()
 tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,r.left+(r.width-tip.offsetWidth)/2))+"px"
 tip.style.top=(r.top>tip.offsetHeight+12?r.top-tip.offsetHeight-8:r.bottom+8)+"px"
 },400)
 }
 const events=["pointerout","focusout","scroll","click","close","visibilitychange"]
 window.addEventListener("blur",hide);window.addEventListener("resize",hide);window.addEventListener("hashchange",hide)
 document.addEventListener("keydown",track,true);document.addEventListener("pointerdown",track,true)
 document.addEventListener("pointerover",show);document.addEventListener("focusin",show)
 events.forEach(k=>document.addEventListener(k,hide,true))
 return ()=>{hide();window.removeEventListener("blur",hide);window.removeEventListener("resize",hide);window.removeEventListener("hashchange",hide);document.removeEventListener("keydown",track,true);document.removeEventListener("pointerdown",track,true);document.removeEventListener("pointerover",show);document.removeEventListener("focusin",show);events.forEach(k=>document.removeEventListener(k,hide,true))}
 },[])
}
export function ControlBook(){
 const [value,set]=useState(indiaToday),[item,pick]=useState("Drawing"),[level,move]=useState(46)
 return <div className="recStack controlBook">
 <h3>Actions</h3>
 <div className="actions"><button className="btn primary"><Plus/>New project</button><button className="btn">Cancel</button><button className="btn danger" onClick={()=>message("Project files stay unchanged in Ledger controls.","Continue")}>Restore</button><button className="icon" aria-label="Add drawing"><Plus/></button></div>
 <div className="actions"><button className="btn" disabled>Disabled</button><button className="btn" aria-busy="true" disabled>Saving</button><button className="btn success"><Check/>Saved</button></div>
 <h3>Selection</h3>
 <Picker label="Record type" value={item} choose={pick} choices={["Drawing","Decision","Invoice"].map(id=>({id,label:id}))}/>
 <DateField label="End of day · India" value={value} select={set} max={indiaToday()}/>
 <label className="feeCheck"><input type="checkbox" defaultChecked/> Include fees</label>
 <div className="actions">{["Sheet","Photo"].map((v,i)=><label key={v} className="feeCheck"><input type="radio" name="view" defaultChecked={!i}/>{v}</label>)}</div>
 <label>Cover position · {level}%<input className="level" type="range" value={level} style={{"--level":level+"%"} as React.CSSProperties} onChange={e=>move(+e.target.value)}/></label>
 <label>Project<input aria-invalid="true" className="control"/><small role="alert">Enter the project name.</small></label></div>
}
