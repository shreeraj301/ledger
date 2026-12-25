import {Walk} from "./time"
import { plot, plots, picture } from "@/lib/ledger/atlas";
import { Collapsible, CollapsibleTrigger, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import { ChevronDown, ArrowRight } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Resizable, ResizableHandle, ResizablePanel } from "@ui-sdk/react/resizable";
import {
  Camera,
  Plus,
  Minus,
  Maximize2,
  PanelRight,
  PanelLeft,
  MoveUpRight,
  SquarePen,
  Search,
  ArrowLeft,
} from "lucide-react";
import type { Drawing } from "@/lib/ledger/types";
import { useProjectData } from "@/lib/ledger/use-project";
import { formatDay } from "@/lib/ledger/format";
import { Viewer } from "./drawings";
import { Photo, StatusMark } from "./primitives";
import { Segments } from "./parts";
import { Link } from "@tanstack/react-router";
import { Sheet } from "./sheet";
import { Clear } from "./controls";

export function Workspace({ drawings, hash }: { drawings: Drawing[]; hash: string }) {
  const { project, requests, decisions } = useProjectData();
  const [id, choose] = useState(() => {
    try {
      return hash || localStorage.getItem("sheet4-" + project?.id) || "";
    } catch {
      return hash;
    }
  });
  const d =
    drawings.find((x) => x.id === id) || drawings.find((x) => x.sheet === "A-101") || drawings[0];
  const [visible, pin] = useState(true);
  const [query, find] = useState(""),
    [rev, set] = useState(() => {
      try {
        return Number(sessionStorage.getItem("revision4-" + d.id)) || 0;
      } catch {
        return 0;
      }
    }),
    [left, toggle] = useState(true),
    [right, inspect] = useState(true);
  const [mode, show] = useState("Plan"),
    [camera, point] = useState(""),
    [zoom, scale] = useState(1),
    [full, open] = useState("");
  const [mobile, narrow] = useState(() => typeof window !== "undefined" && innerWidth < 1100);
  useEffect(() => {
    const resize = () => narrow(innerWidth < 1100);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.removeItem("revision4-" + d.id);
    } catch {}
  }, [d.id]);
  const thumbRail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = thumbRail.current,
      selected = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && selected && mobile) {
      el.scrollLeft =
        selected.offsetLeft - el.offsetLeft - (el.clientWidth - selected.clientWidth) / 2;
    }
  }, [mobile, d.id, left]);
  const touch = useRef({ distance: 0, scale: 1 });
  const area = useRef<HTMLDivElement>(null),
    drag = useRef<number[]>([]);
  const v = d.versions[rev] || d.versions[0],
    plan = d.id === "dr-m-plan",
    hasViews = plan && v.label === "Rev B";
  const spot = plot(d),
    legend = plots(d.projectId),
    base = legend[0]?.[0] === d.sheet && (!plan || hasViews);
  const pins = (base ? legend : spot ? [spot] : [])
    .filter((p, i, a) => a.findIndex((x) => x[2] === p[2]) === i)
    .map((p) => ({
      id: p[0],
      label: plan && !hasViews ? "Earlier layout" : p[3],
      src: base ? picture(p[2]) : v.image,
      left: base ? p[4] : 51,
      top: base ? p[5] : 52,
    }));
  const current = pins.find((p) => p.id === camera) || pins[0];
  const nearby = drawings.find(
    (x) => x.sheet === (base ? current?.id : spot?.[6]) && x.id !== d.id,
  );
  const back = drawings.find((x) => x.sheet === legend[0]?.[0]);
  const records = drawings.filter(
    (x) => x.id !== d.id && (x.sheet === spot?.[6] || back === x || (base && x === nearby)),
  );
  const entries = decisions.filter(
    (x) =>
      x.drawingId === d.id ||
      (x.requestId && requests.some((r) => r.versionId === v.id && x.requestId === r.id)),
  );
  const req = requests.find((r) => r.versionId === v.id);
  function reset() {
    point("");
    show("Plan");
    scale(1);
  }
  function change(x: Drawing) {
    find("");
    choose(x.id);
    set(0);
    reset();
    try {
      localStorage.setItem("sheet4-" + project?.id, x.id);
    } catch {}
    if (mobile)
      requestAnimationFrame(() => {
        area.current?.scrollIntoView({ block: "center" });
        document
          .querySelector(".sheetLinks [aria-pressed=true]")
          ?.scrollIntoView({ block: "nearest", inline: "center" });
      });
  }
  const index = (
    <div className="sheetIndex">
      <div className="indexLine">
        Sheets <small>{drawings.length}</small>
      </div>
      <div className="find">
        <Search />
        <input
          aria-label="Filter sheets"
          value={query}
          placeholder="Find a sheet"
          onChange={(e) => find(e.target.value)}
        />
        {query && <Clear reset={() => find("")} />}
      </div>
      <div className="sheetLinks" ref={thumbRail}>
        {drawings
          .filter((x) => (x.sheet + " " + x.title).toLowerCase().includes(query.toLowerCase()))
          .map((x) => (
            <button key={x.id} aria-pressed={x.id === d.id} onClick={() => change(x)}>
              <span className="thumbSheet">
                <Sheet drawing={x} version={x.versions[0]} />
              </span>
              <code>{x.sheet}</code>
              <span>{x.title}</span>
            </button>
          ))}
      </div>
      {!drawings.some((x) =>
        (x.sheet + " " + x.title).toLowerCase().includes(query.toLowerCase()),
      ) && <small>No matching sheets</small>}
    </div>
  );
  const info = (
    <div className="inspector4">
      <div className="indexLine">Sheet details</div>
      <StatusMark status={v.status === "latest_approved" ? "approved" : v.status} />
      <h3>{d.title}</h3>
      <p>{v.note}</p><Walk key={v.id} d={d} v={v}/>
      {!v.file && (
        <button
          className="roomView"
          onClick={() => {
            cameraView(current?.id || "");
            area.current?.scrollIntoView({ block: "center" });
          }}
        >
          <Photo src={current?.src || v.image} alt="" sizes="240px" eager />
          <span>
            <Camera />
            {plan && !hasViews ? "Earlier layout" : current?.label || "See view"}
          </span>
        </button>
      )}
      {records.length > 0 && (
        <Collapsible defaultOpen className="related">
          <CollapsibleTrigger>
            Linked sheets <ChevronDown size={14} />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            {records.map((x) => (
              <button className="record4" onClick={() => change(x)} key={x.id}>
                <span>
                  {x.sheet} · {x.title}
                </span>
                <ArrowRight />
              </button>
            ))}
          </CollapsiblePanel>
        </Collapsible>
      )}
      <h4>Revisions</h4>
      {d.versions.map((a, i) => (
        <button
          key={a.id}
          className="revision4"
          aria-pressed={a.id === v.id}
          onClick={() => {
            set(i);
            reset();
          }}
        >
          <span>{a.label}</span>
          <small>{formatDay(a.uploadedAt)}</small>
        </button>
      ))}
      {req && (
        <Link className="record4" to="/approve/$requestId" params={{ requestId: req.id }}>
          Review record <MoveUpRight />
        </Link>
      )}
      {entries.length > 0 && (
        <>
          <h4>Decisions</h4>
          {entries.slice(0, 3).map((e) => (
            <Link key={e.id} className="record4" to="/decisions" hash={e.id}>
              {e.title}
              <MoveUpRight />
            </Link>
          ))}
        </>
      )}
    </div>
  );
  function cameraView(id: string) {
    show("Views");
    point(id);
    scale(1);
  }
  function step(i: number) {
    const index = pins.findIndex((p) => p.id === current?.id);
    cameraView(pins[(index + i + pins.length) % pins.length].id);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        full ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]") ||
        (e.target as Element)?.closest("input,textarea,[role=radiogroup],[role=separator],select")
      )
        return;
      if (e.key === "+" || e.key === "=") zoomBy(zoom + 0.5);
      if (e.key === "-") zoomBy(zoom - 0.5);
      if (e.key === "0") zoomBy(1);
      if (e.key === "Escape") reset();
      if (mode === "Views" && pins.length > 1 && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomBy(zoom + (e.deltaY < 0 ? 0.25 : -0.25));
      }
    };
    const gesture = touch.current;
    const pinch = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        gesture.distance = 0;
        return;
      }
      e.preventDefault();
      let [a, b] = Array.from(e.touches),
        distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (!gesture.distance) {
        gesture.distance = distance;
        gesture.scale = Number(el.dataset.scale) || 1;
      } else scale(Math.max(1, Math.min(4, (gesture.scale * distance) / gesture.distance)));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("touchmove", pinch, { passive: false });
    el.addEventListener("touchend", pinch);
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchmove", pinch);
      el.removeEventListener("touchend", pinch);
    };
  }, [zoom, mobile, left, right]);
  function zoomBy(n: number) {
    let next = Math.max(1, Math.min(4, n)),
      el = area.current;
    scale(next);
    if (el) {
      let x = (el.scrollLeft + el.clientWidth / 2) / zoom,
        y = (el.scrollTop + el.clientHeight / 2) / zoom;
      requestAnimationFrame(() => {
        el.scrollLeft = x * next - el.clientWidth / 2;
        el.scrollTop = y * next - el.clientHeight / 2;
      });
    }
  }
  const canvas = (
    <div className="canvas4">
      <div className="canvasTitle">
        <div>
          <code>{d.sheet}</code>
          <span>{d.title}</span>
        </div>
        <span>{v.label}</span>
      </div>
      <div
        ref={area}
        className="viewport4"
        data-zoom={zoom > 1}
        data-scale={zoom}
        onPointerDown={(e) => {
          if (zoom === 1 || e.pointerType === "touch" || (e.target as Element).closest("button"))
            return;
          let el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY, el.scrollLeft, el.scrollTop];
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !drag.current.length) return;
          let [x, y, a, b] = drag.current;
          e.currentTarget.scrollTo(a + x - e.clientX, b + y - e.clientY);
        }}
        onPointerUp={() => (drag.current = [])}
      >
        <div className="mat4" style={{ width: zoom * 100 + "%", minHeight: zoom * 100 + "%" }}>
          <div className="paper4" key={v.id + mode + camera}>
            {mode === "Views" ? (
              <Photo
                src={current?.src || v.image}
                sizes="100vw"
                eager
                alt={current?.label || d.title}
              />
            ) : (
              <>
                <Sheet drawing={d} version={v} />
                {visible &&
                  !v.file &&
                  pins.map((p) => (
                    <button
                      key={p.id}
                      className={"cam4 " + (base ? "" : "singlePin")}
                      style={{ top: p.top + "%", left: p.left + "%" }}
                      aria-label={"View " + p.label}
                      data-tip={p.label}
                      onClick={() => cameraView(p.id)}
                    >
                      <Camera />
                    </button>
                  ))}
              </>
            )}
          </div>
        </div>
      </div>
      {mode === "Views" && (
        <div className="viewStrip">
          <button className="more" onClick={reset}>
            <ArrowLeft />
            Sheet
          </button>
          <span aria-live="polite">{current?.label || d.title}</span>
          {pins.length > 1 && (
            <div className="actions">
              <button className="icon" aria-label="Previous view" onClick={() => step(-1)}>
                <ArrowLeft />
              </button>
              <button className="icon" aria-label="Next view" onClick={() => step(1)}>
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="canvasFoot">
        <div className="actions">
          <button
            className="icon"
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => zoomBy(zoom - 0.5)}
          >
            <Minus />
          </button>
          <button aria-label={Math.round(zoom * 100) + "%, fit to view"} onClick={() => zoomBy(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            className="icon"
            aria-label="Zoom in"
            disabled={zoom === 4}
            onClick={() => zoomBy(zoom + 0.5)}
          >
            <Plus />
          </button>
        </div>
        {!v.file && (
          <Segments
            items={[{ value: "Plan", label: "Sheet" }, "Views"]}
            label="Drawing view"
            value={mode}
            set={(s) => {
              show(s);
              scale(1);
              point("");
            }}
          />
        )}
        <div className="actions">
          {d.versions.length > 1 && (
            <button className="more" onClick={() => open("Compare")}>
              Compare
            </button>
          )}
          <button
            aria-label="Full screen"
            className="icon"
            onClick={() => open(mode === "Views" ? "Photo" : "Sheet")}
          >
            <Maximize2 />
          </button>
        </div>
      </div>
    </div>
  );
  const panes = (
    <Resizable className="panes4" autoSaveId="ledger-4-layout">
      <ResizablePanel id="sheets" defaultSize="213px" minSize="182px" maxSize="320px" collapsible>
        {index}
      </ResizablePanel>
      <ResizableHandle className="split4" aria-label="Resize sheet index" />
      <ResizablePanel id="work" minSize={38}>
        {canvas}
      </ResizablePanel>
      <ResizableHandle className="split4" aria-label="Resize inspector" />
      <ResizablePanel id="details" defaultSize="237px" minSize="192px" maxSize="380px" collapsible>
        {info}
      </ResizablePanel>
    </Resizable>
  );
  return (
    <div className="workspace4">
      <div className="tools4">
        <button
          className="icon"
          aria-label="Sheet index"
          aria-pressed={left}
          onClick={() => toggle(!left)}
        >
          <PanelLeft />
        </button>
        {mode === "Plan" && !!pins.length && !v.file && (
          <button
            className="icon pinControl"
            aria-label={visible ? "Hide viewpoints" : "Show viewpoints"}
            aria-pressed={visible}
            onClick={() => pin(!visible)}
          >
            <Camera />
          </button>
        )}
        {nearby && mode === "Views" && (
          <button className="more jumpSheet" onClick={() => change(nearby)}>
            {nearby.sheet}
            <ArrowRight />
          </button>
        )}
        <button className="more" onClick={() => open("Sheet")}>
          <SquarePen />
          {v.status === "pending" || v.status === "draft" ? "Mark up" : "Inspect sheet"}
        </button>
        <button
          className="icon"
          aria-label="Sheet details"
          aria-pressed={right}
          onClick={() => inspect(!right)}
        >
          <PanelRight />
        </button>
      </div>
      {mobile ? (
        <>
          {left && index}
          {canvas}
          {right && info}
        </>
      ) : left && right ? (
        panes
      ) : (
        <div className="sim4">
          {left && index}
          {canvas}
          {right && info}
        </div>
      )}
      {full && (
        <Viewer
          d={d}
          version={v}
          photo={full === "Photo" ? current?.src : undefined}
          initial={full}
          close={() => open("")}
        />
      )}
    </div>
  );
}
