import {
  $,
  $$,
  clamp,
  ease,
  mix,
  damp,
  paintLayer,
  stillAt,
  storyEnd,
  stops,
  type Stop,
  type View,
} from "./shared";
import { pieces } from "./edition";
import { setupCopy } from "./copy";
import { makeDial } from "./dial";
import { makePrinter } from "./print";
import { makeStudio } from "./studio";

const frame = $("#stage"),
  journey = $("#journey"),
  header = $("#mast");
const dial = $("#dial"),
  point = $("#point"),
  studio = $("#studio");
const quiet = matchMedia("(prefers-reduced-motion: reduce)");
let view: View,
  top = 0,
  length = 1,
  t = 0,
  target = 0,
  last = 0,
  raf = 0,
  dirty = true;
let flight: { start: number; from: number; to: number; duration: number } | null = null;
const wake = () => {
  if (!raf) raf = requestAnimationFrame(update);
};
const refresh = () => {
  dirty = true;
  wake();
};
const watch = makeDial(refresh),
  printer = makePrinter(refresh),
  library = makeStudio(refresh, jump, openDialog);
const stopKeys = Object.keys(stops) as Stop[];
const chapters = stopKeys.filter((k) => k !== "aperture");
const scrollToTime = (s: number) =>
  window.scrollTo({ top: top + (s / storyEnd) * length, behavior: "instant" });
