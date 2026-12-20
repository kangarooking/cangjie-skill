import type { Feature } from "@/lib/edition";
import { plate } from "./shared";

type Paint = CanvasRenderingContext2D;
const song = '"Cangjie Song","Songti SC",SimSun,serif';
const serif = '"Cangjie Display",Didot,"Times New Roman",serif';
const mono = 'Menlo,"Courier New",monospace';
function inset(g: Paint, img: HTMLImageElement, tile: number, x: number, y: number, w: number, h: number) {
  const d = img.naturalWidth / 4;
  const sx = (tile % 4) * d + 4,
    sy = Math.floor(tile / 4) * d + 4;
  const a = Math.min(1, w / h) * (d - 8),
    b = Math.min(1, h / w) * (d - 8);
  g.drawImage(img, sx + (d - 8 - a) / 2, sy + (d - 8 - b) / 2, a, b, x, y, w, h);
}
function type(g: Paint, s: string, x: number, y: number, font: string, color: string, width: number) {
  g.fillStyle = color;
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, width);
}
function box(g: Paint, x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

// Two columns of letterpress blocks on each continuous roll. Rows start at the spindle.
const stamps = [
  ["模型", 5, 4, 2, "思考", 3, 7, 15],
  [9, 11, 6, "产品", 7, 1, 13, 2],
  [2, 0, "写作", 1, 4, "表达", 0, 11],
  ["AI", 6, 15, 9, 3, "决策", 1, 2],
  [5, 2, 12, "学习", 10, 13, 7, 0],
  [4, 8, 11, "策略", 13, 10, 2, "连接"],
];
const inks: Record<string, string[]> = {
  模型: ["#fe5e00", "#171615"],
  学习: ["#0024b7", "#fff"],
  连接: ["#064937", "#fff"],
  决策: ["#f3f658", "#100f09"],
  表达: ["#e33a1a", "#fff"],
};
export function foils(img: HTMLImageElement) {
  const source = plate(2048, 2048),
    g = source.getContext("2d")!;
  stamps.forEach((items, i) => {
    g.save();
    g.translate((i % 4) * 512, Math.floor(i / 4) * 1024);
    const base = g.createLinearGradient(0, 0, 512, 0);
    for (const [t, c] of [
      [0, "#777b8d"],
      [0.005, "#fbf8ff"],
      [0.026, "#ababb9"],
      [0.064, "#f9f7f5"],
      [0.24, "#ece9ee"],
      [0.48, "#dedee7"],
      [0.8, "#f9f5f3"],
      [0.945, "#dbdbe7"],
      [0.972, "#838495"],
      [0.993, "#f6f9ff"],
      [1, "#80849a"],
    ] as const)
      base.addColorStop(t, c);
    box(g, 0, 0, 512, 1024, base);
    items.forEach((item, j) => {
      g.save();
      g.translate(138 + 236 * (j % 2), 891 - 249 * Math.floor(j / 2));
      const w = 217,
        h = 228;
      g.shadowOffsetY = 6;
      g.shadowOffsetX = 1;
      g.shadowBlur = 7;
      g.shadowColor = "#231a2f5c";
      g.beginPath();
      g.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 7, 8);
      g.fillStyle = "#fff";
      g.fill();
      g.shadowColor = "transparent";
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 6);
      g.clip();
      const spin = [0, -0.86, -1.33, Math.PI, 1.39, 1.18][i];
      if (typeof item === "number") {
        g.rotate((Math.round(spin / (Math.PI / 2)) * Math.PI) / 2);
        inset(g, img, item, -115, -115, 230, 230);
      } else {
        const [page, ink] = inks[item] ?? ["#f2eae0", "#100f0f"];
        box(g, -125, -125, 250, 250, page);
        g.rotate(spin);
        if (item === "AI") type(g, item, 0, 7, "italic 148px " + serif, ink, 196);
        else {
          type(g, item[0], 0, -53, "700 94px " + song, ink, 155);
          type(g, item[1], 0, 48, "700 94px " + song, ink, 155);
        }
      }
      g.restore();
    });
    g.restore();
  });
  return source;
}

