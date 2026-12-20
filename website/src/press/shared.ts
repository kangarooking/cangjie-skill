export const TAU = 2 * Math.PI;
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const frac = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mod = (n: number, len: number) => ((n % len) + len) % len;
export function ease(t: number, a = 0, b = 1) {
  const v = frac(t, a, b);
  return v * v * (3 - 2 * v);
}
export function smooth(t: number, a = 0, b = 1) {
  const v = frac(t, a, b);
  return v * v * v * (10 + v * (6 * v - 15));
}
export const pulse = (n: number, a: number, b: number, c: number, d: number) =>
  ease(n, a, b) * (1 - ease(n, c, d));
export const damp = (a: number, b: number, speed: number, dt: number) =>
  Math.abs(a - b) < 0.0005 ? b : mix(a, b, 1 - Math.exp(-speed * dt));
export const $ = <E extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<E>(sel)!;
export const $$ = <E extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<E>(sel));
export function paintLayer(node: HTMLElement, visible: boolean, active: boolean) {
  const next = visible ? "visible" : "hidden";
  if (node.style.visibility !== next) node.style.visibility = next;
  if (node.inert === active) node.inert = !active;
}
export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number, dpr: number) {
  const width = Math.max(1, Math.round(w * dpr)),
    height = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}
export function plate(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
export function imageReady(img: HTMLImageElement, callback: () => void) {
  if (img.complete && img.naturalWidth > 0) callback();
  else img.addEventListener("load", callback, { once: true });
}

export const stops = {
  dial: 0,
  point: 8.94,
  aperture: 13.35,
  bloom: 16.34,
  shelf: 20.05,
  finish: 28,
} as const;
export type Stop = keyof typeof stops;
export const storyEnd = 28;
export function stillAt(t: number) {
  return t < 4.23
    ? stops.dial
    : t < 11.9
      ? stops.point
      : t < 18.12
        ? stops.bloom
        : t < 24.5
          ? stops.shelf
          : stops.finish;
}
export function arc(progress: number, x: number, y: number, w: number, h: number) {
  if (progress <= 0) return "inset(0 100% 0 0)";
  if (progress >= 1) return "none";
  const length = Math.hypot(w, h) * 1.1;
  const count = Math.max(1, Math.ceil(8 * progress));
  const values = [x + "px " + y + "px"];
  for (let i = 0; i <= count; i++) {
    const theta = (TAU * progress * i) / count;
    values.push(
      (x + Math.sin(theta) * length).toFixed(1) + "px " + (y - Math.cos(theta) * length).toFixed(1) + "px",
    );
  }
  return "polygon(" + values.join(",") + ")";
}
export interface View {
  w: number;
  h: number;
  dpr: number;
  portrait: boolean;
  quiet: boolean;
}
export type Jump = (to: Stop, duration?: number) => void;
