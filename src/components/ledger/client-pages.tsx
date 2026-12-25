import {Walk} from "./walk"
import {Thread} from "./record"
import {Palette} from "./palette"
import {Book,verified} from "./book"
import {shareable} from "@/lib/ledger/spec"
import {Viewer} from "./drawings";
import {Exports,Receipt,Fees,InvoiceView} from "./records";
import {Sheet} from "./sheet";
import {useCover} from "./studioTools";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { extraTime, firstName, formatDay, formatWhen, inr, kindLabel, sourceLabel } from "@/lib/ledger/format";
import { useLedger } from "@/lib/ledger/store";
import { useProjectData } from "@/lib/ledger/use-project";
import { Photo, PrimaryButton, SecondaryButton, SkipLink, StatusMark, areaClass, cx, fieldClass, secondaryClass, usePageTitle } from "./primitives";
import { ThemeToggle } from "./theme";

import { Logo } from "./shell";
import { HouseFrame } from "../house/house-frame";
import { placeOf } from "@/lib/house/places";
function ClientFrame({children}:{children:React.ReactNode}){return <><SkipLink/><main className="client" id="content" tabIndex={-1}>{children}</main></>}
function BrokenLink({what}:{what:string}){
 usePageTitle("Link not found");
 return <ClientFrame><Logo/><h1>Link unavailable</h1><p>{what} Ask your architect for a new link.</p></ClientFrame>
}
export function ClientHome({ projectId }: { projectId: string }) {
  const { project, phases, requests, drawings, invoices, decisions: allDecisions } = useProjectData(projectId);
  const [tab,select]=useState(0);const [last]=useState(()=>{try{return localStorage.getItem("visit-"+projectId)}catch{return null}});
  useEffect(()=>{try{localStorage.setItem("visit-"+projectId,new Date().toISOString())}catch{}},[projectId]);
  const [coverPosition]=useCover(project);
  const decisions = allDecisions
    .slice()
    .filter(shareable)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    ;

  usePageTitle(project?.name);

  if (!project) return <BrokenLink what="It doesn’t match a project in the studio." />;

  const current = phases.find((p) => p.status === "current");
  const waiting = requests.filter((r) => r.status === "pending");

 return <ClientFrame>
 <header className="between"><Logo/><div className="actions"><ThemeToggle/><Link className="more" to="/">Studio ↗</Link></div></header>
 <section className="hero editable" style={{"--crop":coverPosition+"%"} as React.CSSProperties}>{project.cover&&<Photo src={project.cover} alt="" sizes="540px" eager/>}<div><span className="eyebrow">{project.location}</span><h1>{project.shortName.split(",")[0]}</h1></div></section>
 <nav className="clientNav nav5">{["For you","Drawings","Decisions","Fees","Book"].map((x,i)=><button key={x} aria-pressed={tab===i} onClick={()=>select(i)}>{x}</button>)}</nav>{tab===0&&<><div className="between stage5"><h2>{current?.name||"Project stages"}</h2><small>{project.architect||project.firm}</small></div><p>{current?.clientRole}</p><details className="line5"><summary>Project stages</summary>{phases.map(x=><div key={x.id} className="line5"><small>{x.status} · {x.span}</small>{x.name}</div>)}</details>
 {last&&<small>{decisions.filter(d=>Date.parse(d.createdAt)>Date.parse(last)).length} updates since your last visit</small>}
 <h2 id="area0">{waiting.length?waiting.length+" awaiting your review":"For you"}</h2>
 {!waiting.length&&<p className="empty">You’re up to date.</p>}
 {waiting.map(r=><div key={r.id} className="request"><Link to="/approve/$requestId" params={{requestId:r.id}}>
 {(r.image||r.options?.[0]?.image)&&<Photo src={r.image||r.options![0].image} alt=""/>}<div><small>{r.deadline&&"By "+r.deadline+" · "}{r.kind==="options"?"Material selection":kindLabel(r.kind)} {r.feeImpact? " · "+inr(r.feeImpact):""}</small><h3>{r.title}</h3><StatusMark status={r.status}/></div></Link></div>)}
 </>}{tab===1&&<><h2 className="recent" id="area1">Approved drawings</h2>
 {drawings.flatMap(d=>d.versions.filter(v=>verified(v,requests)).map(v=>{
 const r=requests.find(x=>x.versionId===v.id&&x.status==="approved");
 return <article className="invoice" key={v.id}><small>{d.sheet} · {v.label}</small><h3>{d.title}</h3><Sheet drawing={d} version={v}/><Walk client d={d} v={v}/>{r&&<Link className="more" to="/approve/$requestId" params={{requestId:r.id}}>View approval ↗</Link>}</article>
 }))}
 {!drawings.some(d=>d.versions.some(v=>verified(v,requests)))&&<p className="empty">Approved sheets will appear here.</p>}
 </>}{tab===2&&<><h2 className="recent" id="area2">Decisions</h2>
 {decisions.map(d=><article key={d.id} className="invoice"><small>{sourceLabel(d.source)} · {formatDay(d.createdAt)}</small><h3>{d.title}</h3><p>{d.actor} · {d.body}</p>{d.requestId&&<Link className="more" to="/approve/$requestId" params={{requestId:d.requestId}}>View decision ↗</Link>}</article>)}
 {!decisions.length&&<p className="empty">Nothing recorded yet.</p>}
 </>}{tab===3&&<><h2 id="area3" className="recent">Fees</h2>
 <Fees id={projectId}/>
 {invoices.filter(i=>i.status!=="withdrawn").map(i=><article className="invoice" key={i.id}><small>{i.number} · {i.status==="draft"?"Proposed, nothing due":i.status}</small><h3>{i.title}</h3><p>{inr(i.amount)}</p><InvoiceView client i={i}/></article>)}</>}{tab===4&&<Book owner={projectId}/>}
 </ClientFrame>
}
export function ApprovalPage({ requestId }: { requestId: string }) {
  const drawings=useLedger(s=>s.drawings);
  const requests = useLedger((s) => s.requests);
  const projects = useLedger((s) => s.projects);
  const phases = useLedger((s) => s.phases);
  const req = requests.find((r) => r.id === requestId);
  const project = projects.find((p) => p.id === req?.projectId);
  const phase = phases.find((p) => p.id === req?.phaseId);
  const approveRequest = useLedger((s) => s.approveRequest);
  const requestChange = useLedger((s) => s.requestChange);
  const addComment = useLedger((s) => s.addComment);

  const [view,open]=useState(false);
  const [mode, setMode] = useState<"none" | "comment" | "change">("none");
  const [text, setText] = useState(()=>{try{return localStorage.getItem("answer-"+requestId)||""}catch{return ""}});
  useEffect(()=>{try{localStorage.setItem("answer-"+requestId,text)}catch{}},[text,requestId]);
  const [optionId, setOptionId] = useState(req?.selectedOptionId ?? "");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  // Starts empty: Meera and Rohan open the same link, so the record should carry whoever actually answered.
  const [approver, setApprover] = useState("");
  const [note, setNote] = useState("");
  const approveRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);

  usePageTitle(req?.title, project?.shortName);

  // Answering replaces the buttons with the result, so focus moves to the result instead of falling to the page.
  const status = req?.status;
  const firstStatus = useRef(status);
  useEffect(() => {
    if (status !== firstStatus.current) resultRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (mode !== "none") textRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (note) noteRef.current?.focus();
  }, [note]);

  useEffect(() => {
    if (!confirming) return;
    nameRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirming(false);
        requestAnimationFrame(()=>approveRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  if (!req || !project) return <BrokenLink what="It doesn’t match anything waiting in the studio." />;

  const drawing=drawings.find(d=>d.id===req.drawingId&&d.projectId===project.id);
  const version=drawing?.versions.find(v=>v.id===req.versionId);
  if(req.status==="pending"&&req.versionId&&version?.status!=="pending")return <BrokenLink what="This revision is no longer open for approval."/>;const chosen = req.options?.find((o) => o.id === (req.selectedOptionId || optionId));
  const hero = chosen?.image ?? req.image;
  const needsChoice = req.kind === "options" && req.status === "pending" && !optionId;

  const approve = () => {
    if (needsChoice) {
      setError("Choose one option first.");
      return;
    }
    if (!approver.trim()) {
      setError("Add your name so the record shows who agreed.");
      return;
    }
    try{localStorage.removeItem("answer-"+requestId)}catch{}
    approveRequest(req.id, {
      optionId: optionId || undefined,
      decidedBy: approver.trim(),
    });
    setConfirming(false);
    setError("");
  };

  const inHouse=!!placeOf(req);
  const header=<header className="between"><Link to="/client/$projectId" params={{projectId:project.id}}><Logo/></Link><div className="actions"><ThemeToggle/><Link className="more" to="/">Studio ↗</Link></div></header>;
  const body = (<>

      {/* The thing being decided is the largest text on the page; the project and phase sit above it as context. */}
      <p className="mt-10 text-sm text-muted">
        {project.name} · {phase?.name}
        {phase?.status === "current" ? ", current phase" : ""}
      </p>
      <h1 className="mt-2 font-display text-display font-medium tracking-tight">{req.title}</h1>
      <p className="prompt">{req.prompt}</p>
      {(req.original||!!req.affected?.length||req.deadline)&&<dl className="facts">
        {req.original&&<div><dt>In the scope today</dt><dd>{req.original}</dd></div>}
        {!!req.affected?.length&&<div><dt>Sheets redrawn</dt><dd>{req.affected.join(" and ")}</dd></div>}
        {req.deadline&&<div><dt>Review by</dt><dd>{req.deadline}</dd></div>}
      </dl>}

      <Thread r={req}/>{req.options && req.options.length > 0 ? (
        <ul className="choices">
          {req.options.map((option) => {
            const selected = (req.selectedOptionId || optionId) === option.id;
            const locked = req.status !== "pending";
            return (
              <li key={option.id}>
                <button
                  type="button"
                  disabled={locked} aria-pressed={selected}
                  onClick={() => {
                    setOptionId(option.id);
                    setError("");
                  }}
                  className={cx(
                    "w-full rounded-md border-2 p-2 text-left",
                    selected ? "border-ink" : "border-hairline",
                    locked && "cursor-default",
                  )}
                >
                  {option.board?<Palette board={option.board}/>: <Photo src={option.image} alt={option.label} sizes="(min-width: 512px) 30rem, 100vw" className="aspect-[3/2] w-full rounded-sm" />}
                  <span className="mt-3 block px-1 text-base font-medium">{option.label}</span>
                  <span className="mt-1 block px-1 pb-2 text-sm text-body">{option.note}</span>
                  {req.status === "approved" && req.selectedOptionId === option.id ? (
                    <span className="block px-1 pb-2 text-sm text-ink">This is the one you chose.</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : hero && !version && !inHouse ? (
        <Photo src={hero} alt={req.title} eager sizes="(min-width: 512px) 30rem, 100vw" className="clientHero" />
      ) : null}

      {drawing&&version&&<section className="reviewSheet">
       <small>{drawing.sheet} · {version.label} · {version.file?"Page "+version.file.page:"Design review"}</small>
       {version.marks?.filter(m=>!m.resolved).map((m,i)=><p key={m.id}>{i+1} · {m.body}</p>)}
       <button className="sheetButton" onClick={()=>open(true)}><Sheet drawing={drawing} version={version}/></button>
       <button className="btn" onClick={()=>open(true)}>{req.status==="pending"?"Review & add pins":"View drawing"} · {version.marks?.length||0} notes</button>
       <Walk client d={drawing} v={version}/>{view&&<Viewer client d={{...drawing,versions:drawing.versions.filter(v=>v.id===version.id||v.uploadedAt<version.uploadedAt&&requests.some(r=>r.versionId===v.id))}} version={version} initial="Sheet" close={()=>open(false)}/>}
      </section>}
      <div className="yes" data-done={req.status!=="pending"||undefined}>{req.kind==="drawing"&&req.status==="pending"&&<p>No additional fee or schedule change proposed.</p>}
      {req.kind==="change"&&<><dl className="cost">
        <div><dt>Extra fee</dt><dd>{inr(req.feeImpact??0)}</dd></div>
        <div><dt>Extra time</dt><dd>{req.timeImpact?extraTime(req.timeImpact):"None"}</dd></div>
      </dl>{req.status==="pending"&&<p className="onlyIf">{req.outOfScope?"This is outside the agreed scope. ":""}The fee is added only if you agree.</p>}</>}
      {req.status === "approved" ? (
        <div ref={resultRef} tabIndex={-1} className="response mt-3">
          <StatusMark status="approved" label={req.kind === "change" ? "Agreed" : undefined} />
          <p className="mt-3 text-base text-ink">
            Your response is on the record.
          </p>
          <p className="mt-1 text-sm text-muted">
            {req.decidedBy ?? firstName(project.clientName)} {req.kind === "change" ? "agreed to this change" : "approved this"}
            {req.decidedAt ? ` on ${formatWhen(req.decidedAt)}` : ""}.
          </p>
          <details className="history24"><summary>View approval receipt</summary><Receipt r={req}/></details>
        </div>
      ) : req.status === "change_requested" ? (
        <div ref={resultRef} tabIndex={-1} className="response mt-3">
          <StatusMark status="change_requested" />
          {req.changeNote ? <p className="mt-3 text-base text-body">{req.changeNote}</p> : null}
          <p className="mt-2 text-sm text-muted">
            {req.decidedAt ? `${formatWhen(req.decidedAt)} · ` : ""}
            {firstName(project.architect||project.firm)} can revise and send it again.
          </p>
        </div>
      ) : (
        <div className="respond">
          {confirming ? (
            <form
              className="confirm"
              style={{ animation: "ledger-sheet 200ms var(--ease-state)" }}
              onSubmit={(event) => {
                event.preventDefault();
                approve();
              }}
            >
              <p className="font-display text-lg font-medium text-ink">
                {req.kind === "change" ? "Add your name to agree" : `Approve ${req.title}`}
              </p>
              <label className="mt-4 block" htmlFor="approver-name">
                <span className="mb-2 block text-sm font-medium text-ink">Your name</span>
                <input
                  id="approver-name"
                  ref={nameRef}
                  className={fieldClass}
                  value={approver}
                  autoComplete="name"
                  aria-required="true"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "approver-name-error" : undefined}
                  onChange={(e) => setApprover(e.target.value)}
                />
              </label>
              {error ? (
                <p id="approver-name-error" className="mt-3 text-sm text-error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="mt-4 flex gap-2">
                <PrimaryButton type="submit" pill className="flex-1">
                  {req.kind === "change" ? "Agree" : "Approve"}
                </PrimaryButton>
                <SecondaryButton
                  onClick={() => {
                    setConfirming(false);
                    setError("");
                    requestAnimationFrame(()=>approveRef.current?.focus());
                  }}
                >
                  Back
                </SecondaryButton>
              </div>
            </form>
          ) : (
            <>
              <PrimaryButton
                pill
                buttonRef={approveRef}
                onClick={() => {
                  if (needsChoice) {
                    setError("Choose one option first.");
                    return;
                  }
                  setError("");
                  setConfirming(true);
                }}
              >
                {req.kind === "change" ? "Agree to this change" : "Approve"}
              </PrimaryButton>
              <div className="mt-2 flex gap-2">
                <SecondaryButton
                  className="flex-1"
                  onClick={() => {
                    setMode(mode === "comment" ? "none" : "comment");
                    setError("");
                  }}
                >
                  Comment
                </SecondaryButton>
                <SecondaryButton
                  className="flex-1"
                  onClick={() => {
                    setMode(mode === "change" ? "none" : "change");
                    setError("");
                  }}
                >
                  Request a change
                </SecondaryButton>
              </div>
              {mode !== "none" ? (
                <form
                  className="mt-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const pins=version?.marks?.filter(m=>!m.resolved&&m.author===project.clientName).map(m=>m.body).join("\n")||"";
                    if (!text.trim()&&!(mode==="change"&&pins)) {
                      setError(mode === "comment" ? "Write a short comment." : "Say what you’d like changed.");
                      return;
                    }
                    if (mode === "comment") addComment(req.id, text);
                    else requestChange(req.id, [text,pins].filter(Boolean).join('\n'));
                    setText("");
                    setMode("none");
                    setError("");
                    setNote(mode === "comment" ? "Comment added to the record." : "Change request saved.");
                  }}
                >
                  <label className="block" htmlFor="answer-text">
                    <span className="sr-only">{mode === "comment" ? "Comment" : "What should change"}</span>
                    <textarea
                      id="answer-text"
                      ref={textRef}
                      className={areaClass}
                      value={text}
                      aria-required="true"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "answer-error" : undefined}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={mode === "comment" ? "A note, without changing the decision." : "What should change?"}
                    />
                  </label>
                  <div className="mt-3">
                    <PrimaryButton type="submit">{mode === "comment" ? "Send comment" : "Send change request"}</PrimaryButton>
                  </div>
                </form>
              ) : null}
              {error ? (
                <p id="answer-error" className="mt-3 text-sm text-error" role="alert">
                  {error}
                </p>
              ) : null}
            </>
          )}
        </div>
      )}

      {note ? (
        <p ref={noteRef} tabIndex={-1} role="status" className="mt-4 text-sm text-ink outline-none">
          {note}
        </p>
      ) : null}
      </div>

      {(req as any).group&&<section className="invoice"><h3>In this review</h3>{requests.filter(x=>(x as any).group===(req as any).group).map(x=><Link className="rowlink" key={x.id} to="/approve/$requestId" params={{requestId:x.id}}>{x.title}<StatusMark status={x.status}/></Link>)}</section>}
      {req.status==="approved"&&requests.some(x=>x.projectId===req.projectId&&x.status==="pending")&&<Link className="btn primary" to="/approve/$requestId" params={{requestId:requests.find(x=>x.projectId===req.projectId&&x.status==="pending")!.id}}>Next review →</Link>}
      <footer className="mt-12 border-t border-hairline pt-6">
        <p className="text-sm text-body">
          Sent by {[project.architect, project.firm].filter(Boolean).join(", ")}
        </p>
        <p className="mt-1 text-sm text-body">{formatDay(req.createdAt)}</p>
        <Link
          to="/client/$projectId"
          params={{ projectId: project.id }}
          className={cx(secondaryClass, "mt-4")}
        >
          Everything shared with you
        </Link>
      </footer>
    </>);
  return inHouse ? <HouseFrame req={req} header={header}>{body}</HouseFrame> : <ClientFrame>{header}{body}</ClientFrame>;
}
