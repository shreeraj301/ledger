import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { PLACES, hasHouse, placeOf, type PlaceId } from "@/lib/house/places";
import type { Level, Show } from "@/lib/house/engine";
import type { ApprovalRequest } from "@/lib/ledger/types";
import { extraTime, firstName, formatDay, inr } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import { CopyLink, StatusMark } from "@/components/ledger/primitives";
import { StudioShell } from "@/components/ledger/shell";
import { TimelinePage } from "@/components/ledger/timeline";
import { HouseView, type Marker } from "./house-view";

/** The project's first screen. A project without a model keeps its photo overview. */
export function HomePage() {
  const { project } = useProjectData();
  return hasHouse(project?.id) ? <HousePage /> : <TimelinePage />;
}

const LABEL: Record<PlaceId, string> = {
  stair: "Staircase",
  study: "Study",
  court: "Courtyard",
  kitchen: "Kitchen",
};
const markerState = (r: ApprovalRequest): Marker["state"] =>
  r.status === "approved" ? "agreed" : r.status === "change_requested" ? "changes" : "waiting";

function HousePage() {
  const { project, phases, requests, drawings, invoices } = useProjectData();
  const [place, setPlace] = useState<PlaceId | null>(null);
  const [show, setShow] = useState<Show>("now");
  const heading = useRef<HTMLHeadingElement>(null);

  const placed = requests.filter((r) => placeOf(r));
  const req = place ? placed.find((r) => placeOf(r) === place) : undefined;
  const waiting = requests.filter((r) => r.status === "pending");
  const settled = placed.filter((r) => r.status === "approved").map((r) => placeOf(r)!);
  const current = phases.find((p) => p.status === "current");

  function open(next: PlaceId | null) {
    const from = place;
    const target = placed.find((r) => placeOf(r) === next);
    pick(2);
    setPlace(next);
    setShow(target?.status === "approved" ? "next" : "both");
    if (next) requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    else
      setTimeout(() =>
        document
          .querySelector<HTMLElement>(`[data-place="${from}"]`)
          ?.focus({ preventScroll: true }),
      );
  }

  // The whole house first. Then it opens once by itself: the roof, a look at the first floor, the ground floor.
  const [level, setLevel] = useState<Level>(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : 0,
  );
  const opening = useRef(level === 0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready || !opening.current || level === 2) return;
    const t = setTimeout(() => setLevel(level === 0 ? 1 : 2), level === 0 ? 1300 : 2500);
    return () => clearTimeout(t);
  }, [level, ready]);
  function pick(next: Level) {
    opening.current = false;
    setLevel(next);
  }

  useEffect(() => {
    if (!place) return;
    const key = (e: KeyboardEvent) =>
      e.key === "Escape" && !document.querySelector("dialog[open]") && open(null);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  if (!project) return null;
  const markers: Marker[] = placed.map((r) => {
    const id = placeOf(r)!;
    return {
      place: id,
      state: markerState(r),
      label: id === "study" && r.status === "approved" ? PLACES.study.pair.next : LABEL[id],
    };
  });
  const client = firstName(project.clientName);
  const invoice =
    req && invoices.find((i) => i.approvalIds.includes(req.id) && i.status !== "withdrawn");
  const sheets = req
    ? req.affected?.length
      ? drawings.filter((d) => req.affected!.includes(d.sheet))
      : drawings.filter((d) => d.id === req.drawingId)
    : [];

  return (
    <StudioShell title="House" full>
      <HouseView
        place={place}
        show={show}
        markers={markers}
        settled={settled}
        level={level}
        onLevel={pick}
        onReady={() => setReady(true)}
        onOpen={open}
        panel=".housePanel, .waitingCard"
      >
        {!place && (
          <div className="houseName">
            <h1>{project.shortName.split(",")[0]}</h1>
            <p>{project.location}</p>
            {current && (
              <p className="houseStage">
                <span className="stageDots" aria-hidden>
                  {phases.map((p) => (
                    <i key={p.id} data-status={p.status} />
                  ))}
                </span>
                {current.name}, stage {phases.indexOf(current) + 1} of {phases.length}
              </p>
            )}
          </div>
        )}
        {!place && (
          <section className="waitingCard" aria-label={`Waiting on ${client}`}>
            <h2>{waiting.length ? `Waiting on ${client}` : `Nothing waiting on ${client}`}</h2>
            {waiting.map((r) => {
              const id = placeOf(r);
              const body = (
                <>
                  <span>
                    <b>{r.title}</b>
                    <small>
                      {r.feeImpact ? `${inr(r.feeImpact)} extra if agreed` : "No extra fee"}
                    </small>
                  </span>
                  <ArrowRight aria-hidden />
                </>
              );
              return id ? (
                <button type="button" key={r.id} data-place={id} onClick={() => open(id)}>
                  {body}
                </button>
              ) : (
                <Link key={r.id} to="/approve/$requestId" params={{ requestId: r.id }}>
                  {body}
                </Link>
              );
            })}
          </section>
        )}
        {req && (
          <section className="housePanel" aria-labelledby="place-title" key={req.id}>
            <button
              type="button"
              className="panelClose"
              aria-label="Back to the house"
              onClick={() => open(null)}
            >
              <X />
            </button>
            <StatusMark
              status={req.status}
              label={
                req.status === "pending"
                  ? `Waiting on ${client}`
                  : req.status === "approved"
                    ? "Agreed"
                    : "Changes asked"
              }
            />
            <h2 id="place-title" ref={heading} tabIndex={-1}>
              {req.title}
            </h2>
            <CompareSwitch place={place!} show={show} set={setShow} />
            <p>
              {req.status === "change_requested" && req.changeNote ? req.changeNote : req.prompt}
            </p>
            <dl className="cost">
              <div>
                <dt>Extra fee</dt>
                <dd>{req.feeImpact ? inr(req.feeImpact) : "None"}</dd>
              </div>
              <div>
                <dt>Extra time</dt>
                <dd>{req.timeImpact ? extraTime(req.timeImpact) : "None"}</dd>
              </div>
            </dl>
            {sheets.length > 0 && (
              <p className="sheetRefs">
                {sheets.map((d) => (
                  <Link key={d.id} to="/drawings" hash={d.id}>
                    {d.sheet}{" "}
                    {(d.versions.find((v) => v.id === req.versionId) ?? d.versions[0])?.label}
                    <ArrowUpRight aria-hidden />
                  </Link>
                ))}
                <small>The sheet is what gets agreed. The house only shows it.</small>
              </p>
            )}
            {req.status === "pending" ? (
              <div className="panelActions">
                <CopyLink requestId={req.id} />
                <Link
                  className="btn primary"
                  to="/approve/$requestId"
                  params={{ requestId: req.id }}
                >
                  Open as {client} <ArrowRight aria-hidden />
                </Link>
              </div>
            ) : (
              <div className="panelDone">
                {req.status === "approved" && req.decidedAt && (
                  <p>
                    {req.decidedBy ?? project.clientName} agreed on {formatDay(req.decidedAt)}.
                  </p>
                )}
                {invoice && (
                  <Link className="rowlink" to="/billing" hash={invoice.id}>
                    <span>
                      {invoice.number}
                      <small>
                        {invoice.status === "due"
                          ? "Due"
                          : invoice.status === "paid"
                            ? "Paid"
                            : "Draft"}
                      </small>
                    </span>
                    <b>{inr(invoice.amount)}</b>
                  </Link>
                )}
                <Link className="btn" to="/approve/$requestId" params={{ requestId: req.id }}>
                  See the record <ArrowRight aria-hidden />
                </Link>
              </div>
            )}
          </section>
        )}
      </HouseView>
    </StudioShell>
  );
}

export function CompareSwitch({
  place,
  show,
  set,
}: {
  place: PlaceId;
  show: Show;
  set: (s: Show) => void;
}) {
  const pair = PLACES[place].pair;
  const options: [Show, string][] = [
    ["now", pair.now],
    ["both", "Compare"],
    ["next", pair.next],
  ];
  return (
    <div className="switch" role="group" aria-label="What the house shows">
      {options.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={show === id} onClick={() => set(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
