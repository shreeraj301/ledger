import type { ApprovalRequest } from "@/lib/ledger/types";

/** Where a decision happens in the house. A place without a decision gets no marker. */
export type PlaceId = "stair" | "study" | "court" | "kitchen";

export interface Place {
  id: PlaceId;
  /** Marker point, in metres. */
  at: [number, number, number];
  /** The room on the plan: x from, z from, x to, z to. */
  room: [number, number, number, number];
  /** Camera when the place is open: middle of the view, turn, tilt, width of view, height it looks at. */
  view: { x: number; z: number; az: number; el: number; w: number; y: number };
  /** Inside walls that stand full height behind this room. */
  walls: number[];
  /** What stood there before, and what is proposed. */
  pair: { now: string; next: string };
}

export const PLACES: Record<PlaceId, Place> = {
  stair: {
    id: "stair",
    at: [7.3, 1.1, 0.7],
    room: [3.9, -2.7, 9.5, 2.1],
    view: { x: 7.0, z: -0.1, az: -0.66, el: 0.6, w: 9.4, y: 1.7 },
    walls: [16, 17],
    pair: { now: "Solid risers", next: "Open risers" },
  },
  study: {
    id: "study",
    at: [6.15, 1.7, -5.0],
    room: [3.9, -7.2, 8.4, -2.7],
    view: { x: 6.2, z: -4.95, az: -1.02, el: 0.62, w: 8.6, y: 1.05 },
    walls: [],
    pair: { now: "Study", next: "Puja room" },
  },
  court: {
    id: "court",
    at: [-0.5, 4.5, -0.4],
    room: [-3.9, -3.9, 3.9, 3.9],
    view: { x: 0, z: 0.1, az: -0.66, el: 0.66, w: 12.5, y: 1.2 },
    walls: [],
    pair: { now: "Closed hall", next: "Courtyard" },
  },
  kitchen: {
    id: "kitchen",
    at: [-6.2, 1.9, -5.35],
    room: [-8.7, -7.2, -3.9, -2.9],
    view: { x: -6.2, z: -5.05, az: -0.66, el: 0.62, w: 8.4, y: 1 },
    walls: [5],
    pair: { now: "Rev A", next: "Rev B" },
  },
};

const BY_REQUEST: Record<string, PlaceId> = {
  "req-m-stair": "stair",
  "req-m-puja": "study",
  "req-m-concept": "court",
  "req-m-kit": "kitchen",
};

export const hasHouse = (projectId?: string) => projectId === "mehta";
export const placeOf = (req?: Pick<ApprovalRequest, "id">) =>
  req ? BY_REQUEST[req.id] : undefined;
export const placeAt = (x: number, z: number) =>
  Object.values(PLACES).find(({ room: r }) => x > r[0] && z > r[1] && x < r[2] && z < r[3]);
