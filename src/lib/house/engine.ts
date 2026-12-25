import * as T from "three";
import { FACES, FACES_UP, house as build } from "./house.js";
import { kit } from "./kit.js";
import { PLACES, placeAt, type PlaceId } from "./places";

type View = { az: number; el: number; x: number; y: number; z: number; w: number };
export type Show = "now" | "both" | "next";
/** What has been lifted away: nothing, the roof, or the roof and the first floor. */
export type Level = 0 | 1 | 2;

const HOME: View = { az: -0.66, el: 0.6, x: 0.1, y: 1.1, z: 0.6, w: 35 };
/** With the roof on, the house is taller than the ground floor alone. */
const WHOLE = { x: 0.3, y: 2.3, z: 0.4, w: 38 };
/** Closer, on the storey over the bedrooms. */
const UPSTAIRS = { x: 3.1, y: 3.2, z: -0.5, w: 24.5 };
/** Top of the first floor, where its walls sink to. */
const FLOOR = 3.42;
const FACING = FACES as Record<string, number[]>;
const FACING_UP = FACES_UP as Record<string, number[]>;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

export interface House {
  open(place: PlaceId | null): void;
  show(state: Show): void;
  /** Places whose change was agreed. They show what was agreed until opened. */
  settle(places: PlaceId[]): void;
  /** Lift the house open to a level. `near` moves the view in on the first floor. */
  level(to: Level, near: boolean): void;
  /** Where the line between now and next sits, 0 to 1 across the free part of the view. */
  divide(at: number): void;
  /** Space covered by the panel, so the house stays centred in what is left. */
  cover(right: number, bottom: number): void;
  night(on: boolean): void;
  zoom(by: number): void;
  turn(x: number, y: number): void;
  reset(): void;
  destroy(): void;
  readonly canvas: HTMLCanvasElement;
}

