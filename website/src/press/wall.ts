import type { Renderer, Vertex } from "./mesh";
import { bloomGeometry } from "./flower";
import { coverSize } from "./paper";
import { clamp, ease, frac, mix, mod, smooth, TAU, type View } from "./shared";

const step = TAU / 16,
  tileWidth = step * 0.965,
  tileHeight = 0.485;
export function wallBounds(view: View) {
  const { w, h, portrait } = view;
  const lens = portrait ? Math.min(w * 1.6, h * 0.947) : Math.min(w * 0.79, h * 1.1);
  const width = 2 * Math.tan(tileWidth / 2) * lens,
    height = tileHeight * lens;
  return { lens, cy: h * (portrait ? 0.396 : 0.445), width, height };
}

const zOrder = (offset: number, row: number, hero: number) =>
  0.83 + 0.106 * Math.abs(offset) + 0.04 * Math.abs(row) - 0.08 * hero;

// Project the inside of a rotating cylindrical wall. Each cover breaks free on the way out.
export function drawWall(mesh: Renderer, t: number, scroll: number, view: View) {
  const { w, h } = view,
    { lens, cy } = wallBounds(view);
  const bloom = bloomGeometry(16.34, view);
  const radius = lens * tileWidth;
  const list = [];
  const middle = Math.floor(scroll);
  for (let r = -1; r <= 1; r++)
    for (let i = middle - 4; i <= middle + 5; i++) {
      const offset = i - scroll,
        theta = offset * step;
      if (Math.abs(theta) > 1.36) continue;
      const row = r + 1,
        idx = mod(i, 4);
      const slot = r > 0 ? idx + 4 : r < 0 ? idx + 8 : idx;
      const delay = 0.18 + Math.abs(offset) * 0.178 + Math.abs(r) * 0.21;
      const ins = smooth(t, 17.1 + delay, 18.94 + delay);
      const out = frac(
        t,
        23.27 + 0.106 * (2.7 - offset) + 0.13 * (1 - r),
        25.12 + 0.08 * (3 - offset) + 0.11 * (1 - r),
      );
      // Let the four centre books take the stage before distant neighbours enter.
      const distance = Math.abs(offset);
      const outer = distance > 1.58 ? ease(ins, 0.39, 0.92) : 1;
      const opacity =
        ease(ins, 0, 0.18) * outer * (1 - ease(out, 0.78, 1)) * (1 - ease(Math.abs(theta), 1.11, 1.34));
      if (opacity < 0.004) continue;
      const phi = theta * mix(0.74, 1, ease(t, 18.11, 19.51));
      const z = Math.cos(phi);
      const centerX = (Math.sin(phi) * lens) / z,
        centerY = (r * tileHeight * lens) / z;
      const a = Math.atan2(centerY, centerX + 0.1);
      const seed = (i + row * 4) * 24.015 + 3.62;
      const startX = bloom.x + Math.cos(a) * bloom.scale * 224;
      const startY = bloom.y + Math.sin(a) * bloom.scale * 175;
      const px =
        mix(startX, w / 2 + centerX, ins) + Math.sin(seed) * out * radius * 0.95 + centerX * out * 0.58;
      const py = mix(startY, cy + centerY, ins) + h * out * (out * 2.3 - 0.38);
      const rotation =
        (a + Math.PI / 2) * (1 - ins) * (i % 2 ? 0.305 : -0.28) + (Math.sin(seed * 3.65) + 0.15) * out * 1.37;
      const hero = r === 0 ? Math.pow(clamp(1 - Math.abs(offset) / 0.64), 2) : 0;
      const size = mix(0.138, 1, ins) * (1 + 0.32 * Math.sin(out * Math.PI * 0.97)) * (1 + hero * 0.039);
      if (px < -radius * 2.85 || px > w + radius * 2.85 || py > h + radius * 3) continue;
      list.push({ px, py, size, rotation, centerY, offset, phi, slot, r, opacity, hero, out, ins });
    }
  mesh.begin();
  list.sort((a, b) => b.ins - a.ins || Math.abs(b.phi) - Math.abs(a.phi));
  for (const { px, py, size, rotation, centerY, offset, phi, slot, r, opacity, hero, out, ins } of list) {
    const count = mesh.accelerated ? 24 : 10;
    const cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    let top: Vertex | undefined, bottom: Vertex | undefined;
    const curl = out * Math.sin(out * Math.PI * 0.88);
    for (let j = 0; j <= count; j++) {
      const u = j / count;
      const angle = phi + (u - 0.5) * tileWidth;
      const dist = mix(1, Math.max(0.21, Math.cos(angle)), 0.48 + 0.52 * ins);
      const localX =
        ((Math.sin(angle) * lens) / dist -
          (Math.sin(phi) * lens) / mix(1, Math.cos(phi), 0.48 + 0.52 * ins)) *
        size;
      const lift = (1.02 - Math.abs(2 * u - 1) ** 2) * radius * 0.26 * curl;
      const radial = zOrder(offset, r, hero);
      const depth = mix(
        radial,
        clamp(
          dist * 0.68 +
            0.31 +
            Math.abs(offset) * 0.087 -
            hero * 0.12 +
            0.08 * Math.abs(r) +
            0.146 * ins -
            0.31 * out,
          0.48,
          1.5,
        ),
        ease(ins, 0.55, 1),
      );
      const shade = 1 - 0.052 * ease(Math.abs(angle), 0.35, 1.4) + 0.026 * Math.sin(angle * 5);
      const shine = Math.pow(Math.max(0, Math.cos(angle * 6 + out - 0.61)), 13) * 0.053;
      const vertex = (v: number): Vertex => {
        const localY = (((r + v - 0.5) * tileHeight * lens) / dist - centerY) * size - lift * (v + 0.1);
        return [
          px + localX * cos - localY * sin,
          py + localX * sin + localY * cos,
          depth,
          ((slot % 4) * coverSize.w + 3 + u * (coverSize.w - 6)) / 2048,
          (Math.floor(slot / 4) * coverSize.h + 3 + v * (coverSize.h - 6)) / 2048,
          shade,
          shine,
          0,
          opacity,
        ];
      };
      const nextTop = vertex(0),
        nextBottom = vertex(1);
      if (top && bottom) mesh.quad(top, nextTop, nextBottom, bottom);
      top = nextTop;
      bottom = nextBottom;
    }
  }
  mesh.end();
}
