import {photoSource} from "./primitives";
import type {useProjectData} from "@/lib/ledger/use-project";
import type {Invoice,ApprovalRequest,Mark} from "@/lib/ledger/types";
import {formatWhen,formatDay,inr} from "@/lib/ledger/format";
import {asset,photos} from "./assets";
type Data=ReturnType<typeof useProjectData>;
export function summary(data:Data){
 const signed=data.invoices.filter(i=>["due","paid"].includes(i.status));
 const extra=(i:Invoice)=>data.requests.some(r=>r.kind==="change"&&i.approvalIds.includes(r.id));
 const sum=(test:(i:Invoice)=>boolean)=>inr(signed.reduce((n,i)=>n+(test(i)?i.amount:0),0));
 return ["Original fees billed · "+sum(i=>!extra(i)),"Approved extras · "+sum(extra),"Paid · "+sum(i=>i.status==="paid"),"Outstanding · "+sum(i=>i.status==="due")]
}
export function receiptLines(data:Data,r:ApprovalRequest){
 const d=data.drawings.find(x=>x.id===r.drawingId),v=d?.versions.find(x=>x.id===r.versionId),o=r.options?.find(x=>x.id===r.selectedOptionId),snap=r.receipt;
 return [snap?.project||data.project?.name,snap?.firm||data.project?.firm,snap?.phase||data.phases.find(x=>x.id===r.phaseId)?.name,
 snap?.sheet||(v?d?.sheet+" · "+v.label:""),r.original?"Original scope · "+r.original:"",r.affected?.length?"Affected sheets · "+r.affected.join(", "):"",r.prompt,o?"Selected · "+o.label+" · "+o.note:"",
 "Approved by "+(r.decidedBy||"Name unavailable")+(r.decidedAt?" · "+formatWhen(r.decidedAt)+" IST":""),
 (r.outOfScope?"Outside original scope · ":"")+(r.feeImpact?inr(r.feeImpact):"No additional fee recorded")+" · "+(r.timeImpact||"No timing change recorded"),
 snap?.invoice||data.invoices.find(i=>i.approvalIds.includes(r.id))?.number,r.comment,
 ...(snap?.marks||v?.marks||[]).map((m,i)=>"Note "+(i+1)+" · "+m.author+" · "+m.body+(m.resolved?" (resolved)":"")),
 ...(r.corrections||[]).map(c=>"Correction · "+formatWhen(c.at)+" · "+c.actor+" · "+c.body)].filter(Boolean) as string[]
}
const loading=new Map<string,Promise<void>>();
export async function library(name:string,file:string){
 if((window as any)[name])return;
 if(!loading.has(name))loading.set(name,new Promise<void>((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="/ledger-vendor/"+file;
  script.onload=()=>resolve();
  script.onerror=()=>{loading.delete(name);reject(Error("Could not load export tools. Please retry."))};
  document.head.append(script)
 }));
 await loading.get(name)
}
export async function makeFile(data:Data,req?:ApprovalRequest,invoice?:Invoice,zip=false){
 const {project:p,drawings,requests,phases,invoices,decisions}=data;
 if(!p)throw Error("Project unavailable");
 await library("PDFLib","writer.js");
 if(zip)await library("fflate","zip.js");
 const pdf=await (window as any).PDFLib.PDFDocument.create();
 const canvas=document.createElement("canvas");canvas.width=1240;canvas.height=1754;
 const c=canvas.getContext("2d")!;
 const accent="#963d24",ink="#272720",muted="#595950";
 const label=req?"Approval receipt":invoice?"Invoice":"Project record";
 let y=0,n=0;const copy:{t:string;y:number;size:number}[]=[];const plain=await pdf.embedFont("Helvetica");
 const font=(size:number,serif=false)=>size+"px "+(serif?"Georgia, serif":"Arial, sans-serif");
 function rule(at:number){c.fillStyle="#d8d5c9";c.fillRect(88,at,1064,2)}
 async function page(){
  if(n){
   const jpg=await pdf.embedJpg(canvas.toDataURL("image/jpeg",.94));
   const out=pdf.addPage([595.28,841.89]);out.drawImage(jpg,{x:0,y:0,width:595.28,height:841.89});for(const row of copy.splice(0)){const t=row.t.replace(/₹/g,"Rs. ").replace(/[^\x20-\x7e\xa0-\xff]/g," ");out.drawText(t,{x:42.25,y:841.89-row.y*.48,font:plain,size:Math.min(row.size*.48,505/Math.max(.01,plain.widthOfTextAtSize(t,1))),opacity:0})}
  }
  n++;c.fillStyle="#fffef9";c.fillRect(0,0,1240,1754);
  c.fillStyle=accent;c.fillRect(88,70,10,44);c.font=font(46,true);c.fillStyle=ink;c.fillText("Ledger",118,108);
  c.font=font(23);c.fillStyle=muted;c.textAlign="right";c.fillText(label.toUpperCase(),1152,105);c.textAlign="left";rule(148);rule(1624);
  c.font=font(21);c.fillStyle=muted;c.fillText("Local record   /   Identity self-reported   /   "+formatDay(new Date().toISOString()),88,1674);
  c.fillText(String(n).padStart(2,"0"),1100,1674);y=196
 }
 async function line(value:string,size=29,color=ink,serif=false){
  if(!value)return;
  const f=font(size,serif),step=Math.ceil(size*1.38);c.font=f;
  async function draw(t:string){if(y+step>1600)await page();c.font=f;c.fillStyle=color;copy.push({t,y:y+size,size});c.fillText(t,88,y+size);y+=step}
  for(const part of value.split("\n")){
   let row="";
   for(const token of part.split(/\s+/)){
    if(c.measureText(row+" "+token).width>1060&&row){await draw(row);row=""}
    if(c.measureText(token).width>1060){
     for(const char of token){if(c.measureText(row+char).width>1060){await draw(row);row=""}row+=char}
    }else row+=(row?" ":"")+token
   }
   await draw(row)
  }
  y+=10
 }
 async function heading(t:string){if(y>1380)await page();else if(y>196){y+=22;rule(y);y+=22}await line(t,42,ink,true)}
 async function image(src:string,h:number,marks:Mark[]=[]){
  if(!src)return;
  const img=new Image();img.src=photos()[src]||photoSource(src);await img.decode();
  const s=Math.min(1064/img.width,h/img.height),w=s*img.width,height=s*img.height;
  if(y+height+24>1600)await page();
  const left=(1240-w)/2;y+=12;c.drawImage(img,left,y,w,height);
  marks.forEach((m,i)=>{
   const pts=m.points.map(([a,b])=>[left+a*w/1000,y+b*height/1000]),[x,z]=pts[0],[u,v]=pts.at(-1)!;
   c.strokeStyle=c.fillStyle=m.resolved?"#356245":accent;c.lineWidth=4;
   if(m.tool==="Box")c.strokeRect(x,z,u-x,v-z);
   if(["Ink","Arrow"].includes(m.tool)){c.beginPath();c.moveTo(x,z);pts.forEach(([a,b])=>c.lineTo(a,b));if(m.tool==="Arrow"){const angle=Math.atan2(v-z,u-x);for(const a of [angle-.5,angle+.5]){c.moveTo(u,v);c.lineTo(u-18*Math.cos(a),v-18*Math.sin(a))}}c.stroke()}
   c.beginPath();c.arc(x,z,17,0,Math.PI*2);c.fill();c.fillStyle="#fff";c.font=font(20);c.textAlign="center";c.fillText(String(i+1),x,z+7);c.textAlign="left"
  });
  y+=height+24
 }
 async function receipt(r:ApprovalRequest){
  await line("APPROVAL   /   "+r.id,24,accent);
  await line(r.title,48,ink,true);
  const v=drawings.flatMap(d=>d.versions).find(x=>x.id===r.versionId);
  let src=v?.image||r.options?.find(o=>o.id===r.selectedOptionId)?.image||r.image;
  if(v&&!v.file){
   const svg=Array.from(document.querySelectorAll("[data-art]")).find(el=>el.getAttribute("data-art")===v.id)?.querySelector("svg")?.cloneNode(true) as SVGSVGElement;
   if(svg){svg.setAttribute("width","1200");svg.setAttribute("height","750");src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg))}
  }
  if(src)await image(src,504,r.receipt?.marks||v?.marks);
  if(v?.file)await line(v.file.name+" · Page "+v.file.page,24,muted);
  for(const x of receiptLines(data,r))await line(x,27)
 }
 async function bill(i:Invoice){
  await heading(i.number+"   /   "+i.status.toUpperCase());await line(i.title+" · "+inr(i.amount),34,accent);await line(formatDay(i.issuedAt)+" · "+i.why);
  for(const r of requests.filter(x=>i.approvalIds.includes(x.id)))await line(r.id+" · "+r.title+" · "+r.status.replaceAll("_"," "),25,muted);
  if(i.payment)await line("Received "+i.payment.date+" · "+i.payment.reference)
 }
 await page();
 if(req)await receipt(req);
 else{
  await line(p.name,60,ink,true);await line([p.location,p.typology].filter(Boolean).join(" · "),26,muted);
  if(!invoice&&p.cover)await image(p.cover,650);
  await line([p.architect,p.firm].filter(Boolean).join(" · "),33);await line("Client · "+p.clientName);
  if(invoice)await bill(invoice);
  else{
   await heading("Fee summary");for(const s of summary(data))await line(s);
   await page();await heading("Project stages");for(const ph of phases){await line([ph.name,ph.span,ph.status].filter(Boolean).join(" · "),31,accent);await line(ph.clientRole,26)}
   await heading("Drawing register");
   for(const d of drawings){
    await heading(d.sheet+" · "+d.title);
    for(const v of d.versions){
     await line(v.label+" · "+formatDay(v.uploadedAt)+" · "+v.status.replaceAll("_"," "),28,accent);
     if(v.file)await line(v.file.name+" · Page "+v.file.page,24,muted);
     await line(v.note);for(const [i,m] of (v.marks||[]).entries())await line((i+1)+" · "+m.author+" · "+m.body+(m.resolved?" · Resolved":""),24,muted)
    }
   }
   await page();await heading("Decision log");
   for(const d of [...decisions].sort((a,b)=>a.createdAt.localeCompare(b.createdAt))){await heading(d.title);await line(formatWhen(d.createdAt)+" · "+d.actor+" · "+d.status.replaceAll("_"," "),24,accent);await line(d.body);for(const a of d.amendments||[])await line(formatWhen(a.at)+" · "+a.body)}
   await heading("Changes");
   for(const r of requests.filter(x=>x.kind==="change")){await line(r.title+" · "+r.status.replaceAll("_"," "));await line([r.prompt,inr(r.feeImpact||0),r.timeImpact,r.changeNote].filter(Boolean).join(" · "),26,muted)}
   for(const r of requests.filter(x=>x.status==="approved")){await page();await receipt(r)}
   await page();await heading("Invoices");for(const i of invoices)await bill(i)
  }
 }
 await page();
 const bytes=await pdf.save(),base=("Ledger-"+(req?.id||invoice?.number||p.shortName)).replace(/[^a-zA-Z0-9_-]+/g,"-");
 if(!zip)return {blob:new Blob([bytes],{type:"application/pdf"}),name:base+".pdf"};
 const files:Record<string,Uint8Array>={[base+".pdf"]:bytes},seen=new Set<string>();
 for(const d of drawings)for(const {file:f} of d.versions)if(f&&!seen.has(f.key)){
  seen.add(f.key);files["Originals/"+seen.size+"-"+f.name.replace(/[^a-zA-Z0-9_.-]/g,"_")]=new Uint8Array(await (await asset(f.key)).arrayBuffer())
 }
 return {blob:new Blob([(window as any).fflate.zipSync(files,{level:0})],{type:"application/zip"}),name:base+".zip"}
}