/** Draws the house into `host`. Renders only while something moves. Throws when the browser has no WebGL. */
export function createHouse(
  host: HTMLElement,
  {
    onPick,
    onFrame,
    opened,
  }: {
    /** Start with the ground floor already open. */
    opened: boolean;
    onPick(place: PlaceId): void;
    onFrame(project: (at: [number, number, number]) => { x: number; y: number }): void;
  },
): House {
  const canvas = document.createElement("canvas");
  const R = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  R.setClearColor(0, 0);
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;

  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 160);
  const sky = new T.HemisphereLight(0xffffff, 0xc9b49a, 1);
  const sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 1,
    far: 60,
  });
  sun.shadow.camera.updateProjectionMatrix();
  const sharp = Math.min(R.capabilities.maxTextureSize, host.clientWidth < 740 ? 2048 : 4096);
  sun.shadow.mapSize.set(sharp, sharp);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2;
  scene.add(sky, sun);
  // Lamps, for the evening
  const lamps = [
    [6.7, 1.9, -4.95, 20],
    [-6.3, 2.2, 4.2, 18],
    [-6.3, 2.2, -0.2, 16],
    [-6.3, 2.2, -5.4, 18],
    [0, 2.2, 5.6, 16],
    [6.6, 2.4, -0.3, 16],
    [5.6, 2, 5.4, 12],
  ].map(([x, y, z, power]) => {
    const l = new T.PointLight(0xffb04a, power, 8, 1.6);
    l.position.set(x, y, z);
    l.visible = false;
    scene.add(l);
    return l;
  });

  const K = kit("true");
  build(K);
  const { groups } = (K as unknown as { bake(s: T.Scene): unknown }).bake(scene) as {
    groups: Record<string, T.Group>;
  };
  const walls = Object.keys(groups).flatMap((name) => /^wall-(\w+)-cut$/.exec(name)?.[1] ?? []);
  const wallsUp = Object.keys(groups).flatMap((name) => /^up-(\w+)-cut$/.exec(name)?.[1] ?? []);
  const roofs = ["roof-verandah", "roof-hall", "roof-court"].map((name) => groups[name]);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const start = opened || still.matches ? HOME : { ...HOME, ...WHOLE };
  const goal: View = { ...start };
  const now: View = {
    ...start,
    az: still.matches ? HOME.az : HOME.az - 0.32,
    w: still.matches ? HOME.w : start.w * 1.12,
  };
  const pad = { right: 0, bottom: 0 };
  const padGoal = { right: 0, bottom: 0 };
  let place: PlaceId | null = null;
  let state: Show = "now";
  let line = 0.5;
  let dark = false;
  let settled: PlaceId[] = [];
  // 0 is the whole house, 1 has the roof off, 2 has the first floor off too
  let lift = opened ? 2 : 0;
  let liftGoal = lift;
  let width = 1;
  let height = 1;
  let frame = 0;
  let last = 0;
  let dead = false;

  function light() {
    sun.position.set(-10, 20, 9);
    sun.color.set(dark ? 0x9fb6ff : 0xfff0d8);
    sun.intensity = dark ? 1.1 : 2.3;
    sky.color.set(dark ? 0x7f95c4 : 0xfffdf6);
    sky.groundColor.set(dark ? 0x3a3328 : 0xe2d6c4);
    sky.intensity = dark ? 1.3 : 2.15;
    for (const l of lamps) l.visible = dark;
    stale = true;
  }

  /** Each picture keeps its own shadows, so dragging the line does not draw them again. */
  const shadows: Partial<Record<string, { map: T.WebGLRenderTarget; key: string }>> = {};
  let stale = true;
  const shown = (p: PlaceId, proposed: boolean) => (p === place ? proposed : settled.includes(p));

  /** Walls between the viewer and the rooms are cut low, and each room shows its before or its after. */
  function arrange(proposed: boolean) {
    const s = Math.sin(now.az);
    const c = Math.cos(now.az);
    const sinkAt = (l: number) => clamp((l - 0.45) / 0.3, 0, 1);
    const sink = sinkAt(lift - 1);
    const rise = (t: number) => 34 * t * t * t;
    const tall = place ? PLACES[place].walls : [];
    let key = "";
    const set = (name: string, on: boolean) => {
      if (groups[name]) groups[name].visible = on;
      key += on ? 1 : 0;
    };
    for (const w of walls) {
      const f = FACING[w];
      const far = f ? f[0] * s + f[1] * c < 0.05 : tall.includes(+w);
      const full = far || sink < 1;
      set(`wall-${w}-full`, full);
      set(`wall-${w}-cut`, !full);
      groups[`wall-${w}-full`].scale.y = far ? 1 : 1 - sink * 0.8;
    }
    for (const [p, a, b] of [
      ["study", "study", "puja"],
      ["kitchen", "kitchen-now", "kitchen-next"],
      ["stair", "stair-now", "stair-next"],
      ["court", "court-now", "court-next"],
    ] as const) {
      const on = shown(p, proposed);
      set(a, !on);
      set(b, on);
    }
    set("tree", shown("court", proposed) && place !== "study" && place !== "stair");
    set("landing", place === "stair");
    // The first floor: its walls sink the same way, then all of it leaves in one piece.
    const away = clamp((lift - 1) * 1.6, 0, 1);
    const sunk = sinkAt(lift);
    for (const w of wallsUp) {
      const f = FACING_UP[w];
      const far = f ? f[0] * s + f[1] * c < 0.05 : false;
      const full = far || sunk < 1;
      const height = far ? 1 : 1 - sunk * 0.74;
      set(`up-${w}-full`, away < 1 && full);
      set(`up-${w}-cut`, away < 1 && !full);
      groups[`up-${w}-full`].scale.y = height;
      groups[`up-${w}-full`].position.y = FLOOR * (1 - height) + rise(away);
      groups[`up-${w}-cut`].position.y = rise(away);
    }
    groups.upper.position.y = rise(away);
    set("upper", away < 1);
    const top = clamp(lift * 1.25, 0, 1);
    groups["roof-upper"].position.y = rise(top);
    set("roof-upper", top < 1);
    roofs.forEach((g, i) => {
      const t = clamp((lift - 1) * 1.6 - 0.15 - i * 0.2, 0, 1);
      g.position.y = rise(t);
      set(g.name, t < 1);
    });
    // The bedroom lamps go upstairs with the light.
    const up = clamp((lift - 0.2) / 0.5, 0, 1) * (1 - clamp((lift - 1.1) / 0.4, 0, 1));
    lamps[0].position.y = 1.9 + 3 * up;
    lamps[6].position.y = 2 + 3 * up;
    key += lift.toFixed(3) + dark;
    const slot = place && proposed ? "next" : "now";
    const kept = shadows[slot];
    if (kept && kept.key === key && !stale) {
      sun.shadow.map = kept.map;
      R.shadowMap.needsUpdate = false;
      return;
    }
    sun.shadow.map = kept?.map ?? null;
    R.shadowMap.needsUpdate = true;
    redo = { slot, key };
  }
  let redo: { slot: string; key: string } | null = null;
  function draw() {
    R.render(scene, cam);
    if (redo && sun.shadow.map)
      shadows[redo.slot] = { map: sun.shadow.map as T.WebGLRenderTarget, key: redo.key };
    redo = null;
  }

  function lens() {
    const freeW = Math.max(120, width - pad.right);
    const freeH = Math.max(120, height - pad.bottom);
    // The house keeps its size in the space the panel leaves free.
    const w =
      now.w *
      Math.max(1, freeW / freeH / 1.47) *
      (width / freeW) *
      (place ? 1 : freeW < 740 ? 0.86 : clamp(1240 / freeW, 1, 1.2));
    const h = (w * height) / width;
    const dx = (pad.right / width) * w * 0.5;
    // On a phone the title sits above the house, so the house centres in what is left below it.
    const above = !place && freeW < 740 ? 168 : 0;
    const dy = ((pad.bottom - above) / height) * h * 0.5;
    Object.assign(cam, {
      left: -w / 2 + dx,
      right: w / 2 + dx,
      top: h / 2 - dy,
      bottom: -h / 2 - dy,
    });
    const c = Math.cos(now.el);
    cam.position.set(
      now.x + 60 * Math.sin(now.az) * c,
      now.y + 60 * Math.sin(now.el),
      now.z + 60 * Math.cos(now.az) * c,
    );
    cam.lookAt(now.x, now.y, now.z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  const point = new T.Vector3();
  function render(time: number) {
    frame = 0;
    if (dead || !width) return;
    const dt = last ? clamp((time - last) / 1000, 0.002, 0.1) : 1 / 60;
    last = time;
    const step = still.matches ? 1 : 1 - Math.exp(-dt * (held.size ? 34 : 7));
    let moving = false;
    for (const k of Object.keys(goal) as (keyof View)[]) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0004) {
        now[k] += d * step;
        moving = true;
      } else now[k] = goal[k];
    }
    for (const k of ["right", "bottom"] as const) {
      const d = padGoal[k] - pad[k];
      if (Math.abs(d) > 0.3) {
        pad[k] += d * step;
        moving = true;
      } else pad[k] = padGoal[k];
    }
    if (lift !== liftGoal) {
      const d = liftGoal - lift;
      lift =
        still.matches || Math.abs(d) < 0.002
          ? liftGoal
          : lift + Math.sign(d) * Math.min(Math.abs(d), dt / 1.4);
      moving = true;
    }
    lens();
    if (state === "both" && place) {
      const x = Math.round((width - pad.right) * line);
      R.setScissorTest(true);
      R.setScissor(0, 0, x, height);
      arrange(false);
      draw();
      R.setScissor(x, 0, width - x, height);
      arrange(true);
      draw();
      R.setScissorTest(false);
    } else {
      arrange(!!place && state === "next");
      draw();
    }
    // Markers wait until the rooms can be seen.
    host.toggleAttribute("data-bare", lift > 1.8);
    onFrame((at) => {
      point.fromArray(at).project(cam);
      return { x: ((point.x + 1) * width) / 2, y: ((1 - point.y) * height) / 2 };
    });
    stale = false;
    if (moving) wake();
    else last = 0;
  }
  function wake() {
    if (!frame && !dead) frame = requestAnimationFrame(render);
  }

  function aim(to: Partial<View>) {
    if (to.az !== undefined)
      to.az = now.az + Math.atan2(Math.sin(to.az - now.az), Math.cos(to.az - now.az));
    Object.assign(goal, to);
    wake();
  }
  function home() {
    if (!place) return aim({ ...HOME, ...[WHOLE, UPSTAIRS, HOME][liftGoal] });
    aim({ ...PLACES[place].view });
  }
  function zoom(by: number) {
    goal.w = clamp(goal.w * by, 3.4, 40);
    wake();
  }
  function turn(x: number, y: number) {
    goal.az += x;
    goal.el = clamp(goal.el + y, 0.16, 1.5);
    wake();
  }

  // Drag turns, pinch and ctrl-wheel zoom, a tap opens a room.
  const held = new Map<number, [number, number]>();
  let travel = 0;
  const ray = new T.Raycaster();
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    held.set(e.pointerId, [e.clientX, e.clientY]);
    travel = held.size > 1 ? 100 : 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    const from = held.get(e.pointerId);
    if (!from) return;
    const dx = e.clientX - from[0];
    const dy = e.clientY - from[1];
    travel += Math.abs(dx) + Math.abs(dy);
    held.set(e.pointerId, [e.clientX, e.clientY]);
    if (held.size > 1) {
      const other = [...held].find(([id]) => id !== e.pointerId)![1];
      const size = Math.hypot(other[0] - e.clientX, other[1] - e.clientY);
      if (size > 8) zoom(Math.hypot(other[0] - from[0], other[1] - from[1]) / size);
    } else if (travel > 4) turn(-dx * 0.0062, dy * 0.0062);
  });
  const drop = (e: PointerEvent) => {
    const tap = e.type === "pointerup" && travel < 6 && held.size === 1;
    held.delete(e.pointerId);
    if (!tap || liftGoal !== 2) return;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - box.left)) / box.width - 1,
        1 - (2 * (e.clientY - box.top)) / box.height,
      ),
      cam,
    );
    const hit = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.6), point);
    const room = hit && placeAt(hit.x, hit.z);
    if (room) onPick(room.id);
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0012, -0.38, 0.38)));
    },
    { passive: false },
  );

  const size = new ResizeObserver(() => {
    const box = host.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(4600000 / width / height)));
    R.setSize(width, height, false);
    if (!frame) render(performance.now());
  });
  host.prepend(canvas);
  light();
  size.observe(host);

  return {
    canvas,
    open(next) {
      if (next === place) return;
      place = next;
      home();
    },
    show(next) {
      state = next;
      wake();
    },
    settle(next) {
      settled = next;
      wake();
    },
    level(to, near) {
      liftGoal = to;
      if (place || (to === 1 && !near)) return wake();
      const { x, y, z, w } = [WHOLE, UPSTAIRS, HOME][to];
      aim({ x, y, z, w });
    },
    divide(at) {
      line = at;
      wake();
    },
    cover(right, bottom) {
      padGoal.right = right;
      padGoal.bottom = bottom;
      wake();
    },
    night(on) {
      if (dark === on) return;
      dark = on;
      light();
      wake();
    },
    zoom,
    turn,
    reset: home,
    destroy() {
      dead = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      scene.traverse((o) => {
        const m = o as T.Mesh;
        m.geometry?.dispose();
        (m.material as T.Material | undefined)?.dispose();
      });
      Object.values(shadows).forEach((s) => s?.map.dispose());
      R.dispose();
      canvas.remove();
    },
  };
}
