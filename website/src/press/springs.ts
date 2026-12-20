import { $, $$, clamp, ease, fitCanvas, mix, TAU, type View } from "./shared";
import { objects } from "./edition";

// hanging position, width, angle and attachment point within each photograph
const rig = [
  [7, 0.083, 0.529, 170, -0.17, 0.604, 0.073],
  [2, 0.229, 0.246, 174, 0.18, 0.48, 0.198],
  [11, 0.361, 0.177, 132, -0.36, 0.69, 0.075],
  [6, 0.497, 0.199, 119, 0, 0.49, 0.035],
  [8, 0.644, 0.182, 146, 0.035, 0.55, 0.293],
  [1, 0.775, 0.239, 118, 0.1, 0.684, 0.213],
  [5, 0.921, 0.515, 166, -0.05, 0.566, 0.06],
];
const portraitPositions = [
  [0.1, 0.294, 16],
  [0.232, 0.183, 17],
  [0.365, 0.281, 13],
  [0.506, 0.187, 15],
  [0.643, 0.296, 16.5],
  [0.776, 0.185, 11.7],
  [0.898, 0.278, 15.3],
];
interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  latched: boolean;
}
export function integrate(body: Body, dt: number, stiffness: number) {
  const steps = Math.ceil(dt * 120),
    step = dt / steps;
  for (let j = 0; j < steps; j++) {
    body.vx += (-stiffness * body.x - 4.1 * body.vx) * step;
    body.vy += (-158 * body.y - 6.67 * body.vy) * step;
    body.x += body.vx * step;
    body.y += body.vy * step;
  }
  if (Math.hypot(body.x, body.y, body.vx / 8, body.vy / 12) < 0.11) {
    body.x = body.y = body.vx = body.vy = 0;
    return false;
  }
  return true;
}
export function makeSprings(refresh: () => void, openDialog: (s: string) => void) {
  const canvas = $<HTMLCanvasElement>("#springs"),
    g = canvas.getContext("2d")!;
  const elements = $$<HTMLButtonElement>("#charms button");
  const title = $("#finish-title"),
    footer = $(".ending");
  const bodies = elements.map<Body>(() => ({ x: 0, y: 0, vx: 0, vy: 0, latched: false }));
  let view: View;
  let pull: { pointer: number; i: number; x: number; y: number; time: number; dragged: boolean } | undefined;
  let suppress = false;
  elements.forEach((el, i) => {
    const body = bodies[i];
    el.addEventListener("pointerdown", (ev) => {
      if (!ev.isPrimary || ev.button !== 0) return;
      suppress = false;
      el.setPointerCapture(ev.pointerId);
      pull = {
        pointer: ev.pointerId,
        i,
        x: ev.clientX - body.x,
        y: ev.clientY - body.y,
        time: ev.timeStamp,
        dragged: false,
      };
      body.vx = body.vy = 0;
      el.style.zIndex = "2";
    });
    el.addEventListener("pointermove", (ev) => {
      if (!pull || ev.pointerId !== pull.pointer) return;
      const dx = ev.clientX - pull.x,
        dy = ev.clientY - pull.y;
      if (!pull.dragged && Math.hypot(dx - body.x, dy - body.y) < 5) return;
      pull.dragged = true;
      const dt = clamp((ev.timeStamp - pull.time) / 1000, 0.008, 0.084);
      const x = clamp(dx, -view.w * 0.29, view.w * 0.29);
      const y = clamp(dy, -view.h * 0.17, view.h * 0.47);
      const limit = view.h * 1.2;
      body.vx = clamp((x - body.x) / dt, -limit, limit);
      body.vy = clamp((y - body.y) / dt, -limit, limit);
      body.x = x;
      body.y = y;
      pull.time = ev.timeStamp;
      refresh();
    });
    function release(e: PointerEvent) {
      if (pull?.pointer !== e.pointerId) return;
      suppress = pull.dragged;
      if (e.timeStamp - pull.time > 75) body.vx = body.vy = 0;
      pull = undefined;
      el.style.zIndex = "";
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      refresh();
    }
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("lostpointercapture", release);
    el.addEventListener("click", (e) => {
      if (e.detail && suppress) {
        suppress = false;
        return;
      }
      if (i === 3 || i === 6) {
        openDialog("make");
        return;
      }
      if (view.quiet) return;
      body.vx = (i % 2 ? -1 : 1) * view.h * 0.56;
      body.vy = view.h * 0.93;
      refresh();
    });
  });
  function resize(v: View) {
    view = v;
    fitCanvas(canvas, v.w, v.h, v.dpr);
    elements.forEach((el, i) => {
      el.style.width = dimension(i) + "px";
    });
  }
  function dimension(i: number) {
    return view.portrait
      ? (Math.min(view.w, view.h * 0.663) * portraitPositions[i][2]) / 100
      : Math.min(view.w / 1657, view.h / 949) * rig[i][3];
  }
  function draw(t: number, dt: number, moved: boolean) {
    const { w, h, portrait, quiet } = view;
    const show = ease(t, 23.7, 25.15);
    if (moved) {
      title.style.opacity = footer.style.opacity = String(show);
      title.style.translate = "0 " + (1 - show) * h * 0.06 + "px";
    }
    let active = false;
    const k = canvas.width / w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineCap = "round";
    g.lineJoin = "round";
    elements.forEach((el, i) => {
      const [asset, rx, ry, , rotation, ax, ay] = rig[i];
      const [u, v] = portrait ? portraitPositions[i] : [rx, ry];
      const anchor = portrait ? u * w : i === 0 ? w * 0.175 : i === 6 ? w * 0.827 : w * u;
      const width = dimension(i),
        height = (width * objects[asset][3]) / objects[asset][2];
      const body = bodies[i];
      const start = 23.67 + i * 0.106;
      const fall = ease(t, start, start + 0.86);
      el.hidden = fall === 0;
      if (t < start + 0.63) {
        body.latched = false;
        body.x = body.y = body.vx = body.vy = 0;
      } else if (!body.latched && !quiet) {
        body.latched = true;
        body.vx = (i % 2 ? 1 : -1) * h * (portrait ? 0.16 : 0.53);
        body.vy = h * (portrait ? 0.35 : 1.11);
      }
      if (pull?.i !== i) {
        if (quiet) body.x = body.y = body.vx = body.vy = 0;
        else if (integrate(body, dt, i === 0 || i === 6 ? 34 : 57)) active = true;
      }
      if (!fall) return;
      const a =
        rotation +
        clamp(body.x / (h * 0.32), -0.84, 0.84) * (i % 2 ? 0.62 : 0.82) +
        (i % 2 ? 1 : -1) * 0.54 * (1 - fall);
      const c = Math.cos(a),
        s = Math.sin(a);
      const cx = mix(anchor + (i % 2 ? 1 : -1) * width * 0.65, w * u, fall) + body.x;
      const cy = mix(-height * 0.65, h * v, fall) + body.y;
      const x = cx + (ax - 0.5) * width * c - (ay - 0.5) * height * s;
      const y = cy + (ax - 0.5) * width * s + (ay - 0.5) * height * c;
      el.style.transform =
        "translate3d(" + (cx - width / 2) + "px," + (cy - height / 2) + "px,0) rotate(" + a + "rad)";
      if (y < 0) return;
      const turns = Math.max(4, Math.round((v * h - 0.31 * height) / Math.max(10, h * 0.021)));
      const radius = clamp(h * 0.0075, 2.1, portrait ? 4 : 11);
      const count = turns * 13;
      g.beginPath();
      for (let j = 0; j <= count; j++) {
        const f = j / count,
          phase = TAU * turns * f;
        const spread = Math.min(1, f * 26, (1 - f) * 25);
        const xx = mix(anchor, x, f) + Math.sin(phase) * radius * spread;
        const yy = mix(-4, y, f) + Math.cos(phase) * radius * 0.62 * spread;
        g.lineTo(xx, yy);
      }
      g.strokeStyle = i === 3 || i === 6 ? "#005de4" : "#151b22";
      g.lineWidth = clamp(radius * 0.39, 1, 3);
      g.stroke();
      g.beginPath();
      g.arc(x, y, radius * 0.93, 0, TAU);
      g.lineWidth *= 0.71;
      g.stroke();
    });
    return active;
  }
  return { resize, draw };
}