export const coverSize = { w: 512, h: 682 };
export function jackets(img: HTMLImageElement, edition: Feature[]) {
  const page = plate(2048, 2048),
    g = page.getContext("2d")!;
  const white = "#fffefb",
    ink = "#131920",
    green = "#003f32";
  const { w, h } = coverSize;
  for (let slot = 0; slot < 12; slot++) {
    const id = slot % 4,
      b = edition[id];
    g.save();
    g.translate(w * id, h * Math.floor(slot / 4));
    g.shadowBlur = 11;
    g.shadowOffsetY = 5;
    g.shadowColor = "#0e24462b";
    g.beginPath();
    g.roundRect(10, 10, 492, 658, 6);
    g.fillStyle = white;
    g.fill();
    g.shadowColor = "transparent";
    g.save();
    g.beginPath();
    g.rect(32, 32, 448, 610);
    g.clip();
    const fill = (paint: string) => box(g, 32, 32, 448, 610, paint);
    const center = (s: string, y: number, font: string, c = white, width = 396) =>
      type(g, s, 256, y, font, c, width);
    const label = (txt: string, y: number, c = white) =>
      center("CANGJIE    /    " + txt, y, "22px " + mono, c);
    if (slot === 0) {
      fill("#eb331b");
      center("爆款", 220, "620 173px " + song);
      center("文案", 425, "620 173px " + song);
      box(g, 65, 545, 382, 2, "#ffdfca");
      label("01     WRITE", 593);
    } else if (slot === 1) {
      fill("#003cca");
      inset(g, img, 14, 32, 237, 448, 405);
      center("认知红利", 125, "640 96px " + song);
      label("02    THINK", 205);
    } else if (slot === 2) {
      fill("#f5f0e4");
      center("1000", 179, "italic 189px " + serif, green);
      center("个铁粉", 346, "640 139px " + song, green);
      box(g, 61, 449, 389, 2, green);
      center("TRUE  FANS", 503, "54px " + serif, green);
      box(g, 32, 603, 448, 39, green);
    } else if (slot === 3) {
      fill("#06277e");
      center("AI", 243, "italic 306px " + serif, white, 386);
      center("for Everyone", 456, "italic 76px " + serif, white, 388);
      box(g, 65, 542, 382, 2, "#bdcffd");
      label("04   DECIDE", 591);
    } else {
      const mark = ["方法", "思考", "创作", "实践", "写作", "模型", "连接", "决策"][slot - 4];
      const swatch = ["#0836a0", "#e8f949", "#dde5ed", "#292c36", "#133736", "#ea3815", "#ece5db", "#1441bb"][
        slot - 4
      ];
      const fg = [5, 6, 10].includes(slot) ? ink : white;
      fill(swatch);
      const art = [15, 12, 0, 5, 4, 6, 10, 2][slot - 4];
      if (slot % 3 === 0) inset(g, img, art, 32, 32, 448, 610);
      else if (slot >= 8) {
        inset(g, img, art, 32, 32, 448, 373);
        center(mark, 495, "620 112px " + song, fg);
        label("0" + (id + 1) + "    " + b.action, 596, fg);
      } else {
        label("0" + (id + 1) + "    " + b.action, 84, fg);
        center(mark, 187, "620 109px " + song, fg);
        inset(g, img, art, 32, 274, 448, 368);
      }
    }
    g.restore();
    const sheen = g.createLinearGradient(10, 10, 498, 20);
    sheen.addColorStop(0, "#0824541f");
    sheen.addColorStop(0.065, "#ffffff06");
    sheen.addColorStop(0.8, "#ffffff01");
    sheen.addColorStop(1, "#05162c0d");
    box(g, 10, 11, 492, 654, sheen);
    g.restore();
  }
  return page;
}
