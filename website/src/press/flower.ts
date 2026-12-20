import { clamp, ease, mix, mod, smooth, type View } from "./shared";
import type { Renderer, Vertex } from "./mesh";

// Cross-sections of six bent printing strips in the art director's 1657 x 949 view.
// The first triple locates the spine, the second defines its width and twist.
// The z values are relative to the key. We unproject into camera space before interpolation.
const sections = [
  [
    [754, 582, -105, 138, 0, 0],
    [743, 462, -125, 265, -7, 38],
    [719, 325, -78, 330, -15, 28],
    [696, 188, -58, 348, -19, -30],
    [672, 90, -126, 306, -8, -78],
    [628, 4, -334, 263, 47, -101],
    [559, -111, -522, 236, 95, -52],
  ],
  [
    [766, 559, -94, 115, 57, 123],
    [879, 461, -102, 149, 93, 188],
    [971, 366, -134, 185, 109, 219],
    [1093, 332, -156, 134, 96, 235],
    [1214, 378, -196, 69, 142, 198],
    [1306, 496, -286, -56, 169, 159],
    [1396, 655, -448, -134, 151, 121],
  ],
  [
    [737, 578, 8, 43, 131, 118],
    [899, 563, 17, 112, 178, 208],
    [1054, 528, 36, 86, 199, 232],
    [1200, 513, 46, -33, 181, 224],
    [1337, 540, 24, -98, 153, 216],
    [1455, 590, -8, -143, 121, 173],
    [1604, 685, -121, -191, 96, 104],
  ],
  [
    [749, 612, 84, -146, 1, 8],
    [748, 642, 189, -277, 7, -10],
    [746, 670, 280, -368, 6, 6],
    [746, 759, 377, -441, 5, 5],
    [752, 891, 458, -535, -6, -14],
    [781, 1053, 566, -665, 1, -21],
    [823, 1281, 657, -762, -4, -32],
  ],
  [
    [769, 568, 29, -63, -91, -166],
    [607, 598, 97, -102, -155, -224],
    [436, 579, 151, -12, -211, -243],
    [287, 612, 192, -62, -209, -240],
    [139, 664, 214, -69, -178, -217],
    [-15, 704, 236, -122, -145, -169],
    [-161, 756, 248, -160, -98, -117],
  ],
  [
    [742, 581, -67, -108, -122, -163],
    [585, 494, -27, 85, -169, -193],
    [437, 408, -4, 56, -208, -253],
    [285, 404, -71, -57, -216, -245],
    [157, 471, -142, -132, -190, -195],
    [42, 592, -229, -188, -143, -155],
    [-98, 752, -336, -241, -99, -122],
  ],
];
const ox = 757,
  oy = 557,
  lens = 1360;
