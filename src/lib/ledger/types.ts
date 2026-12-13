export type PhaseStatus = "completed" | "current" | "upcoming";
export type VersionStatus = "latest_approved" | "pending" | "superseded" | "draft";
export type RequestKind = "drawing" | "options" | "change";
export type RequestStatus = "pending" | "approved" | "change_requested";
export type DecisionStatus = "approved" | "pending" | "change_requested" | "noted";
export type DecisionSource = "whatsapp" | "approval_request" | "meeting" | "note";
export type InvoiceStatus = "paid" | "due" | "draft" | "withdrawn";
export type ActorRole = "architect" | "client";

export type Finish={id:string;name:string;category:string;spec:string;photo:string;position:string;care:string;rate?:string;source?:string;supplier?:string}
export type Room={name:string; sheets:string[]; finishes:string[]}
export type Board={room:string;items:Finish[];weights:number[];label:string}
export interface Project {
  boards?:Record<string,Board>;
  finishes?:Finish[];
  rooms?:Room[];
  documents?:{label:string;detail:string;type:string}[];
  id: string;
  name: string;
  shortName: string;
  clientName: string;
  household: string;
  location: string;
  typology: string;
  architect: string;
  firm: string;
  cover: string;
  clientToken?: string;
}

export interface Phase {
  id: string;
  projectId: string;
  name: string;
  order: number;
  status: PhaseStatus;
  clientRole: string;
  span: string;
}

export interface Mark {
 id:string; tool:string; points:number[][]; body:string; author:string; at:string; resolved?:string
}
export interface DrawingVersion {
 file?:{key:string;name:string;page:number;width:number;height:number};
 marks?:Mark[];

  id: string;
  label: string;
  image: string;
  note: string;
  uploadedAt: string;
  status: VersionStatus;
}

export interface Drawing {
  id: string;
  projectId: string;
  phaseId: string;
  title: string;
  sheet: string;
  discipline?:string;
  versions: DrawingVersion[];
}

export interface RequestOption {
  board?:Board;
  id: string;
  label: string;
  image: string;
  note: string;
}

export interface ApprovalRequest {
  group?:string;
  deadline?:string;
  followUp?:string;
  original?:string;
  affected?:string[];
  room?:string;
  responses?:{actor:string;body:string;at:string}[];
  id: string;
  projectId: string;
  phaseId: string;
  drawingId?: string;
  versionId?: string;
  title: string;
  kind: RequestKind;
  prompt: string;
  image?: string;
  options?: RequestOption[];
  selectedOptionId?: string;
  status: RequestStatus;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  comment?: string;
  receipt?: {project:string; firm:string; phase:string; sheet:string; invoice:string; marks:Mark[]};
  corrections?:{at:string;body:string;actor:string}[];
  changeNote?: string;
  outOfScope?: boolean;
  feeImpact?: number;
  timeImpact?: string;
}

export interface Decision {
  versionId?:string;
  related?:string;
  amendments?:{body:string;at:string}[];
  id: string;
  projectId: string;
  phaseId: string;
  title: string;
  body: string;
  status: DecisionStatus;
  actor: string;
  actorRole: ActorRole;
  source: DecisionSource;
  createdAt: string;
  sentAt?: string;
  image?: string;
  drawingId?: string;
  requestId?: string;
}

export interface Invoice {
  id: string;
  projectId: string;
  phaseId: string;
  number: string;
  title: string;
  amount: number;
  payment?:{date:string;reference:string};
  issuedAt: string;
  status: InvoiceStatus;
  why: string;
  approvalIds: string[];
}

export interface LedgerData {
  activeProjectId: string;
  projects: Project[];
  phases: Phase[];
  drawings: Drawing[];
  requests: ApprovalRequest[];
  decisions: Decision[];
  invoices: Invoice[];
}
