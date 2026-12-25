import { create } from "zustand";
import { persist } from "zustand/middleware";
import { inr } from "./format";
import { loadRemote, remoteEnabled, saveRemote, saveClient, watchRemote, ensureFirm, loadClient } from "./remote";
import { SEED } from "./seed";
import type {
  ActorRole,
  ApprovalRequest,
  Decision,
  Drawing,
  Invoice,
  LedgerData,
  RequestKind,
} from "./types";

export interface CreateRequestInput {
  original?:string;affected?:string[];room?:string;options?:ApprovalRequest["options"];
  projectId: string;
  phaseId: string;
  title: string;
  prompt: string;
  kind: RequestKind;
  drawingId?: string;
  versionId?: string;
  image?: string;
  outOfScope?: boolean;
  feeImpact?: number;
  timeImpact?: string;
}

interface Actions {
  setActiveProject: (id: string) => void;
  approveRequest: (id: string, opts?: { comment?: string; optionId?: string; decidedBy?: string }) => void;
  requestChange: (id: string, note: string) => void;
  addComment: (id: string, comment: string) => void;
  addWhatsApp: (input: {
    projectId: string;
    phaseId: string;
    message: string;
    actor: string;
    actorRole: ActorRole;
  }) => void;
  createRequest: (input: CreateRequestInput) => string;
  createProject: (input: { name: string; clientName: string; location: string; firm: string }) => void;
  reset: () => void;
}

export type LedgerState = LedgerData & Actions;

function fresh(): LedgerData {
  return structuredClone(SEED);
}

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function requestImage(
  req: ApprovalRequest,
  drawings: Drawing[],
  optionId?: string,
) {
  const chosen = req.options?.find((o) => o.id === (optionId ?? req.selectedOptionId));
  if (chosen) return chosen.image;
  if (req.image) return req.image;
  const drawing = drawings.find((d) => d.id === req.drawingId);
  const version =
    drawing?.versions.find((v) => v.id === req.versionId) ?? drawing?.versions[0];
  return version?.image;
}

function settleDecision(
  decisions: Decision[],
  requestId: string,
  next: Omit<Decision, "id" | "projectId" | "phaseId" | "title" | "image" | "drawingId" | "requestId"> & {
    title?: string;
  },
  fallback: Decision,
) {
  let updated = false;
  const mapped = decisions.map((d) => {
    if (updated) return d;
    if (d.requestId !== requestId) return d;
    if (d.status !== "pending" && d.status !== "change_requested") return d;
    updated = true;
    return {
      ...d,
      ...next,
      title: next.title ?? d.title,
      sentAt: d.sentAt ?? d.createdAt,
      image: d.image,
      drawingId: d.drawingId,
      requestId,
    };
  });
  if (!updated) mapped.unshift(fallback);
  return mapped;
}

