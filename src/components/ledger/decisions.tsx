import { MessageCircle, Users } from "lucide-react";
import {Inspect} from "./record"
import { RequestComposer, SentNote } from "./composer";
import type { Decision } from "@/lib/ledger/types";
import {Clear} from "./controls"
import {Calendar, dayKey} from "./calendar";
import { Picker, phaseItems } from "./picker";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { extraTime, firstName, formatWhen, inr, sourceLabel } from "@/lib/ledger/format";
import { useLedger } from "@/lib/ledger/store";
import { useProjectData } from "@/lib/ledger/use-project";
import type { DecisionStatus } from "@/lib/ledger/types";
import { CopyLink, Field, Photo, PrimaryButton, QuietButton, SecondaryButton, StatusMark, areaClass, cx, fieldClass } from "./primitives";
import { StudioShell } from "./shell";

const FILTERS: Array<{ id: "all" | DecisionStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "approved", label: "Approved" },
  { id: "pending", label: "Waiting" },
  { id: "change_requested", label: "Change requested" },
  { id: "noted", label: "Noted" },
];

export function DecisionsPage() {
  const { project, phases, decisions, requests } = useProjectData();
  const addWhatsApp = useLedger((s) => s.addWhatsApp);

  const [date,setDate]=useState("");
  const target=useRouterState({select:s=>s.location.hash.replace(/^#/,"")});
  const [change, setChange] = useState(false), [sent, setSent] = useState("");
  useEffect(()=>{
    if(target==="new"){setOpenPaste(false);setChange(true);return}
    if(!target)return;
    setQuery("");setPhaseId("all");setStatus("all");setDate("");
    requestAnimationFrame(()=>(document.getElementById(target)??document.querySelector(`[data-request="${CSS.escape(target)}"]`))?.scrollIntoView({block:"center"}))
  },[target]);
  const [query, setQuery] = useState("");
  const [phaseId, setPhaseId] = useState("all");
  const [status, setStatus] = useState<(typeof FILTERS)[number]["id"]>("all");
  const cacheKey="ledger-filters-"+project?.id;
  const restored=useRef(false);
  useEffect(()=>{
    try {
      const saved=JSON.parse(sessionStorage.getItem(cacheKey)||"null");
      if(saved&&!target){setQuery(saved.query);setPhaseId(saved.phaseId);setStatus(saved.status);setDate(saved.date||"")}
    } catch { /* Optional tab preferences */ }
    restored.current=true;
  },[cacheKey]);
  useEffect(()=>{if(restored.current)try{sessionStorage.setItem(cacheKey,JSON.stringify({query,phaseId,status,date}))}catch{ /* Private browsing */ }},[query,phaseId,status,cacheKey,date]);
  const [message, setMessage] = useState("");
  const [actor, setActor] = useState("");
  const [notePhase, setNotePhase] = useState(phases.find((p) => p.status === "current")?.id ?? phases[0]?.id ?? "");
  const [openPaste, setOpenPaste] = useState(false);
  const [error, setError] = useState("");
  const [discarding, setDiscarding] = useState(false);
  const actorRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const [added, setAdded] = useState("");

  // Opening the paste form moves focus into it; closing it hands focus back to the button that opened it.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (openPaste) messageRef.current?.focus();
    else if (wasOpen.current) openRef.current?.focus();
    wasOpen.current = openPaste;
  }, [openPaste]);

  const people = project
    ? [
        { name: project.architect, role: "architect" as const },
        { name: project.clientName, role: "client" as const },
        ...project.household
          .split(/\s*(?:&|and|,)\s*/i)
          .map((name) => name.trim())
          .filter((name) => {
            if (!name || name === project.clientName || name === project.architect) return false;
            const lower = name.toLowerCase();
            const client = project.clientName.toLowerCase();
            return !client.startsWith(lower) && !lower.startsWith(client);
          })
          .map((name) => ({ name, role: "client" as const })),
      ].filter((person, index, list) => person.name && list.findIndex((item) => item.name === person.name) === index)
    : [];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...decisions]
      .filter(d=>!date||dayKey(d.createdAt)===date)
      .filter((d) => (phaseId === "all" ? true : d.phaseId === phaseId))
      .filter((d) => (status === "all" ? true : d.status === status))
      .filter((d) => {
        if (!q) return true;
        return `${d.title} ${d.body} ${d.actor}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [decisions, phaseId, query, status,date]);

  const waiting = visible.filter((d) => d.status === "pending" || d.status === "change_requested");
  const record = visible.filter((d) => !waiting.includes(d));

  if (!project) return null;

  return (
    <StudioShell
      title="Decisions"
      action={<div className="actions">
        <SecondaryButton
          buttonRef={openRef}
          expanded={openPaste}
          disabled={openPaste}
          onClick={() => {
            setChange(false);
            setOpenPaste(true);
            setDiscarding(false);
            setAdded("");
          }}
        >
          Add from WhatsApp
        </SecondaryButton>
        <PrimaryButton
          buttonRef={changeRef}
          disabled={change}
          onClick={() => {
            setOpenPaste(false);
            setSent("");
            setChange(true);
          }}
        >
          Record a change
        </PrimaryButton>
      </div>}>
<div>
        {change && (
          <RequestComposer
            projectId={project.id}
            kind="change"
            onCancel={() => {
              setChange(false);
              requestAnimationFrame(() => changeRef.current?.focus());
            }}
            onDone={(id) => {
              setChange(false);
              setSent(id);
            }}
          />
        )}
        {sent && <SentNote requestId={sent} />}
        <p role="status" className={cx("text-sm text-ink", added ? "mt-3" : "sr-only")}>
          {added}
        </p>
        {openPaste ? (
          <form
            className="composer"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              const speaker = people.find((person) => person.name === actor);
              if (!message.trim()) {
                setError("Paste the message first.");
                messageRef.current?.focus();
                return;
              }
              if (!speaker) {
                setError("Choose who said it.");
                actorRef.current?.focus();
                return;
              }
              addWhatsApp({
                projectId: project.id,
                phaseId: notePhase,
                message,
                actor: speaker.name,
                actorRole: speaker.role,
              });
              setMessage("");
              setActor("");
              setError("");
              setDiscarding(false);
              setOpenPaste(false);
              setDate("");setQuery("");setPhaseId("all");setStatus("all");
              setAdded(`${speaker.name}'s message is on the record.`);
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-medium">Paste a WhatsApp message</h2>
                <p className="mt-1 text-sm text-body">It lands in the record with their name, not as a formal approval.</p>
              </div>
            </div>
            <div className="mt-4 space-y-4">
              <Field label="Message" id="wa-message" error={error === "Paste the message first." ? error : undefined}>
                <textarea
                  id="wa-message"
                  ref={messageRef}
                  className={areaClass}
                  value={message}
                  placeholder="Can we keep the old mango tree?"
                  aria-invalid={error === "Paste the message first."}
                  aria-describedby={error === "Paste the message first." ? "wa-message-error" : undefined}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (e.target.value.trim() && error === "Paste the message first.") setError("");
                  }}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Who said it"
                  id="wa-actor"
                  error={error === "Choose who said it." ? error : undefined}
                  hint={people.length === 0 ? "Add a client or architect on the project before saving a message." : undefined}
                >
                  <Picker label="Who said it" id="wa-actor" placeholder="Choose a person" value={actor} buttonRef={actorRef}
                    invalid={error==="Choose who said it."} choose={name=>{setActor(name);setError("")}}
                    choices={people.map(p=>({id:p.name,label:p.name,detail:p.role==="client"?"Client":"Architect",initials:p.name.split(" ").map(a=>a[0]).slice(0,2).join("")}))}/>
                </Field>
                <Field label="Phase" id="wa-phase">
                  <Picker label="Phase" id="wa-phase" value={notePhase} choices={phaseItems(phases)} choose={setNotePhase}/>
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PrimaryButton type="submit" disabled={people.length === 0}>
                  Add to the record
                </PrimaryButton>
                <QuietButton
                  onClick={() => {
                    if (message.trim() || actor) setDiscarding(true);
                    else {
                      setOpenPaste(false);
                      setError("");
                    }
                  }}
                >
                  Cancel
                </QuietButton>
              </div>
              {discarding ? (
                <div className="rounded-md border border-hairline bg-canvas p-4" role="alert">
                  <p className="text-sm text-ink">Cancel and discard this message?</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <QuietButton
                      onClick={() => {
                        setMessage("");
                        setActor("");
                        setError("");
                        setDiscarding(false);
                        setOpenPaste(false);
                      }}
                    >
                      Discard
                    </QuietButton>
                    <SecondaryButton onClick={() => setDiscarding(false)}>Keep writing</SecondaryButton>
                  </div>
                </div>
              ) : null}
            </div>
          </form>
        ) : null}
      </div>

      <div className="filters">
        <div className="find"><input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the record"
          aria-label="Search the record"
        />{query&&<Clear reset={()=>setQuery("")}/>}</div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Picker label="Filter by phase" value={phaseId} choices={[{id:"all",label:"All phases"},...phaseItems(phases)]} choose={setPhaseId}/>

          <Picker label="Filter by status" value={status} choices={FILTERS.map(f=>({...f,label:f.id==="all"?"All statuses":f.label,tone:f.id==="all"?undefined:f.id}))} choose={id=>setStatus(id as typeof status)}/>
          <Calendar days={decisions.map(d=>dayKey(d.createdAt))} value={date} select={setDate}/>
        </div>
      </div>

      {(date||query||phaseId!=="all"||status!=="all")&&<div className="between"><small role="status">{visible.length} matching records</small><button className="more" onClick={()=>{setDate("");setStatus("all");setQuery("");setPhaseId("all")}}>Clear filters</button></div>}
      <div id="decision-list">
        {waiting.length > 0 && (
          <section aria-labelledby="waiting-title">
            <h2 id="waiting-title">Waiting on {firstName(project.clientName)}</h2>
            <ul>{waiting.map((d) => <Entry key={d.id} decision={d} />)}</ul>
          </section>
        )}
        <section aria-labelledby="record-title">
          <h2 id="record-title">On the record</h2>
          <ul>{record.map((d) => <Entry key={d.id} decision={d} />)}</ul>
          {record.length === 0 && (
            <p className="empty">
              {decisions.length === 0
                ? "Nothing here yet. Record a change, or add a WhatsApp message."
                : "Nothing on the record matches that."}
            </p>
          )}
        </section>
      </div>
    </StudioShell>
  );
}

