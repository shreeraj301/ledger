import {Folio} from "./folio"
import {plot} from "@/lib/ledger/atlas"
import {HouseSheet} from "@/components/house/house-sheet"
import {drawSheet} from "@/lib/house/sheets";
import {useId} from "react";
import {useProjectData} from "@/lib/ledger/use-project";
import {formatDay} from "@/lib/ledger/format";
import type {Drawing,DrawingVersion} from "@/lib/ledger/types";
export function Sheet({drawing:d,version:v}:{drawing:Drawing;version:DrawingVersion}){
 const hatch=useId();
 const {requests,project}=useProjectData(d.projectId);
 const approved=requests.find(r=>r.versionId===v.id&&r.status==="approved"&&r.decidedAt&&r.decidedBy);
 if(v.file)return <svg role="img" aria-label={d.title+" "+v.label} className="sheet" viewBox={"0 0 "+v.file.width+" "+v.file.height}><image href={(globalThis as any).photos?.[v.image]} width="100%" height="100%"/></svg>;
 if(d.projectId==="mehta"&&drawSheet(d.sheet,v.label))return <HouseSheet d={d} v={v}/>;
 if(plot(d))return <Folio d={d} v={v}/>;
 const b=v.label==="Rev B",plan=d.sheet==="A-101", stair=d.sheet==="A-301",kitchen=d.sheet==="ID-04";
 return <svg className="sheet" viewBox="0 0 480 300" role="img" aria-label={d.title+" "+v.label+" drawing"}>
 <defs><pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" stroke="#bab6a7" strokeWidth=".6"/></pattern></defs>
 <g fill="none" stroke="#43453d" strokeWidth="1">
 <path d="M12 12H468V288H12ZM12 256H468M350 256V288M417 256V288"/>
 <path stroke="#adafa5" strokeDasharray="5 3" d="M44 54H439M44 222H439M71 28V240M406 28V240M222 28V240"/>
 <g strokeWidth=".55">
 {["A","B","C"].map((x,i)=><g key={x} transform={"translate("+[71,222,406][i]+" 24)"}><circle r="6"/><text fill="#41453b" fontFamily="monospace" stroke="none" textAnchor="middle" y="2.5" fontSize="7">{x}</text></g>)}
 <path d="M428 227h26m-26-3v6m13-6v6m13-6v6M438 70V43l-5 13 5-3 5 3-5-13" />
 <text x="435" y="39" fill="#41453b" stroke="none" fontSize="7">N</text>
 </g>
 <path strokeWidth=".6" d="M60 38H419M54 48V228M50 58l8-8m-8 176 8-8M67 42l8-8m143 8 8-8m176 8 8-8"/>
 {plan&&d.projectId==="fernandes"?<>
 <path strokeWidth="4" d="M70 50H407V190H70ZM177 50V122M302 50V120M70 114H150M334 114H407M70 223H407"/>
 <path d="M188 61H282V85H188ZM188 68H282M240 136H278V170H240ZM81 61H161V75H81ZM350 60H392V101H350ZM93 134H147V173H93ZM177 190v-30a30 30 0 0 1 30 30M279 190v-23a23 23 0 0 1 23 23"/>
 {Array.from({length:7},(_,i)=><rect key={i} x={69+i*55} y="216" width="7" height="7" fill="#3d3e35"/>)}
 <g fill="#34352c" fontSize="7" textAnchor="middle" stroke="none"><text x="232" y="100">KITCHEN</text><text x="232" y="209">COVERED VERANDA</text><text x="228" y="125">LIVING / DINING</text><text x="120" y="96">UTILITY</text><text x="355" y="157">SUITE</text></g></>:plan?<><path strokeWidth="5" d="M71 54H406V222H71ZM170 54V108H71M170 222V168H71M290 54V109H345V54M290 222V170H406M170 108h25m60 0h35M170 168h25m60 0h35"/>
 <rect x="193" y="108" width="63" height="60" fill={"url(#"+hatch+")"}/>
 <path d="M170 108v27a27 27 0 0 0 27-27M290 170v-27a27 27 0 0 0-27 27M90 70h50v30H90zM90 77h50M90 180h50v30H90zM90 188h50M204 66h47v22h-47z"/>
 <g strokeWidth=".65">
 <path d="M174 60h90v3h-90zM73 86v-24h-4v24zM73 191v21h-4v-21zM310 174v44h85v-44h-10v34h-65v-34zM305 60h32v42h-32zM311 64h20v13h-20zM311 81h20v13h-20zM134 130v16h8v-16zM201 190h46v15h-46zM190 183h7v28h-7zM252 183h7v28h-7z"/>
 {Array.from({length:4},(_,i)=><path key={i} d={"M"+(201+i*12)+" 181h9v6h-9z m0 27h9v6h-9z"}/>)}
 {b&&<g transform="translate(224 139)" stroke="#50634a" fill="#f0f3e9"><path d="M-5-18Q-17-21-16-10Q-29 0-17 8Q-19 22-5 17Q4 26 11 16Q23 17 18 6Q28-3 16-11Q17-24 6-18Q0-24-5-18Z"/><path d="M-10-14 0 0 15 6M10-14 0 0-13 11M-15-4 0 0 2 14" fill="none"/><circle r="2"/></g>}
 <g stroke="none" fill="#56584c" fontSize="6" textAnchor="middle" fontFamily="monospace"><text x="224" y="100">LIVING</text><text x="225" y="177">DINING</text><text x="312" y="138">COURT</text><text x={b?108:370} y="156">ENTRY</text></g>
 </g>
 <g transform={b?"translate(350 118)":"translate(76 114)"}>{Array.from({length:10},(_,i)=><rect key={i} x={i*5} width="5" height="42"/>)}</g></>:stair?<><path strokeWidth="3" d="M68 222H406M78 180L328 43H401M328 43V84M78 180V220"/>
 {Array.from({length:14},(_,i)=><path key={i} d={"M"+(78+18*i)+" "+(215-i*10)+"h22v3h-22z m3-35v35"}/>)}
 <path d="M75 225 330 86H405V96H330L98 225" fill={"url(#"+hatch+")"}/></>:<>
 <path strokeWidth="3" d="M71 222V92H406V222ZM71 92H406V82H71ZM44 223H437"/>
 {Array.from({length:d.sheet==="A-201"?9:6},(_,i)=><rect key={i} x={80+i*(d.sheet==="A-201"?36:54)} y="103" width={d.sheet==="A-201"?35:53} height="110" fill={i%3===0?"url(#"+hatch+")":"none"}/>)}
 {kitchen?<><rect x="134" y="136" width="216" height="38" fill={b?"url(#"+hatch+")":"#fff"}/><rect x="105" y="174" width={b?270:180} height="48" fill="#faf9f3"/><path d={b?"M105 179h270M197 174v-14q8-10 16 0v4M150 179v43M195 179v43M240 179v43M285 179v43M330 179v43":"M105 179h180M150 179v43M195 179v43M240 179v43"}/><path d="M180 104v32h109v-32M234 104v31M143 144h29v17h-29zM152 153h10M319 150h20v9h-20z"/></>:d.sheet==="A-201"?<path d={d.projectId==="fernandes"?"M36 82L230 20L438 82ZM65 222H420": "M52 82H426V74H52ZM222 74V54H406V74M63 230H416M140 102v116M314 102v116"}/>:<><rect x="154" y="136" width="170" height="86" fill="#fbfaf6"/><path d={d.sheet==="ID-06"?"M160 189H326V220H160ZM190 176H240V189H190ZM245 176H295V189H245ZM149 128H336V220H149Z":d.sheet==="ID-02"?"M176 144h125v64H176z":"M162 177h153v44H162zM178 163h52v14h-52zM247 163h52v14h-52z"}/></>}</>}
 </g><g fill="#363832" fontFamily="monospace" fontSize="10"><text x="22" y="270">{d.title.toUpperCase()}</text><text x="22" y="282" fontSize="8">DESIGN REVIEW / NOT FOR CONSTRUCTION</text><path d="M199 256v32M291 256v32" stroke="#43453d" strokeWidth=".6"/>
 <text x="205" y="268" fontSize="7">{project?.firm}</text>
 <text x="205" y="281" fontSize="7">{formatDay(v.uploadedAt)}</text>
 <text x="298" y="269" fontSize="6">SCALE</text><text x="298" y="281" fontSize="8">NTS</text>
 <text x="365" y="276">{d.sheet}</text><text x="427" y="276">{v.label}</text></g>
 {approved&&v.status==="latest_approved"&&<g className="seal" transform="translate(298 251)" fill="#1f5a43" fontFamily="monospace">
 <rect x="-2" y="-19" width="158" height="22" rx="1" fill="#fffdf6" stroke="#1f5a43"/>
 <text fontWeight="bold" x="3" y="-10" fontSize="8">APPROVED / {v.label.toUpperCase()}</text>
 <text x="3" y="-1" fontSize="7">{approved.decidedBy!.slice(0,19)} · {formatDay(approved.decidedAt!)}</text></g>}
 </svg>
}
