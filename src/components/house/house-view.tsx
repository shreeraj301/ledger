import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { PLACES, type PlaceId } from "@/lib/house/places";
import type { House, Level, Show } from "@/lib/house/engine";

export interface Marker {
  place: PlaceId;
  label: string;
  state: "waiting" | "agreed" | "changes";
}

/** Top to bottom, the way the house stands. */
const LEVELS = ["Whole house", "First floor", "Ground floor"];
const isDark = () => document.documentElement.classList.contains("dark");

/**
 * The house, its markers and the line between now and next. It loads after the page, so the words come first.
 * Without WebGL it shows a picture of the same view; every action lives outside this component, so nothing is lost.
 */
export function HouseView({
  place,
  show,
  markers = [],
  settled,
  level = 2,
  onLevel,
  onReady,
  onOpen,
  panel,
  children,
}: {
  place: PlaceId | null;
  show: Show;
  markers?: Marker[];
  /** Places where the change was agreed. */
  settled: PlaceId[];
  /** How far the house is open. */
  level?: Level;
  /** Without it there is no way to change floors here. */
  onLevel?: (level: Level) => void;
  /** The house is on the screen. */
  onReady?: () => void;
  onOpen?: (place: PlaceId | null) => void;
  /** The element that covers part of the house, so the view can move out from under it. */
  panel?: string;
  children?: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const house = useRef<House | null>(null);
  const pins = useRef(new Map<PlaceId, HTMLButtonElement>());
  const [ready, setReady] = useState<"loading" | "on" | "picture">("loading");
  const [line, setLine] = useState(50);
  // The view stays put while the house opens by itself, and moves in when someone picks a floor.
  const chosen = useRef(false);
  const latest = useRef({ place, onOpen, onReady, markers });
  latest.current = { place, onOpen, onReady, markers };

  useEffect(() => {
    let gone = false;
    void import("@/lib/house/engine")
      .then(({ createHouse }) => {
        if (gone || !host.current) return;
        house.current = createHouse(host.current, {
          opened: !!latest.current.place,
          onPick(id) {
            const { onOpen: open, markers: list } = latest.current;
            if (list.some((m) => m.place === id)) open?.(id);
          },
          onFrame(project) {
            for (const [id, el] of pins.current) {
              const { x, y } = project(PLACES[id].at);
              el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
            }
          },
        });
        house.current.canvas.setAttribute("aria-hidden", "true");
        house.current.night(isDark());
        setReady("on");
        latest.current.onReady?.();
      })
      .catch(() => !gone && setReady("picture"));
    const theme = new MutationObserver(() => house.current?.night(isDark()));
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => {
      gone = true;
      theme.disconnect();
      house.current?.destroy();
      house.current = null;
    };
  }, []);

  useEffect(() => house.current?.open(place), [place, ready]);
  useEffect(() => house.current?.show(show), [show, ready]);
  const agreed = settled.join();
  useEffect(
    () => house.current?.settle(agreed ? (agreed.split(",") as PlaceId[]) : []),
    [agreed, ready],
  );
  useEffect(() => house.current?.level(level, chosen.current), [level, ready]);
  useEffect(() => house.current?.divide(line / 100), [line, ready]);

  // Keep the house centred in the space the panel leaves.
  useEffect(() => {
    if (!panel || !host.current) return;
    const measure = () => {
      const el = document.querySelector<HTMLElement>(panel);
      const box = host.current?.getBoundingClientRect();
      if (!box) return;
      const r = el?.getBoundingClientRect();
      // A small card in the corner covers nothing that matters; a full-width sheet or a side panel does.
      const beside = r && r.left > box.left + box.width * 0.3;
      const under = r && !beside && r.top > box.top + 80;
      const right =
        beside && !el!.classList.contains("waitingCard") ? Math.max(0, box.right - r.left) : 0;
      const bottom = under ? Math.max(0, box.bottom - r.top) : 0;
      house.current?.cover(right, bottom);
      host.current?.style.setProperty("--cover-right", right + "px");
      host.current?.style.setProperty("--cover-bottom", bottom + "px");
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(host.current);
    const el = document.querySelector(panel);
    if (el) watch.observe(el);
    return () => watch.disconnect();
  }, [panel, place, ready]);

  const pair = place ? PLACES[place].pair : undefined;
  const picture = place ? `${place}-${show === "next" ? "next" : "now"}` : "house";

  return (
    <div ref={host} className="houseView" data-ready={ready} data-open={place ?? undefined}>
      {ready === "picture" && (
        <img className="housePicture" src={`/house/${picture}.webp`} alt="" />
      )}
      {ready === "picture" && show === "both" && (
        <img
          className="housePicture"
          src={`/house/${place}-next.webp`}
          alt=""
          style={{ clipPath: `inset(0 0 0 ${line}%)` }}
        />
      )}
      {!place &&
        ready === "on" &&
        markers.map((m) => (
          <button
            key={m.place}
            type="button"
            className="pin"
            data-state={m.state}
            data-place={m.place}
            ref={(el) => {
              if (el) pins.current.set(m.place, el);
              else pins.current.delete(m.place);
            }}
            onClick={() => onOpen?.(m.place)}
          >
            <span>
              {m.state === "agreed" ? <Check aria-hidden /> : <i aria-hidden />}
              {m.label}
              <span className="sr-only">
                {m.state === "agreed"
                  ? ", agreed"
                  : m.state === "changes"
                    ? ", changes asked"
                    : ", waiting"}
              </span>
            </span>
          </button>
        ))}
      {pair && show === "both" && (
        <div className="divide" style={{ "--at": line / 100 } as React.CSSProperties}>
          <span className="divideLine" aria-hidden>
            <b>{pair.now}</b>
            <i />
            <b>{pair.next}</b>
          </span>
          <input
            type="range"
            min={4}
            max={96}
            value={line}
            aria-label={`Slide between the ${pair.now.toLowerCase()} and the ${pair.next.toLowerCase()}`}
            onChange={(e) => setLine(+e.target.value)}
          />
        </div>
      )}
      {children}
      {onLevel && !place && ready === "on" && (
        <div className="houseLevels" role="group" aria-label="What to see">
          {LEVELS.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={level === i}
              onClick={() => {
                chosen.current = true;
                onLevel(i as Level);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {ready === "on" && (
        <div className="houseTools" role="group" aria-label="Move the house">
          <button
            type="button"
            aria-label="Turn left"
            onClick={() => house.current?.turn(Math.PI / 6, 0)}
          >
            <Turn />
          </button>
          <button
            type="button"
            aria-label="Turn right"
            onClick={() => house.current?.turn(-Math.PI / 6, 0)}
          >
            <Turn flip />
          </button>
          <button type="button" aria-label="Closer" onClick={() => house.current?.zoom(0.8)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 12h14M12 5v14" />
            </svg>
          </button>
          <button type="button" aria-label="Further" onClick={() => house.current?.zoom(1.25)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M5 12h14" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function Turn({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 5v5h5M4.6 10A8 8 0 1 1 4 13.5" />
    </svg>
  );
}