export const useLedger = create<LedgerState>()(
  persist(
    (set, get) => ({
      ...fresh(),
      setActiveProject: (id) => set({ activeProjectId: id }),
      approveRequest: (id, opts) => {
        const state = get();
        const req = state.requests.find((r) => r.id === id);
        if (!req || req.status !== "pending") return;
        const project = state.projects.find((p) => p.id === req.projectId);
        if (!project) return;
        const now = new Date().toISOString();
        const optionId = opts?.optionId ?? req.selectedOptionId;
        const option = req.options?.find((o) => o.id === optionId);
        const client = opts?.decidedBy?.trim() || project.clientName;

        const sheet=state.drawings.find(d=>d.id===req.drawingId);
        const rev=sheet?.versions.find(v=>v.id===req.versionId);
        if(req.versionId && (!rev || rev.status!=="pending"))return;
        if(req.options?.length&&!option)return;
        const receipt={project:project.name,firm:project.firm,phase:state.phases.find(p=>p.id===req.phaseId)?.name||"",sheet:sheet&&rev?sheet.sheet+" · "+rev.label:"",invoice:state.invoices.find(i=>i.approvalIds.includes(id))?.number||"",marks:structuredClone(rev?.marks||[])};
        const outcome = option
          ? `Chose “${option.label}”.${opts?.comment ? ` ${opts.comment}` : ""}`
          : req.kind === "change"
            ? `Agreed to the change.${req.feeImpact ? ` ${inr(req.feeImpact)} is now due.` : ""}${opts?.comment ? ` ${opts.comment}` : ""}`
            : opts?.comment
              ? opts.comment
              : "Approved, with no comments.";

        const requests = state.requests.map((r) =>
          r.id === id
            ? {
                ...r,
                status: "approved" as const,
                decidedAt: now,
                decidedBy: client, receipt,
                selectedOptionId: optionId,
                comment: opts?.comment || r.comment,
                image: option?.image ?? r.image,
              }
            : r,
        );

        const drawings = state.drawings.map((d) => {
          if (d.id !== req.drawingId) return d;
          return {
            ...d,
            versions: d.versions.map((v) => {
              if (v.id === req.versionId) return { ...v, status: "latest_approved" as const };
              if (v.status === "latest_approved") return { ...v, status: "superseded" as const };
              return v;
            }),
          };
        });

        const invoices = state.invoices.map((inv) =>
          inv.status === "draft" && inv.approvalIds.includes(id)
            ? {
                ...inv,
                status: "due" as const,
                why: `Agreed on the record. ${inr(inv.amount)} is now due, and it stays separate from the original fee.`,
              }
            : inv,
        );

        const image = requestImage(req, state.drawings, optionId);
        const decisions = settleDecision(
          state.decisions,
          id,
          {
            body: outcome,
            status: "approved",
            actor: client,
            actorRole: "client",
            source: "approval_request",
            createdAt: now,
          },
          {
            id: uid("dec"),
            projectId: req.projectId,
            phaseId: req.phaseId,
            title: option ? `${req.title}: ${option.label}` : req.title,
            body: outcome,
            status: "approved",
            actor: client,
            actorRole: "client",
            source: "approval_request",
            createdAt: now,
            image,
            drawingId: req.drawingId,
            requestId: id,
          },
        );

        set({ requests, drawings, invoices, decisions });
      },
      requestChange: (id, note) => {
        const state = get();
        const req = state.requests.find((r) => r.id === id);
        if (!req || req.status !== "pending") return;
        const project = state.projects.find((p) => p.id === req.projectId);
        if (!project) return;
        const now = new Date().toISOString();
        const trimmed = note.trim();
        if(!trimmed||req.versionId&&!state.drawings.some(d=>d.id===req.drawingId&&d.versions.some(v=>v.id===req.versionId&&v.status==="pending")))return;
        const requests = state.requests.map((r) =>
          r.id === id
            ? { ...r, status: "change_requested" as const, changeNote: trimmed, decidedAt: now, decidedBy: project.clientName }
            : r,
        );
        const image = requestImage(req, state.drawings);
        const decisions = settleDecision(
          state.decisions,
          id,
          {
            body: trimmed,
            status: "change_requested",
            actor: project.clientName,
            actorRole: "client",
            source: "approval_request",
            createdAt: now,
          },
          {
            id: uid("dec"),
            projectId: req.projectId,
            phaseId: req.phaseId,
            title: req.title,
            body: trimmed,
            status: "change_requested",
            actor: project.clientName,
            actorRole: "client",
            source: "approval_request",
            createdAt: now,
            image,
            drawingId: req.drawingId,
            requestId: id,
          },
        );
        set({ requests, decisions, invoices:state.invoices.map(i=>i.status==="draft"&&i.approvalIds.includes(id)?{...i,status:"withdrawn" as const,why:"Changes requested. No payment due."}:i) });
      },
      addComment: (id, comment) => {
        const state = get();
        const req = state.requests.find((r) => r.id === id);
        if (!req||req.status!=="pending") return;
        const project = state.projects.find((p) => p.id === req.projectId);
        if (!project) return;
        const now = new Date().toISOString();
        const trimmed = comment.trim();
        const decision: Decision = {
          id: uid("dec"),
          projectId: req.projectId,
          phaseId: req.phaseId,
          title: `Comment on ${req.title}`,
          body: trimmed,
          status: "noted",
          actor: project.clientName,
          actorRole: "client",
          source: "approval_request",
          createdAt: now,
          image: requestImage(req, state.drawings),
          drawingId: req.drawingId,
          requestId: id,
        };
        set({
          requests: state.requests.map((r) => (r.id === id ? { ...r, comment: trimmed } : r)),
          decisions: [decision, ...state.decisions],
        });
      },
      addWhatsApp: ({ projectId, phaseId, message, actor, actorRole }) => {
        const trimmed = message.trim();
        const speaker = actor.trim();
        if (!trimmed || !speaker) return;
        const first = trimmed.split("\n")[0]?.trim() ?? "Note from WhatsApp";
        const title = first.length > 88 ? `${first.slice(0, 85)}…` : first;
        const decision: Decision = {
          id: uid("dec"),
          projectId,
          phaseId,
          title,
          body: trimmed,
          status: "noted",
          actor: speaker,
          actorRole,
          source: "whatsapp",
          createdAt: new Date().toISOString(),
        };
        set({ decisions: [decision, ...get().decisions] });
      },
      createRequest: (input) => {
        const state = get();
        if (input.versionId) {
          const existing = state.requests.find(
            (r) => r.versionId === input.versionId && r.status === "pending",
          );
          if (existing) return existing.id;
          const target=state.drawings.find(d=>d.id===input.drawingId&&d.projectId===input.projectId);
          if(!target?.versions.some(v=>v.id===input.versionId&&["draft","pending"].includes(v.status)))return "";
        }
        const project = state.projects.find((p) => p.id === input.projectId);
        if (!project) return "";
        const id = uid("req");
        const now = new Date().toISOString();
        const drawing = state.drawings.find((d) => d.id === input.drawingId);
        const version = drawing?.versions.find((v) => v.id === input.versionId);
        const image = input.image ?? version?.image;
        const req: ApprovalRequest = {
          id,
          projectId: input.projectId,
          phaseId: input.phaseId,
          drawingId: input.drawingId,
          versionId: input.versionId,
          title: input.title.trim(),
          kind: input.kind,original:input.original,affected:input.affected,room:input.room,options:input.options,
          prompt: input.prompt.trim(),
          image,
          status: "pending",
          createdAt: now,
          outOfScope: input.kind === "change" ? input.outOfScope !== false : undefined,
          feeImpact: input.kind === "change" ? input.feeImpact : undefined,
          timeImpact: input.kind === "change" ? input.timeImpact?.trim() : undefined,
        };
        const decision: Decision = {
          id: uid("dec"),
          projectId: input.projectId,
          phaseId: input.phaseId,
          title: req.title,
          body:
            input.kind === "change" && input.feeImpact
              ? `${req.prompt} Fee ${inr(input.feeImpact)}${req.timeImpact ? `. ${req.timeImpact}` : ""}`
              : req.prompt,
          status: "pending",
          actor: project.architect,
          actorRole: "architect",
          source: "approval_request",
          createdAt: now,
          image,
          drawingId: input.drawingId,
          requestId: id,
        };
        const drawings = state.drawings.map((d) => {
          if (d.id !== input.drawingId) return d;
          return {
            ...d,
            versions: d.versions.map((v) =>
              v.id === input.versionId && v.status !== "latest_approved"
                ? { ...v, status: "pending" as const }
                : v,
            ),
          };
        });
        const invoices = [...state.invoices];
        if (input.kind === "change" && input.feeImpact && input.feeImpact > 0) {
          // Next number after the highest one on this project, so a new invoice never reuses or undercuts an old number.
          const n =
            Math.max(0, ...invoices.filter((inv) => inv.projectId === input.projectId).map((inv) => Number(inv.number.replace(/\D/g, "")) || 0)) + 1;
          const invoice: Invoice = {
            id: uid("inv"),
            projectId: input.projectId,
            phaseId: input.phaseId,
            number: `INV-${String(n).padStart(3, "0")}`,
            title: `Variation · ${req.title}`,
            amount: input.feeImpact,
            issuedAt: now,
            status: "draft",
            why: `This stays a draft until ${project.clientName} agrees. It is not part of the original fee.`,
            approvalIds: [id],
          };
          invoices.unshift(invoice);
        }
        set({
          requests: [req, ...state.requests],
          decisions: [decision, ...state.decisions],
          drawings,
          invoices,
        });
        return id;
      },
      createProject: ({ name, clientName, location, firm }) => {
        const id = uid("prj");
        const token = crypto.randomUUID().replace(/-/g, "");
        const project = {
          id,
          name: name.trim(),
          shortName: name.trim(),
          clientName: clientName.trim(),
          household: clientName.trim(),
          location: location.trim(),
          typology: "New project",
          architect: "",
          firm,
          cover: "",
          clientToken: token,
        };
        const phase = {
          id: uid("ph"),
          projectId: id,
          name: "Concept",
          order: 1,
          status: "current" as const,
          clientRole: "Agree the direction before drawings start.",
          span: "",
        };
        set({
          projects: [project, ...get().projects],
          phases: [...get().phases, phase],
          activeProjectId: id,
        });
      },
      reset: () => set(fresh()),
    }),
    {
      name: "ledger-mvp-v1",
      skipHydration: true,
      merge:(saved:unknown,current:LedgerState)=>{
        if(!saved)return current;
        const old=saved as LedgerData;
        const missing=SEED.projects.filter(p=>["shah","fernandes"].includes(p.id)&&!old.projects.some(x=>x.id===p.id));
        const append=<T extends {projectId:string}>(a:T[],b:T[])=>[...a,...b.filter(x=>missing.some(p=>p.id===x.projectId))];
        // The sample house can be redrawn between visits. What was decided stays.
        const redraw=<T extends {id:string;image?:string}>(a:T[],b:T[])=>a.map(x=>{const now=x.id.includes("-m-")&&b.find(y=>y.id===x.id);return now&&now.image?{...x,image:now.image}:x});
        old.requests=redraw(old.requests,SEED.requests);old.decisions=redraw(old.decisions,SEED.decisions);
        old.drawings=old.drawings.map(d=>{const now=d.projectId==="mehta"&&SEED.drawings.find(x=>x.id===d.id);return now?{...d,versions:d.versions.map(v=>{const y=now.versions.find(z=>z.id===v.id);return y&&!v.file?{...v,image:y.image,note:y.note}:v})}:d});
        return {...current,...old,projects:[...old.projects.map(p=>({...p,firm:"Made by Shreeraj Inc."})),...missing],phases:append(old.phases,SEED.phases),drawings:[...old.drawings,...SEED.drawings.filter(d=>!old.drawings.some(x=>x.projectId===d.projectId&&(d.id===x.id||d.sheet===x.sheet))&&(missing.some(p=>p.id===d.projectId)||old.projects.some(p=>p.id===d.projectId)))],decisions:append(old.decisions,SEED.decisions),requests:append(old.requests,SEED.requests),invoices:append(old.invoices,SEED.invoices)}
      },
      partialize: (state) => ({
        activeProjectId: state.activeProjectId,
        projects: state.projects,
        phases: state.phases,
        drawings: state.drawings,
        requests: state.requests,
        decisions: state.decisions,
        invoices: state.invoices,
      }),
    },
  ),
);

