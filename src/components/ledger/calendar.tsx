import {DateField} from "./date-field"
export function dayKey(iso:string){
  return new Date(new Date(iso).getTime()+330*60000).toISOString().slice(0,10)
}

export function Calendar({days,value,select}:{days:string[];value:string;select:(date:string)=>void}){
 return <DateField label="Decision date" days={days} value={value} select={select}/>
}
