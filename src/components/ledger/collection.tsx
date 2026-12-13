import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ArrowLeft, ArrowRight, Images } from "lucide-react";
import { plots, picture } from "@/lib/ledger/atlas";
import { useProjectData } from "@/lib/ledger/use-project";
import { Photo } from "./primitives";
import { Modal } from "./shell";

export function Collection() {
  const { project, drawings, requests } = useProjectData();
  const [index, goto] = useState(-1);
  const strip = useRef<HTMLDivElement>(null);
  const start = useRef(0);
  const views = plots(project?.id || "")
    .filter((x, i, a) => a.findIndex((p) => p[2] === x[2]) === i)
    .map((p) => ({ src: picture(p[2]), name: p[3], sheet: p[0], request: "" }));
  if (project?.id === "mehta") {
    views.push(
      { src: picture("mehta-living"), name: "Living room, Rev A", sheet: "A-101", request: "" },
      { src: picture("mehta-kitchen-early"), name: "Kitchen, Rev A", sheet: "ID-04", request: "" },
      {
        src: picture("mehta-garden"),
        name: "Garden option",
        sheet: "",
        request:
          requests.find((r) => r.options?.some((o) => o.image === picture("mehta-garden")))?.id ||
          "",
      },
    );
  }
  const n = views.length,
    active = views[index],
    drawing = drawings.find((x) => x.sheet === active?.sheet);
  const next = (d: number) => goto((i) => (i + d + n) % n);
  useEffect(() => {
    if (index < 0) return;
    strip.current?.children[index]?.scrollIntoView({ block: "nearest", inline: "center" });
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        next(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, n]);
  if (!project || !n) return null;
  return (
    <>
      <button
        className="photoJump galleryJump"
        aria-label={"Open " + n + " project views"}
        onClick={() =>
          goto(
            Math.max(
              0,
              views.findIndex((x) => x.src === project.cover),
            ),
          )
        }
      >
        <Images />
        {n} views
      </button>
      {active &&
        createPortal(
          <Modal
            title={project.shortName.split(",")[0] + " · " + active.name}
            wide
            close={() => goto(-1)}
          >
            <div className="collection4">
              <div
                className="frame4"
                onTouchStart={(e) => (start.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  const dx = e.changedTouches[0].clientX - start.current;
                  if (Math.abs(dx) > 55) next(dx < 0 ? 1 : -1);
                }}
              >
                <Photo key={active.src} src={active.src} sizes="100vw" eager alt={active.name} />
              </div>
              <div className="between">
                <div className="actions">
                  <button className="icon" aria-label="Previous image" onClick={() => next(-1)}>
                    <ArrowLeft />
                  </button>
                  <code aria-live="polite">
                    {index + 1} / {n}
                  </code>
                  <button className="icon" aria-label="Next image" onClick={() => next(1)}>
                    <ArrowRight />
                  </button>
                </div>
                {drawing ? (
                  <Link
                    className="more"
                    to="/drawings"
                    hash={drawing.id}
                    onClick={() => {
                      const version = drawing.versions.findIndex((x) => x.image === active.src);
                      if (version > 0)
                        try {
                          sessionStorage.setItem("revision4-" + drawing.id, String(version));
                        } catch {}
                    }}
                  >
                    {drawing.sheet} <ArrowUpRight />
                  </Link>
                ) : active.request ? (
                  <Link
                    className="more"
                    to="/approve/$requestId"
                    params={{ requestId: active.request }}
                  >
                    Review <ArrowUpRight />
                  </Link>
                ) : null}
              </div>
              <div className="film4" ref={strip}>
                {views.map((p, i) => (
                  <button
                    aria-label={p.name}
                    aria-pressed={i === index}
                    key={p.src}
                    onClick={() => goto(i)}
                  >
                    <Photo src={p.src} sizes="90px" alt="" />
                  </button>
                ))}
              </div>
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}
