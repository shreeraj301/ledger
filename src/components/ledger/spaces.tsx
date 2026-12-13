import { useState, useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { useProjectData } from "@/lib/ledger/use-project";
import { useLedger } from "@/lib/ledger/store";
import { rooms, finishes, updateProject, selectedBoard } from "@/lib/ledger/spec";
import type { Board, Finish, Project, Room } from "@/lib/ledger/types";
import { Photo, StatusMark } from "./primitives";
import { StudioShell, Modal } from "./shell";
import { Picker } from "./picker";
import { Segments } from "./parts";
import { message } from "./controls";
import { Viewer } from "./drawings";
import { savePages } from "./pages";

export function Swatch({ item }: { item: Finish }) {
  return (
    <span className="sw5" style={{ transformOrigin: item.position, objectPosition: item.position }}>
      <Photo src={item.photo} alt={item.name} />
    </span>
  );
}
export function Palette({ board: b }: { board: Board }) {
  return (
    <span className="palette5">
      {b.items.map((x, i) => (
        <span key={x.id} style={{ flex: b.weights[i] }}>
          <Swatch item={x} />
          <b>{String(i + 1).padStart(2, "0")}</b>
        </span>
      ))}
    </span>
  );
}
function Info({ item: x, close }: { item: Finish; close: () => void }) {
  return (
    <Modal title={x.name} close={close}>
      <div className="stack5">
        <Photo src={x.photo} alt={x.name} className="wide5" />
        <p>
          {x.category} · {x.spec}
        </p>
        <h3>Care</h3>
        <p>{x.care}</p>
        {x.source && (
          <a className="more" href={x.source} target="_blank" rel="noreferrer">
            {x.supplier} ↗
          </a>
        )}
        <p>{x.rate || "Quote required"}</p>
      </div>
    </Modal>
  );
}
function RoomForm({ p, done }: { p: Project; done: (s: string) => void }) {
  const { drawings } = useProjectData(p.id),
    [name, set] = useState("");
  return (
    <Modal title="Add a room" close={() => done("")}>
      <form
        className="stack5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          updateProject(p.id, {
            rooms: [
              ...(p.rooms || []),
              {
                name: name.trim(),
                sheets: data.getAll("sheet").map(String),
                finishes: data.getAll("finish").map(String),
              },
            ],
          });
          done(name.trim());
        }}
      >
        <input
          className="control"
          aria-label="Room name"
          placeholder="Room name"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        {drawings.map((d) => (
          <label key={d.id} className="feeCheck">
            <input type="checkbox" name="sheet" value={d.sheet} />
            {d.sheet} · {d.title}
          </label>
        ))}
        {finishes(p).map((x) => (
          <label key={x.id} className="feeCheck">
            <input type="checkbox" name="finish" value={x.id} />
            {x.name}
          </label>
        ))}
        <button
          className="btn primary"
          disabled={
            !name.trim() || rooms(p).some((r) => r.name.toLowerCase() === name.trim().toLowerCase())
          }
        >
          Add room
        </button>
      </form>
    </Modal>
  );
}
function FinishForm({ p, close }: { p: Project; close: () => void }) {
  const { drawings } = useProjectData(p.id),
    photos = Array.from(
      new Set(
        [p.cover, ...drawings.flatMap((d) => d.versions.map((v) => v.image))].filter(Boolean),
      ),
    ),
    [photo, pick] = useState(photos[0]),
    [err, error] = useState("");
  return (
    <Modal title="Add a finish" close={close}>
      <form
        className="stack5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            get = (k: string) => String(data.get(k) || "").trim();
          if (!["Name", "Material", "Specification", "Care"].every(get))
            return error("Fill in the name, material, specification and care.");
          updateProject(p.id, {
            finishes: [
              ...(p.finishes || []),
              {
                id: crypto.randomUUID(),
                name: get("Name"),
                category: get("Material"),
                spec: get("Specification"),
                care: get("Care"),
                photo,
                position: "50% 50%",
                rate: get("Price reference"),
              },
            ],
          });
          close();
        }}
      >
        {["Name", "Material", "Specification", "Care", "Price reference"].map((k) => (
          <label key={k}>
            {k}
            <input className="control" name={k} />
          </label>
        ))}
        <Picker
          label="Project photograph"
          value={photo}
          choose={pick}
          choices={photos.map((x, i) => ({ id: x, image: x, label: "View " + (i + 1) }))}
        />
        {err}
        <button className="btn primary">Add to library</button>
      </form>
    </Modal>
  );
}
export function Rooms() {
  const { project: p, drawings, requests, decisions } = useProjectData(),
    hash = useRouterState({ select: (s) => s.location.hash }),
    [room, set] = useState(hash),
    [add, show] = useState(false),
    [detail, see] = useState<Finish>(),
    [pic, zoom] = useState("");
  useEffect(() => {
    set(hash);
    zoom("");
  }, [hash, p?.id]);
  if (!p) return null;
  const list = rooms(p),
    r = list.find((x) => x.name === room || encodeURIComponent(x.name) === room) || list[0],
    sheets = r?.sheets.flatMap((s) => drawings.filter((d) => d.sheet === s)) || [],
    related = requests.filter(
      (a) =>
        a.room === r?.name ||
        sheets.some((d) => d.id === a.drawingId || a.affected?.includes(d.sheet)),
    ),
    approved = related
      .filter((a) => a.status === "approved" && selectedBoard(a))
      .sort((a, b) => b.decidedAt!.localeCompare(a.decidedAt!))[0],
    items = approved
      ? selectedBoard(approved)!.items
      : finishes(p).filter((x) => r?.finishes.includes(x.id)),
    views = [
      ...new Set(
        [...sheets.map((d) => d.versions[0].image), ...items.map((x) => x.photo)].filter(Boolean),
      ),
    ],
    [first] = views;
  const image = views.includes(pic.replace(/^@/, "")) ? pic.replace(/^@/, "") : first;
  return (
    <StudioShell
      title="Rooms"
      action={
        <button className="btn" onClick={() => show(true)}>
          <Plus />
          Add room
        </button>
      }
    >
      {r ? (
        <div className="split5">
          <nav className="rail5" aria-label="Rooms">
            {list.map((x) => (
              <button
                key={x.name}
                aria-pressed={x === r}
                onClick={() => {
                  set(x.name);
                  zoom("");
                }}
              >
                <Photo
                  src={drawings.find((d) => d.sheet === x.sheets[0])?.versions[0]?.image || p.cover}
                  alt=""
                />
                <span>
                  {x.name}
                  <small>
                    {x.sheets.length} {x.sheets.length === 1 ? "sheet" : "sheets"}
                  </small>
                </span>
              </button>
            ))}
          </nav>
          <div className="stack5" key={r.name}>
            <div className="between">
              <h2>{r.name}</h2>
              <Link className="more" to="/materials" hash={encodeURIComponent(r.name)}>
                Material boards ↗
              </Link>
            </div>
            {image && (
              <button disabled={!drawings.length} onClick={() => zoom("@" + image)}>
                <Photo className="wide5" src={image} alt={"Enlarge " + r.name} />
              </button>
            )}
            <div className="actions mini5">
              {views.map((x) => (
                <button key={x} aria-pressed={image === x} onClick={() => zoom(x)}>
                  <Photo src={x} alt={"View " + (views.indexOf(x) + 1)} />
                </button>
              ))}
            </div>
            <h3>{approved ? "Approved finishes" : "Design palette"}</h3>
            <div className="actions mini5">
              {items.map((x) => (
                <button key={x.id} onClick={() => see(x)}>
                  <Swatch item={x} />
                  {x.name}
                </button>
              ))}
            </div>
            <div className="pair5">
              <section>
                <h3>Drawing register</h3>
                {sheets.map((d) => (
                  <Link key={d.id} className="rowlink" to="/drawings" hash={d.id}>
                    {d.sheet} · {d.title} ↗
                  </Link>
                ))}
              </section>
              <section>
                <h3>Reviews</h3>
                {!related.length && <p>No reviews yet</p>}
                {related.map((a) => (
                  <Link key={a.id} className="rowlink" to="/reviews" hash={a.id}>
                    {a.title}
                    <StatusMark status={a.status} />
                  </Link>
                ))}
              </section>
            </div>
            {decisions
              .filter(
                (x) =>
                  sheets.some((d) => d.id === x.drawingId) ||
                  related.some((a) => a.id === x.requestId),
              )
              .map((x) => (
                <Link className="rowlink" key={x.id} to="/decisions" hash={x.id}>
                  {x.title} ↗
                </Link>
              ))}
          </div>
        </div>
      ) : (
        <p className="empty">Add a room to bring drawings and finishes together.</p>
      )}
      {add && (
        <RoomForm
          p={p}
          done={(x) => {
            show(false);
            if (x) set(x);
          }}
        />
      )}
      {detail && <Info item={detail} close={() => see(undefined)} />}
      {pic.startsWith("@") && drawings.length > 0 && (
        <Viewer
          d={sheets[0] || drawings[0]}
          version={(sheets[0] || drawings[0]).versions[0]}
          initial="Photo"
          photo={pic.slice(1)}
          close={() => zoom(pic.slice(1))}
        />
      )}
    </StudioShell>
  );
}
function initialBoard(p: Project, r: Room, b: boolean): Board {
  const variants: Record<string, Record<string, string>> = {
    mehta: { Courtyard: "210", Staircase: "213", Kitchen: "413", Study: "213" },
    iyer: { "Living room": "412", "Guest room": "412", "Main bedroom": "012", Dining: "031" },
    shah: { Courtyard: "012", Entrance: "312", Balcony: "302" },
    fernandes: { Veranda: "231", "Living hall": "324", "Guest suite": "243", Roof: "30" },
  };
  const lib = finishes(p),
    alternate = variants[p.id]?.[r.name];
  const ids =
      b && alternate
        ? alternate.split("")
        : r.finishes.length
          ? r.finishes
          : lib.slice(0, 3).map((x) => x.id),
    items = ids.flatMap((id) => lib.filter((x) => x.id === id));
  if (b && !alternate && items.length) {
    const alt = lib.find((x) => !ids.includes(x.id));
    if (alt) items[items.length - 1] = alt;
    items.reverse();
  }
  return {
    room: r.name,
    items,
    weights: items.map((_, i) => (i === 0 ? 5 : i === 1 ? 3 : 2)),
    label:
      items.length > 1
        ? items
            .slice(0, 2)
            .map((x) => x.name)
            .join(" & ")
        : b
          ? "Option B"
          : "Option A",
  };
}
export function Materials() {
  const { project: p, phases, id, requests } = useProjectData(),
    hash = useRouterState({ select: (s) => s.location.hash });
  const [room, set] = useState(hash),
    [mode, change] = useState("A"),
    [detail, see] = useState<Finish>(),
    [modal, show] = useState(""),
    [q, find] = useState("");
  useEffect(() => {
    if (!hash.startsWith("finish-")) set(hash);
    if (p && hash.startsWith("finish-")) see(finishes(p).find((a) => "finish-" + a.id === hash));
  }, [id, hash]);
  if (!p) return null;
  const list = rooms(p),
    r = list.find((x) => x.name === room || encodeURIComponent(x.name) === room) || list[0],
    lib = finishes(p);
  const get = (k: string) => p.boards?.[r.name + k] || initialBoard(p, r, k === "B"),
    board = r && get(mode),
    choices = r ? [get("A"), get("B")] : [],
    phase = phases.find((x) => x.status === "current") || phases.at(-1),
    compare = mode === "Compare",
    prior = requests.filter((x) => x.room === r?.name && x.options?.[0].board),
    waiting = prior.some((x) => x.status === "pending");
  function save(changes: Partial<Board>) {
    updateProject(id, { boards: { ...p!.boards, [r.name + mode]: { ...board, ...changes } } });
  }
  function move(a: number, b: number) {
    const items = [...board.items],
      weights = [...board.weights];
    items.splice(b, 0, items.splice(a, 1)[0]);
    weights.splice(b, 0, weights.splice(a, 1)[0]);
    save({ items, weights });
  }
  function issue() {
    useLedger.getState().createRequest({
      projectId: id,
      phaseId: phase!.id,
      kind: "options",
      options: choices.map((b, i) => ({
        id: i ? "B" : "A",
        image: b.items[0].photo,
        label: b.label,
        note: b.items.map((x) => x.name + " · " + x.spec).join(" / "),
        board: b,
      })),
      title: r.name + " finishes",
      prompt:
        "Which combination should we carry into the drawings? This selection does not authorise a purchase.",
      room: r.name,
    });
    show("");
    window.dispatchEvent(
      new CustomEvent("ledger-notice", { detail: "Added to homeowner reviews" }),
    );
  }
  const pair = (
    <div className="pair5">
      {choices.map((b, i) => (
        <div className="stack5" key={i}>
          <Palette board={b} />
          <h3>{b.label}</h3>
          {b.items.map((x) => (
            <p key={x.id}>
              {x.name} · {x.spec}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <StudioShell
      title="Materials"
      action={
        <button className="btn" onClick={() => show("finish")}>
          <Plus />
          Add finish
        </button>
      }
    >
      {r ? (
        <div className="stack5">
          <div className="between">
            <div className="actions">
              <Picker
                label="Room"
                choices={list.map((x) => ({ id: x.name, label: x.name }))}
                value={r.name}
                choose={set}
              />
              <Segments label="Board" value={mode} set={change} items={["A", "B", "Compare"]} />
            </div>
            <div className="actions">
              <button
                className="btn"
                onClick={() =>
                  savePages(
                    p,
                    choices.map((b) => ({
                      title: r.name + " · " + b.label,
                      board: b,
                      lines: b.items.map((x) => x.name + " · " + x.spec),
                    })),
                  ).catch(() => message("Could not export boards"))
                }
              >
                Save PDF
              </button>
              <button
                className="btn primary"
                disabled={
                  waiting ||
                  !phase ||
                  choices.some((b) => !b.items.length || !b.label.trim()) ||
                  choices[0].label.trim() === choices[1].label.trim() ||
                  (JSON.stringify(choices[0].items) === JSON.stringify(choices[1].items) &&
                    String(choices[0].weights) === String(choices[1].weights))
                }
                onClick={() => show("issue")}
              >
                {waiting ? "In review" : "Send for review"}
              </button>
            </div>
          </div>
          {compare ? (
            pair
          ) : (
            <div className="work5">
              <section className="stack5">
                <Palette board={board} />
                <input
                  maxLength={72}
                  className="name5"
                  aria-label="Board title"
                  value={board.label}
                  onChange={(e) => save({ label: e.target.value })}
                />
                {board.items.map((x, i) => (
                  <div
                    key={x.id}
                    className="matrow5"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const j = parseInt(e.dataTransfer.getData("text/plain"));
                      if (board.items[j]) move(j, i);
                    }}
                  >
                    <button onClick={() => see(x)}>
                      {i + 1} · {x.name}
                      <small>{x.spec}</small>
                    </button>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      aria-label={x.name + " proportion"}
                      value={board.weights[i]}
                      onChange={(e) =>
                        save({
                          weights: board.weights.map((w, j) =>
                            j === i ? Number(e.target.value) : w,
                          ),
                        })
                      }
                    />
                    <div className="actions">
                      <button
                        className="icon"
                        disabled={!i}
                        aria-label={"Move " + x.name + " left"}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowLeft />
                      </button>
                      <button
                        className="icon"
                        disabled={i === board.items.length - 1}
                        aria-label={"Move " + x.name + " right"}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowRight />
                      </button>
                      <button
                        className="icon"
                        aria-label={"Remove " + x.name}
                        onClick={() =>
                          save({
                            items: board.items.filter((y) => y !== x),
                            weights: board.weights.filter((_, j) => j !== i),
                          })
                        }
                      >
                        <X />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
              <aside className="stack5 panel5">
                <h3>Project finishes</h3>
                <input
                  className="control"
                  aria-label="Find finishes"
                  placeholder="Find a finish"
                  value={q}
                  onChange={(e) => find(e.target.value)}
                />
                {lib
                  .filter((x) =>
                    (x.name + x.spec + x.category).toLowerCase().includes(q.toLowerCase()),
                  )
                  .map((x) => (
                    <div className="between" key={x.id}>
                      <button className="tile5" onClick={() => see(x)}>
                        <Swatch item={x} />
                        <span>
                          {x.name}
                          <small>{x.category}</small>
                        </span>
                      </button>
                      <button
                        aria-label={"Add " + x.name}
                        className="icon"
                        disabled={board.items.some((y) => y.id === x.id) || board.items.length >= 6}
                        onClick={() =>
                          save({ items: [...board.items, x], weights: [...board.weights, 2] })
                        }
                      >
                        <Plus />
                      </button>
                    </div>
                  ))}
              </aside>
            </div>
          )}
          {prior.map((x) => (
            <Link className="rowlink" key={x.id} to="/reviews" hash={x.id}>
              {x.title} · {selectedBoard(x)?.label || "View request"} ↗
              <StatusMark status={x.status} />
            </Link>
          ))}
        </div>
      ) : (
        <Link className="more" to="/rooms">
          Add a room to start a board ↗
        </Link>
      )}
      {modal === "issue" && (
        <Modal wide title={r.name + " · Review boards"} close={() => show("")}>
          {pair}
          <p>Both boards will be saved with the request. No purchase or fee is included.</p>
          <button className="btn primary" onClick={issue}>
            Issue both boards
          </button>
        </Modal>
      )}
      {modal === "finish" && <FinishForm p={p} close={() => show("")} />}
      {detail && <Info item={detail} close={() => see(undefined)} />}
    </StudioShell>
  );
}
