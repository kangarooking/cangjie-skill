import { $, $$, clamp, damp, ease, mod, imageReady, paintLayer, type Jump, type View } from "./shared";
import type { Feature } from "@/lib/edition";
import { renderer, type Renderer } from "./mesh";
import { makeSprings } from "./springs";
import { drawWall, wallBounds } from "./wall";
import { foils, jackets } from "./paper";
import { bloomGeometry, drawBloom } from "./flower";

export function makeStudio(refresh: () => void, jump: Jump, openDialog: (id: string) => void) {
  const studio = $("#studio"),
    bloom = $("#bloom"),
    shelf = $("#shelf"),
    finish = $("#finish");
  const img = $<HTMLImageElement>("#textiles"),
    leaves = $<HTMLCanvasElement>("#leaves"),
    shelves = $<HTMLCanvasElement>("#shelves");
  const names = $$<HTMLAnchorElement>("[data-select]"),
    title = $("#library-title"),
    key = $(".bloom-key");
  const links = [$<HTMLAnchorElement>("#open-book"), $<HTMLAnchorElement>("#wall-link")];
  const edition: Feature[] = JSON.parse($("#space").dataset.edition!);
  const room = $("#room"),
    back = $("#paper-back");
  const caption = $(".bloom-caption"),
    list = $(".book-index"),
    bar = $(".wall-bar");
  const total = edition.length;
  const springs = makeSprings(refresh, openDialog);
  let flower: Renderer | undefined, wall: Renderer | undefined;
  let view: View,
    t = 0,
    selected = -1,
    offset = 0,
    goal = 0,
    align = 0,
    idle = 0;
  function prepare() {
    if (!view || !img.naturalWidth || flower) return;
    flower = renderer(leaves, refresh);
    flower.resize(view);
    flower.texture(foils(img));
    wall = renderer(shelves, refresh);
    wall.resize(view);
    wall.texture(jackets(img, edition));
    refresh();
  }
  imageReady(img, () =>
    document.fonts.ready.then(() => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(prepare, { timeout: 2300 });
      else setTimeout(prepare, 360);
    }),
  );
  function resize(v: View) {
    view = v;
    springs.resize(v);
    flower?.resize(view);
    wall?.resize(view);
    const { cy, width, height } = wallBounds(view);
    links[0].style.cssText = "width:" + width + "px;height:" + height + "px;top:" + cy + "px;";
  }
  function update(id: number) {
    if (selected === id) return;
    selected = id;
    const item = edition[id];
    names.forEach((b, i) => {
      if (id === i) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    $("#serial").textContent = "（ 0" + (id + 1) + " ）";
    $("#featured-name").textContent = item.name;
    $("#wall-num").textContent = "（ 0" + (id + 1) + " / 0" + total + " ）";
    $("#wall-name").textContent = item.name;
    $("#wall-source").textContent = item.medium + "　/　" + item.count + " " + item.unit;
    $("#wall-task").textContent = item.task;
    for (const link of links) link.href = names[id].href;
    links[0].setAttribute("aria-label", "查看" + item.name);
  }
  function turn(n: number) {
    goal = Math.round(goal + automatic()) + n - automatic();
    align = 0;
    refresh();
  }
  const automatic = () => ease(t, 20.1, 21.32) + ease(t, 21.35, 22.48) + ease(t, 22.51, 23.57);
  let drag: { id: number; x: number; y: number; base: number; active: boolean } | undefined;
  let dragged = false;
  studio.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (t < 14.9 || t > 23.7 || e.button !== 0 || !e.isPrimary) return;
    if ((e.target as HTMLElement).closest(".book-index,.wall-bar")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, base: offset, active: false };
  });
  studio.addEventListener("dragstart", (e) => e.preventDefault());
  studio.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        drag = undefined;
        return;
      }
      if (Math.abs(dx) < 7) return;
      drag.active = true;
      dragged = true;
      studio.setPointerCapture(e.pointerId);
    }
    goal = offset = drag.base - dx / (view.w * (view.portrait ? 0.51 : 0.23));
    refresh();
  });
  function release(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    if (drag.active) {
      if (studio.hasPointerCapture(e.pointerId)) studio.releasePointerCapture(e.pointerId);
      turn(0);
    }
    drag = undefined;
  }
  studio.addEventListener("pointerup", release);
  studio.addEventListener("pointercancel", release);
  studio.addEventListener("lostpointercapture", release);
  studio.addEventListener(
    "click",
    (e) => {
      if (dragged && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    },
    true,
  );
  let settle: number | undefined;
  studio.addEventListener(
    "wheel",
    (e) => {
      if (
        t < 14.9 ||
        t > 23.6 ||
        e.ctrlKey ||
        Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.3 ||
        Math.abs(e.deltaX) < 1
      )
        return;
      e.preventDefault();
      offset = goal += clamp(e.deltaX, -144, 144) / Math.max(240, view.w * 0.26);
      clearTimeout(settle);
      settle = window.setTimeout(() => turn(0), 135);
      refresh();
    },
    { passive: false },
  );
  names.forEach((a, i) =>
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      goal = offset + mod(i - offset + total / 2, total) - total / 2;
      jump("shelf", 1110);
    }),
  );
  shelf.addEventListener("click", (e) => {
    if (e.target === shelf) turn(e.clientX < view.w / 2 ? -1 : 1);
  });
  for (const b of $$("[data-turn]")) b.onclick = () => turn(Number(b.dataset.turn));
  return {
    resize,
    reset() {
      goal = offset = 0;
    },
    turn,
    draw(time: number, dt: number, v: View, moved: boolean) {
      const velocity = Math.abs(time - t) / dt;
      view = v;
      t = time;
      if (!flower) prepare();
      const before = offset,
        oldAlign = align;
      offset = view.quiet ? goal : damp(offset, goal, 10.5, dt);
      const position = automatic() + offset;
      // Magnetise the visual book spine only. Vertical scroll always belongs to the browser.
      const rest = t > 20 && t < 23.68 && !drag?.active && goal === offset && !view.quiet;
      idle = rest && velocity < 0.28 ? idle + dt : 0;
      const correction = idle > 0.09 ? Math.round(position) - position : 0;
      align = rest ? damp(align, correction, 15, dt) : 0;
      const settling =
        rest && ((idle <= 0.09 && Math.abs(Math.round(position) - position) > 0.001) || align !== correction);
      const changed = moved || before !== offset || oldAlign !== align;
      if (changed) {
        paintLayer(bloom, t < 19, t >= 14.9 && t < 17.7);
        paintLayer(shelf, t >= 18.55 && t < 24, t >= 19 && t < 23.72);
        paintLayer(finish, t > 23.4, t > 24.53);
        title.hidden = leaves.hidden = t >= 19.06;
        room.hidden = t < 17.24 || t > 25.62;
        const scroll = position + align;
        update(mod(Math.round(scroll), total));
        if (!leaves.hidden) {
          const { x, y, scale, push } = bloomGeometry(t, view);
          const ink = String(ease(t, 14.9, 15.72) * (1 - ease(t, 16.95, 17.56)));
          caption.style.opacity = list.style.opacity = ink;
          key.style.left = x + "px";
          key.style.top = y + "px";
          key.style.width = scale * 190 + "px";
          key.style.opacity = String(1 - ease(t, 17.31, 18.2));
          key.style.transform = "translate(-50%,-48%) rotate(" + -push * 15 + "deg)";
          title.style.transform =
            "translate(-50%,-50%) scale(" + (0.835 + push * 0.53) + "," + (1 + push * 0.57) + ")";
          title.style.opacity = leaves.style.opacity = String(1 - ease(t, 17.71, 19.06));
          if (flower) drawBloom(flower, t, -offset, view);
        }
        if (!room.hidden && wall) {
          back.style.opacity = String(ease(t, 17.6, 19.26) * (1 - ease(t, 23.36, 24.62)));
          const curtain = ease(t, 18.6, 19.4) * (1 - ease(t, 23.32, 24.05));
          room.style.setProperty("--fade", String(1 - curtain));
          drawWall(wall, t, scroll, view);
        }
        bar.style.opacity = String(ease(t, 19, 19.63) * (1 - ease(t, 23.34, 23.87)));
      }
      const moving = t >= 23.4 && springs.draw(t, dt, changed);
      return offset !== goal || moving || settling;
    },
  };
}
