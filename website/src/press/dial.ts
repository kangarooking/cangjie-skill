import { $, $$, ease, smooth, mod, damp, pulse, TAU, fitCanvas, arc, type View } from "./shared";
import { pieces } from "./edition";

export function makeDial(refresh: () => void) {
  const face = $("#face"),
    pin = $("#pin"),
    tick = $<HTMLCanvasElement>("#ticks"),
    sweep = $<HTMLCanvasElement>("#sweep");
  const title = $("span", pin),
    label = $("small", pin),
    art = $$(".specimen");
  let hover = -1,
    angle = -Math.PI / 2,
    last = -1;
  let cx = 0,
    cy = 0;
  art.forEach((node, i) => {
    const point = () => {
        hover = i;
        refresh();
      },
      restore = () => {
        hover = -1;
        refresh();
      };
    node.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") point();
    });
    node.addEventListener("pointerleave", restore);
    node.addEventListener("focus", () => {
      if (node.matches(":focus-visible")) point();
    });
    node.addEventListener("blur", restore);
  });
  function resize(view: View) {
    cx = face.offsetLeft;
    cy = face.offsetTop;
    fitCanvas(tick, tick.offsetWidth, tick.offsetHeight, view.dpr);
    fitCanvas(sweep, view.w, view.h, Math.min(1.5, view.dpr));
  }
  function hand(t: number, dt: number, view: View) {
    const phase = hover >= 0 && t < 2.65 ? hover : t < 0.99 ? 0 : t < 2.08 ? 3 : 10;
    const aim = pieces[phase];
    const resting =
      -Math.PI / 2 +
      ease(t, 0.48, 1.48) * 1.608 +
      ease(t, 1.65, 2.5) * 3.42 +
      ease(t, 2.52, 3.06) * (TAU - 5.028);
    const dest = hover >= 0 && t < 2.65 ? Math.atan2(aim.y - 465, aim.x - 819) : resting;
    const delta = mod(dest - angle + Math.PI, TAU) - Math.PI;
    if (view.quiet || t >= 2.9) angle = dest;
    else angle = damp(angle, angle + delta, 19, dt);
    if (last !== phase) {
      title.textContent = aim.caption;
      label.textContent = aim.sub;
      last = phase;
    }
    const show = 1 - ease(t, 2.65, 3.1);
    pin.style.opacity = String(
      show *
        (hover === -1 ? 1 - 0.75 * (pulse(t, 0.78, 0.98, 1, 1.32) + pulse(t, 1.88, 2.05, 2.1, 2.36)) : 1),
    );
    const g = tick.getContext("2d")!;
    const size = tick.width / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, tick.width, tick.height);
    g.translate(size, size);
    g.scale(size / 218, size / 218);
    g.globalAlpha = show;
    for (let i = 0; i < 60; i++) {
      g.rotate(TAU / 60);
      g.strokeStyle = i % 5 ? "#b7c3d4" : "#1e3d67";
      g.lineWidth = i % 5 ? 0.95 : 1.55;
      g.beginPath();
      g.moveTo(0, -199);
      g.lineTo(0, i % 5 ? -203 : -209);
      g.stroke();
    }
    g.rotate(angle);
    const sheen = g.createLinearGradient(25, 0, 200, 0);
    sheen.addColorStop(0, "rgba(0,90,248,0)");
    sheen.addColorStop(1, "rgba(0,90,248,.115)");
    g.fillStyle = sheen;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 196, -0.72, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = "#005de4";
    g.lineWidth = 1.55;
    g.beginPath();
    g.moveTo(20, 0);
    g.lineTo(198, 0);
    g.stroke();
    g.fillStyle = "#005de4";
    g.beginPath();
    g.arc(198, 0, 4, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(0, 0, 4.2, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(0, 0, 9.3, 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
    return !view.quiet && Math.abs(delta) > 0.001;
  }
  function reveal(t: number, view: View) {
    const v = smooth(t, 3.02, 5.52);
    if (t <= 3.02 || t >= 5.52) {
      sweep.style.display = "none";
      return t <= 3.02 ? "inset(0 100% 0 0)" : "none";
    }
    sweep.style.display = "block";
    const g = sweep.getContext("2d")!,
      r = Math.hypot(view.w, view.h);
    g.setTransform(sweep.width / view.w, 0, 0, sweep.height / view.h, 0, 0);
    g.clearRect(0, 0, view.w, view.h);
    g.translate(cx, cy);
    g.rotate(-Math.PI / 2 + v * TAU);
    g.globalAlpha = pulse(t, 3.02, 3.42, 5.04, 5.52);
    const shade = g.createRadialGradient(0, 0, 8, 0, 0, r * 0.6);
    shade.addColorStop(0, "rgba(2,76,228,.06)");
    shade.addColorStop(1, "rgba(0,104,220,.17)");
    for (let j = 0; j < 5; j++) {
      g.globalAlpha = (1 - j / 5) * pulse(t, 3.02, 3.6, 5, 5.52);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, j * 0.075, (j + 1) * 0.075 + 0.001);
      g.fillStyle = shade;
      g.fill();
    }
    g.globalAlpha = pulse(t, 3.02, 3.35, 5.07, 5.5);
    g.strokeStyle = "#1965c8";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(r, 0);
    g.stroke();
    g.fillStyle = "#005de4";
    g.beginPath();
    g.arc(0, 0, 4, 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    return arc(v, cx, cy, view.w, view.h);
  }
  return { hand, reveal, resize };
}
