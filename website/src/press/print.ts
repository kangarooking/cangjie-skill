import {
  $,
  $$,
  TAU,
  clamp,
  damp,
  ease,
  smooth,
  mix,
  plate,
  imageReady,
  fitCanvas,
  type View,
} from "./shared";
import { exampleInputs, objects } from "./edition";

/** Typeset an actual raster of moving-type characters from the original photograph. */
function typeset(img: HTMLImageElement, index?: number) {
  const [sx, sy, w, h] = index === undefined ? [0, 0, img.naturalWidth, img.naturalHeight] : objects[index];
  const c = plate(w, h),
    g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "white";
  g.fillRect(0, 0, w, h);
  g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  const pixels = g.getImageData(0, 0, w, h).data;
  g.fillStyle = "white";
  g.fillRect(0, 0, w, h);
  const letters = "CANGJIE*/12+!?<0128>S[kill]/&%#@?.";
  g.font = 'bold 10.8px Menlo,"Courier New",monospace';
  g.textBaseline = "top";
  for (let y = 0; y < h - 9; y += 9) {
    for (let x = 0; x < w - 6; x += 6) {
      let l = 0,
        blue = 0;
      for (let j = 0; j <= 8; j += 2)
        for (let i = 0; i <= 4; i += 2) {
          const offset = 4 * ((y + j) * w + x + i);
          l += pixels[offset + 1];
          blue += pixels[offset + 2] - pixels[offset];
        }
      const ink = 1 - l / 3825;
      if (ink < 0.07) continue;
      g.fillStyle = blue > 193 ? "#0035e5" : index === undefined ? "#030818" : "#0d296e";
      g.globalAlpha = clamp((ink - 0.038) * 1.75);
      const idx = (x * 11 + y * 153 + Math.floor((x * y) / 19)) % letters.length;
      g.fillText(letters[idx], x, y);
    }
  }
  g.globalAlpha = 1;
  return c;
}