const rails = sections.map((rail) =>
  rail.map(([x, y, z, sx, sy, sz]) => {
    const k = 1 - z / lens;
    return [
      (x - ox) * k,
      (y - oy) * k,
      z,
      sx * k - ((x - ox) * sz) / lens,
      sy * k - ((y - oy) * sz) / lens,
      sz,
    ];
  }),
);
function curve(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
function section(j: number, s: number): number[] {
  const n = rails.length;
  const k = Math.floor(j),
    v = j - k,
    u = s * 6,
    i = Math.min(5, Math.floor(u));
  const row = (index: number) => {
    const r = rails[mod(index, n)];
    return r[i].map((b, l) =>
      curve(r[Math.max(0, i - 1)][l], b, r[i + 1][l], r[Math.min(6, i + 2)][l], u - i),
    );
  };
  if (v < 0.0001) return row(k);
  const a = row(k - 1),
    b = row(k),
    c = row(k + 1),
    d = row(k + 2);
  return b.map((p, m) => curve(a[m], p, c[m], d[m], v));
}
export function bloomGeometry(t: number, view: View) {
  const { w, h, portrait } = view;
  const unfold = smooth(t, 12.2, 15.76),
    push = smooth(t, 16.97, 19.36);
  const fit = portrait ? Math.min(w / 1100, h / 2070) : Math.min(w / 1657, h / 949);
  const factor = mix(0.91, 1, unfold) * Math.pow(3.4, push);
  const x = mix(w * 0.5, portrait ? w * 0.5 : w * 0.458, unfold * (1 - push));
  const y = mix(h * 0.5, portrait ? h * 0.347 : h * 0.585, unfold * (1 - push));
  return { x, y, scale: fit * factor, unfold, push };
}
export function drawBloom(mesh: Renderer, t: number, spin: number, view: View) {
  const { x, y, scale, unfold, push } = bloomGeometry(t, view);
  const steps = mesh.accelerated ? 54 : 18,
    cols = mesh.accelerated ? 11 : 3;
  const angle = spin - 0.33 * (1 - unfold) + 0.188 * push;
  mesh.begin();
  // Draw the distant curls first. The depth test handles crossing folds.
  const order = [0, 1, 2, 3, 4, 5].sort((a, b) => section(a + angle, 0.55)[2] - section(b + angle, 0.55)[2]);
  for (const index of order) {
    let last: Vertex[] = [];
    for (let j = 0; j <= steps; j++) {
      const s = j / steps;
      const [cx, cy, cz, sx, sy, sz] = section(index + angle, s);
      const row: Vertex[] = [];
      const bend = (1 - unfold) * (0.33 + 0.11 * Math.sin(index * 1.77));
      const length = 1 - bend * (0.48 + s * 0.48);
      const tail = ease(s, 0.68, 0.97);
      // The silver backing catches the light where the ribbon curls away from the lens.
      const curl = ease(s, 0.54, 0.83);
      const foot = [0.085, 0.04, 0.17, 0.242, 0.112, 0.063][index];
      const inkRow = clamp((s - foot) / ((index === 3 ? 1.13 : 0.99) - foot));
      const inkOpacity = ease(s, foot - 0.025, foot + 0.13);
      const light = s * 13 + index * 2 + spin * 2.1 + (1 - unfold) * 6;
      for (let k = 0; k <= cols; k++) {
        const a = k / cols - 0.5;
        const edge = Math.pow(2 * Math.abs(a), 3);
        const px = (cx + sx * a) * length;
        const arch = Math.sin(s * Math.PI) * (1 - 4 * a * a);
        const py = (cy + sy * a) * length - bend * s * s * 320 - arch * 24;
        const pz = cz + sz * a + 17 * (1 - 4 * a * a) - bend * 275 * s;
        const distance = 1 - pz / lens;
        const roll = Math.sin(light + 2.7 * a);
        const shadow = 1 - ease(s, 0, 0.26);
        const sheen = Math.pow(Math.max(0, roll), 5) * 0.62 + Math.pow(Math.max(0, -roll), 8) * 0.2;
        const diffuse = 1.015 - 0.39 * shadow - 0.33 * edge + 0.08 * roll;
        const reflection = clamp(
          0.018 + sheen * (0.115 + 0.94 * edge) + tail * 0.42 + 0.13 * shadow + 0.09 * curl,
        );
        const foil = clamp(
          (shadow * 0.72 + curl * 0.98 + edge * 0.32) * (0.26 + 0.42 * sheen) * (0.47 + edge),
        );
        row.push([
          x + (scale * px) / distance,
          y + (scale * py) / distance,
          distance,
          ((index % 4) * 512 + 1 + (a + 0.5) * 510) / 2048,
          (Math.floor(index / 4) * 1024 + 1 + (1 - inkRow) * 1022) / 2048,
          diffuse,
          mix(0.09 + 0.83 * sheen, reflection, inkOpacity),
          foil,
          (1 - tail) * (0.9 + 0.1 * ease(s, 0, 0.05)),
        ]);
        if (k && j) mesh.quad(last[k - 1], last[k], row[k], row[k - 1]);
      }
      last = row;
    }
  }
  mesh.end();
}