/** One decision. While it waits, the cost and the way to ask for the yes sit right on it. */
function Entry({ decision: d }: { decision: Decision }) {
  const { project, phases, drawings, requests } = useProjectData(d.projectId);
  const r = requests.find((x) => x.id === d.requestId);
  const phase = phases.find((p) => p.id === d.phaseId);
  const sheets = r ? drawings.filter((s) => s.id === r.drawingId || r.affected?.includes(s.sheet)) : [];
  const pending = r?.status === "pending" && d.status === "pending";
  return (
    <li id={d.id} data-request={d.status === "noted" ? undefined : d.requestId} className="record">
      {d.image ? (
        <Photo src={d.image} alt="" />
      ) : (
        <span className="noPhoto" aria-hidden>
          {d.source === "whatsapp" ? <MessageCircle /> : <Users />}
        </span>
      )}
      <div className="min-w-0">
        <div className="recordMeta">
          <StatusMark status={d.status} />
          <span>{sourceLabel(d.source)}</span>
          <time dateTime={d.createdAt}>{formatWhen(d.createdAt)}</time>
        </div>
        <h3>{d.title}</h3>
        {d.body !== d.title && <p>{d.body}</p>}
        {pending && r && (
          <p className="recordCost">
            <b>{r.feeImpact ? `${inr(r.feeImpact)} extra` : "No extra fee"}</b>
            {r.timeImpact && <span>{extraTime(r.timeImpact)}</span>}
            {sheets.map((s) => (
              <Link key={s.id} to="/drawings" hash={s.id}>
                {s.sheet}
              </Link>
            ))}
          </p>
        )}
        {!pending && (
          <p className="recordBy">
            {d.actor}, {d.actorRole === "client" ? "client" : "architect"}
            {phase ? `. ${phase.name}` : ""}
            {d.sentAt ? `. Sent ${formatWhen(d.sentAt)}` : ""}
          </p>
        )}
        <div className="actions">
          {pending && r && (
            <>
              <Link className="btn" to="/approve/$requestId" params={{ requestId: r.id }}>
                Open as {firstName(project?.clientName ?? "the client")}
              </Link>
              <CopyLink requestId={r.id} />
            </>
          )}
          <Inspect d={d} />
        </div>
      </div>
    </li>
  );
}