export function makePrinter(refresh: () => void) {
  const frame = $("#machine"),
    photo = $<HTMLImageElement>("#machine-photo"),
    text = $<HTMLCanvasElement>("#letters");
  const box = $("#printout"),
    first = $("span", box),
    second = $("strong", box);
  const comp = $(".composition"),
    key = $("#key");
  const iris = $<HTMLCanvasElement>("#iris");
  let x = 0,
    y = 0,
    r = 0,
    original = "",
    glyphs: HTMLCanvasElement | undefined;
  let automatic = -1,
    previous = -1;
  let hovered = false,
    focus = 0,
    mx = 0.5,
    my = 0.5,
    start = -1,
    topic = 1,
    last = "",
    curtain = -1;
  frame.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse") return;
    const rect = frame.getBoundingClientRect();
    mx = (ev.clientX - rect.left) / rect.width;
    my = (ev.clientY - rect.top) / rect.height;
    hovered = my > 0.33 || (mx > 0.33 && mx < 0.85);
    refresh();
  });
  frame.addEventListener("pointerleave", () => {
    hovered = false;
    refresh();
  });
  key.addEventListener("focus", () => {
    hovered = true;
    refresh();
  });
  key.addEventListener("blur", () => {
    hovered = false;
    refresh();
  });
  function artwork() {
    if (glyphs || photo.naturalWidth === 0) return;
    glyphs = typeset(photo);
    text.width = photo.naturalWidth;
    text.height = photo.naturalHeight;
    refresh();
  }
  imageReady(photo, () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(artwork, { timeout: 800 });
    else setTimeout(artwork, 180);
  });
  const originals = $<HTMLImageElement>("#originals");
  imageReady(originals, () => {
    $$("#subjects button").forEach((b, i) => {
      const stencil = typeset(originals, exampleInputs[i].obj);
      const target = $<HTMLCanvasElement>("canvas", b);
      target.width = stencil.width;
      target.height = stencil.height;
      target.getContext("2d")!.drawImage(stencil, 0, 0);
    });
  });
  function resize(view: View) {
    comp.style.transform = "";
    comp.style.transformOrigin = "";
    const base = comp.getBoundingClientRect(),
      p = frame.getBoundingClientRect(),
      stage = $("#stage").getBoundingClientRect();
    x = p.left - stage.left + p.width * 0.4862;
    y = p.top - stage.top + p.height * 0.7485;
    r = p.width * 0.0859;
    original = "translate(-50%,-50%)";
    comp.style.transformOrigin = x + stage.left - base.left + "px " + (y + stage.top - base.top) + "px";
    fitCanvas(iris, view.w, view.h, Math.min(1.65, view.dpr));
  }
  function select(i: number, retype = true) {
    topic = i;
    start = retype ? performance.now() : -1;
    last = "";
    if (!retype) automatic = -1;
    $$("[data-topic]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.topic) === i)));
    $$("[data-question]").forEach((b) => (b.hidden = Number(b.dataset.question) !== i));
    refresh();
  }
  function print(t: number, at: number, quiet: boolean) {
    const [a, b] = exampleInputs[topic].lines;
    if (t < 4.9 || t > 9.82) start = -1;
    const requested = start !== -1;
    if (t < 5.39) automatic = -1;
    else if (automatic < 0) automatic = at;
    const scroll = ease(t, 5.45, 8.31);
    // Finish the sentence if the reader parks the typewriter between scroll steps.
    const elapsed = automatic < 0 ? 0 : clamp((at - automatic) / 1510);
    const printed = Math.max(scroll, elapsed);
    const progress = quiet ? 1 : requested ? clamp((at - start) / 1260) : printed;
    const count = Math.floor((a.length + b.length) * progress);
    const k = topic + "/" + count;
    const opacity = requested ? 1 : ease(t, 5.16, 5.39);
    if (previous !== opacity) {
      box.style.opacity = String(opacity);
      previous = opacity;
    }
    if (k !== last) {
      first.textContent = a.slice(0, count);
      second.textContent = b.slice(0, Math.max(0, count - a.length));
      first.toggleAttribute("data-typing", count <= a.length);
      second.toggleAttribute("data-typing", count > a.length && progress < 1);
      last = k;
    }
    return progress < 1 && (requested || (automatic >= 0 && elapsed < 1));
  }
  function reveal(t: number, dt: number, at: number, view: View) {
    if (!glyphs) artwork();
    const typing = print(t, at, view.quiet);
    const more = hovered && t >= 5.18 && t <= 9.47 && !view.quiet ? 1 : 0;
    focus = damp(focus, more, 11, dt);
    const wipe = ease(t, 5.1, 6.37);
    const clearing = ease(t, 9.25, 10.2);
    const amount = view.quiet ? 0 : mix(1, 0.692, wipe) * (1 - focus * 0.92) * (1 - clearing);
    if (glyphs && Math.abs(amount - curtain) > 0.0001) {
      const g = text.getContext("2d")!,
        w = text.width,
        h = text.height;
      g.clearRect(0, 0, w, h);
      if (amount > 0.001) {
        g.drawImage(glyphs, 0, 0);
        g.save();
        g.globalCompositeOperation = "destination-out";
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(669, 876, 132, 106, 0, 0, TAU);
        g.fill();
        if (wipe > 0) {
          // Preserve the reflections on the keycaps as the type resolves into the photograph.
          const keys = g.createLinearGradient(0, h * 0.49, 0, h * 0.95);
          keys.addColorStop(0, "transparent");
          keys.addColorStop(0.57, "rgba(0,0,0," + 0.55 * wipe + ")");
          keys.addColorStop(1, "transparent");
          g.fillStyle = keys;
          g.fillRect(0, h * 0.49, w, h * 0.5);
          const led = g.createLinearGradient(0, h * wipe - 180, 0, h * wipe + 50);
          led.addColorStop(0, "rgba(0,0,0,0.06)");
          led.addColorStop(0.65, "rgba(0,0,0,.4)");
          led.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = led;
          g.fillRect(0, 0, w, h);
        }
        if (focus > 0.02) {
          const halo = g.createRadialGradient(mx * w, my * h, 0, mx * w, my * h, 370);
          halo.addColorStop(0, "#000");
          halo.addColorStop(1, "transparent");
          g.fillStyle = halo;
          g.fillRect(0, 0, w, h);
        }
        g.restore();
      }
      text.style.opacity = String(amount);
      curtain = amount;
    }
    return typing || focus !== more;
  }
  function lens(t: number, view: View) {
    if (t < 9.36 || t >= 15.76) {
      iris.style.display = "none";
      comp.style.transform = "";
      return;
    }
    iris.style.display = "block";
    const { w, h } = view;
    const radius = Math.hypot(w, h) * 0.525;
    const fly = smooth(t, 9.39, 11.92);
    const cx = mix(x, w * 0.5, fly),
      cy = mix(y, h * 0.5, fly);
    const zoom = Math.pow(radius / Math.max(r, 1), fly);
    if (t < 11.93)
      comp.style.transform =
        original + " translate(" + (cx - x) + "px," + (cy - y) + "px) scale(" + zoom + ")";
    const g = iris.getContext("2d")!,
      k = iris.width / w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    g.translate(cx, cy);
    g.scale(1, mix(0.672, 1, ease(t, 9.76, 11.56)));
    const outer = r * zoom,
      fade = ease(t, 9.42, 10.45);
    const a = ease(t, 11.89, 14.64),
      push = smooth(t, 13.9, 15.76);
    const base = Math.min(w * 0.324, h * 0.337);
    const ring =
      mix(base * 0.96, base, fly) * Math.pow((radius * 1.22) / base, push) * Math.min(1, outer / radius);
    const turn = -0.135 * t + 0.52 * a + 0.29 * push;
    if (ring < 1) return;
    g.save();
    g.globalAlpha = fade;
    g.fillStyle = "#076ce1";
    g.beginPath();
    g.arc(0, 0, outer + 0.7, 0, TAU);
    g.fill();
    const teeth = 9,
      dt = TAU / teeth,
      aperture = ring * 1.09 * a;
    const vertex = (n: number, rad: number, skew = 0) =>
      [rad * Math.cos(turn + n * dt + skew), rad * Math.sin(turn + n * dt + skew)] as const;
    // Cut a true moving hole in the overlay, so the live 3D paper behind is visible.
    if (a > 0) {
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "black";
      g.beginPath();
      g.arc(0, 0, ring - 0.2, 0, TAU);
      g.fill();
      g.restore();
    }
    if (a < 1) {
      g.save();
      g.beginPath();
      g.arc(0, 0, ring, 0, TAU);
      g.clip();
      const bias = 0.69 * (1 - a) + 0.19;
      for (let i = 0; i < teeth; i++) {
        const p = vertex(i, aperture),
          q = vertex(i + 1, aperture),
          m = vertex(i + 1, ring * 1.1, bias),
          n = vertex(i, ring * 1.1, bias);
        const shine = g.createLinearGradient(p[0], p[1], m[0] + 0.21 * q[0], m[1] + 0.21 * q[1]);
        shine.addColorStop(0, "#90c6fe");
        shine.addColorStop(0.37, "#5799f2");
        shine.addColorStop(0.94, "#206dd7");
        g.fillStyle = shine;
        g.beginPath();
        g.moveTo(...p);
        g.lineTo(...q);
        g.lineTo(...m);
        g.lineTo(...n);
        g.closePath();
        g.fill();
        g.strokeStyle = "rgba(225,240,255,.64)";
        g.lineWidth = 1;
        g.stroke();
      }
      g.restore();
    }
    g.scale(ring / 320, ring / 320);
    for (const rad of [320, 378]) {
      g.beginPath();
      g.arc(0, 0, rad, 0, TAU);
      g.strokeStyle = "rgba(255,255,255,.92)";
      g.lineWidth = rad === 320 ? 1.6 : 0.9;
      g.stroke();
    }
    g.save();
    g.rotate(t * 0.15);
    g.beginPath();
    for (let i = 0; i < 108; i++) {
      g.moveTo(0, -391);
      g.lineTo(0, i % 9 === 0 ? -410 : i % 3 ? -398 : -401);
      g.rotate(TAU / 108);
    }
    g.lineWidth = 1.5;
    g.strokeStyle = "rgba(255,255,255,.9)";
    g.stroke();
    g.restore();
    g.save();
    g.rotate(-t * 0.115 - 0.6 * fly - 1.31 * push);
    const title =
      "CANGJIE  SKILL    /    KNOWLEDGE  INTO  ACTION    /    SKILL  LIBRARY    /    OPEN  SOURCE    /    ";
    g.fillStyle = "white";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "17px Menlo,monospace";
    for (const character of title) {
      g.fillText(character, 0, -350);
      g.rotate(TAU / title.length);
    }
    g.restore();
    if (t < 11.92) {
      g.globalAlpha = fade * (1 - ease(t, 10.93, 11.92));
      g.beginPath();
      g.arc(0, 0, 86, 0, TAU);
      g.fillStyle = "#005ae1";
      g.fill();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = '700 108px "Cangjie Song",serif';
      g.fillStyle = "#fff";
      g.fillText("用", 0, -5);
    }
    g.restore();
  }
  return { resize, reveal, select, lens };
}