function readScroll() {
  target = (clamp(document.documentElement.scrollTop - top, 0, length) / length) * storyEnd;
  if (view.quiet) target = stillAt(target);
  wake();
}
function resize() {
  const previousLength = length;
  const w = frame.clientWidth,
    h = frame.clientHeight;
  view = {
    w,
    h,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    portrait: matchMedia("(max-aspect-ratio: 1/1)").matches,
    quiet: quiet.matches,
  };
  top = journey.offsetTop;
  length = Math.max(1, journey.offsetHeight - h);
  // A rotated phone or a resized window should keep the reader in the same chapter.
  if (previousLength > 1 && Math.abs(previousLength - length) > 2) scrollToTime(target);
  watch.resize(view);
  printer.resize(view);
  library.resize(view);
  readScroll();
  refresh();
}
function update(at: number) {
  raf = 0;
  const dt = clamp((at - last) / 1000, 0.001, 0.07);
  last = at;
  let before = t,
    more = false;
  if (flight) {
    const u = clamp((at - flight.start) / flight.duration);
    target = t = mix(flight.from, flight.to, ease(u));
    scrollToTime(t);
    if (u >= 1) flight = null;
  } else {
    t = view.quiet ? target : damp(t, target, 14, dt);
    // Keep a long fling legible, without intercepting native wheel or touch input.
    if (!view.quiet) t = clamp(t, before - 35 * dt, before + 35 * dt);
    if (Math.abs(t - target) < 0.002) t = target;
  }
  const moved = dirty || t !== before;
  dirty = false;
  if (moved) {
    paintLayer(dial, t < 5.52, t < 3.06);
    paintLayer(point, t >= 3.02 && t < 11.93, t >= 5.28 && t <= 9.75);
    paintLayer(studio, t > 11.9, t > 14.4);
    studio.hidden = t <= 11.9;
    point.style.clipPath = watch.reveal(t, view);
    printer.lens(t, view);
    const opacity = (1 - ease(t, 9.75, 10.77) + ease(t, 14.82, 15.74)) * (1 - ease(t, 23.31, 24.07));
    header.style.opacity = String(opacity);
    header.inert = opacity < 0.45;
    frame.dataset.scene =
      t < 4.1
        ? "dial"
        : t < 10.2
          ? "point"
          : t < 15
            ? "aperture"
            : t < 18.4
              ? "bloom"
              : t < 24.41
                ? "shelf"
                : "finish";
  }
  if (t < 5.52) more = watch.hand(t, dt, view) || more;
  if (t >= 3 && t < 11.93) more = printer.reveal(t, dt, at, view) || more;
  if (t > 11.9) more = library.draw(t, dt, view, moved) || more;
  if (more || flight || target !== t) wake();
}
function jump(key: Stop, duration?: number) {
  const to = view.quiet ? stillAt(stops[key]) : stops[key];
  if (!Number.isFinite(to)) return;
  if (key === "dial") library.reset();
  if (view.quiet || duration === 0 || Math.abs(t - to) < 0.04) {
    flight = null;
    target = t = to;
    scrollToTime(to);
  } else {
    const ms =
      duration ??
      (key === "bloom" && t >= 5 && t <= 11 ? 2450 : clamp(260 + Math.abs(t - to) * 153, 480, 1770));
    flight = { from: t, to, start: performance.now(), duration: ms };
  }
  refresh();
}
function cancel() {
  if (flight) {
    flight = null;
    readScroll();
  }
}
function openDialog(id: string) {
  const dialog = document.getElementById(id);
  if (!(dialog instanceof HTMLDialogElement)) return;
  cancel();
  document.querySelector<HTMLDialogElement>("dialog[open]")?.close();
  dialog.showModal();
  dialog.scrollTop = 0;
  document.documentElement.classList.add("paper-open");
}
for (const d of $$<HTMLDialogElement>(".press-dialog")) {
  $("[data-dismiss]", d).onclick = () => d.close();
  d.addEventListener("close", () => {
    if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("paper-open");
  });
  d.addEventListener("click", (ev) => {
    if (ev.target !== d) return;
    const b = d.getBoundingClientRect();
    if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) d.close();
  });
}
for (const b of $$("[data-to],[data-open],[data-piece],[data-topic]")) {
  b.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    const { piece, to, open, topic } = b.dataset;
    if (piece !== undefined) {
      const item = pieces[Number(piece)];
      if (item.input !== undefined) printer.select(item.input, false);
      if (item.target === "install") {
        e.preventDefault();
        openDialog("make");
      }
      if (item.target === "point" || item.target === "bloom") {
        e.preventDefault();
        jump(item.target);
      }
    }
    if (topic !== undefined) {
      e.preventDefault();
      printer.select(Number(topic), !b.closest("dialog"));
    }
    if (to) {
      e.preventDefault();
      jump(to as Stop);
    }
    if (open) {
      e.preventDefault();
      openDialog(open);
    }
  });
}
setupCopy();
document.documentElement.classList.add("film");
window.addEventListener(
  "scroll",
  () => {
    if (!flight) readScroll();
  },
  { passive: true },
);
window.addEventListener("resize", resize);
quiet.addEventListener("change", () => {
  cancel();
  resize();
});
for (const ev of ["wheel", "pointerdown", "touchstart"])
  window.addEventListener(ev, cancel, { passive: true });
window.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape" && flight) {
    cancel();
    return;
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    if (t > 14.9 && t < 23.78) {
      e.preventDefault();
      library.turn(e.key === "ArrowLeft" ? -1 : 1);
      return;
    }
  }
  if (e.key === "Home" || e.key === "End") {
    e.preventDefault();
    jump(e.key === "Home" ? "dial" : "finish", 570);
    return;
  }
  if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(e.key)) {
    if (e.key === " " && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    const dir = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey) ? -1 : 1;
    const now = flight ? flight.to : t;
    const next = (dir > 0 ? chapters : chapters.slice().reverse()).find((k) => (stops[k] - now) * dir > 0.14);
    if (next) jump(next);
  }
});
function fromHash() {
  const hash = location.hash.slice(1);
  if (hash === "registry-overview") jump("bloom", 0);
  else if (stopKeys.includes(hash as Stop)) jump(hash as Stop, 0);
  else if (["make", "process", "sample"].includes(hash)) openDialog(hash);
}
window.addEventListener("hashchange", fromHash);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    resize();
    t = target;
    refresh();
  }
});
window.addEventListener("load", resize, { once: true });
new ResizeObserver(resize).observe(frame);
resize();
t = target;
fromHash();
refresh();