let remoteLive = false;
let subscribed = false;
let clientToken: string | null = null;
let applyingRemote = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function snapshot(state: LedgerState): LedgerData {
  return {
    activeProjectId: state.activeProjectId,
    projects: state.projects,
    phases: state.phases,
    drawings: state.drawings,
    requests: state.requests,
    decisions: state.decisions,
    invoices: state.invoices,
  };
}

function scheduleSave() {
  if (!remoteLive || applyingRemote) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const data = snapshot(useLedger.getState());
    const write = clientToken ? saveClient(clientToken, data) : saveRemote(data);
    void write.catch(() => {});
  }, 400);
}

function applyRemote(next: LedgerData) {
  applyingRemote = true;
  useLedger.setState(next);
  applyingRemote = false;
}

let hydratedFirm = false;

export async function hydrateLedger() {
  if (!remoteEnabled || typeof window === "undefined") return false;
  try {
    clientToken = null;
    await ensureFirm();
    const remote = await loadRemote();
    if (remote) applyRemote(remote);
    remoteLive = true;
    if (!hydratedFirm) {
      hydratedFirm = true;
      watchRemote((next) => applyRemote(next));
    }
    if (!subscribed) {
      subscribed = true;
      useLedger.subscribe(() => scheduleSave());
    }
    return true;
  } catch (err) {
    applyingRemote = false;
    throw err instanceof Error ? err : new Error("Could not open this studio.");
  }
}

export async function hydrateClient(token: string) {
  if (!remoteEnabled) return false;
  const remote = await loadClient(token);
  if (!remote) return false;
  clientToken = token;
  applyRemote(remote);
  remoteLive = true;
  if (!subscribed) {
    subscribed = true;
    useLedger.subscribe(() => scheduleSave());
  }
  return true;
}
