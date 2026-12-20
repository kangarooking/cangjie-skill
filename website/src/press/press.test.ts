import { describe, expect, it } from "vitest";
import { getEntrypointCount, loadCatalog } from "../lib/catalog";
import { makeEdition, packQuestion } from "../lib/edition";
import { exampleInputs, exampleQuestions, objects, pieces } from "./edition";
import { arc, stillAt, stops, type View } from "./shared";
import { drawBloom } from "./flower";
import { drawWall, wallBounds } from "./wall";
import { integrate } from "./springs";
import type { Renderer, Vertex } from "./mesh";

describe("The printed edition", () => {
  it("takes names, live counts and destination slugs from the registry", async () => {
    const entries = await loadCatalog();
    const books = makeEdition(entries);
    expect(new Set(books.map((b) => b.slug)).size).toBe(4);
    for (const b of books) {
      const entry = entries.find((e) => e.slug === b.slug)!;
      expect(b.count).toBe(getEntrypointCount(entry));
      expect(entry.name.replaceAll(" ", "")).toContain(b.name.replaceAll(" ", ""));
      expect(b.query).toBe(packQuestion(entry));
    }
    for (const entry of entries) {
      expect(packQuestion(entry)).not.toMatch(/undefined|null/);
      expect(packQuestion(entry).length).toBeGreaterThan(24);
    }
  });
  it("prints a distinct question for each input and keeps all 12 photos in bounds", () => {
    expect(pieces).toHaveLength(12);
    expect(objects).toHaveLength(pieces.length);
    expect(new Set(exampleQuestions).size).toBe(exampleInputs.length);
    for (const [x, y, w, h] of objects) {
      expect(x + w).toBeLessThanOrEqual(1448);
      expect(y + h).toBeLessThanOrEqual(1086);
    }
  });
});

describe("Scroll and release", () => {
  it("keeps reduced motion on readable stops, skipping mechanical transitions", () => {
    const stable = [stops.dial, stops.point, stops.bloom, stops.shelf, stops.finish];
    const snapshots = Array.from({ length: 281 }, (_, i) => stillAt(i / 10));
    expect([...new Set(snapshots)]).toEqual(stable);
    expect(stable.map(stillAt)).toEqual(stable);
  });
  it("sweeps both ways without a discontinuity at 360 degrees", () => {
    expect(arc(0, 640, 360, 1280, 720)).toMatch(/inset/);
    expect(arc(0.65, 640, 360, 1280, 720)).toMatch(/^polygon/);
    expect(arc(1, 640, 360, 1280, 720)).toBe("none");
  });
  it("returns to rest after the grab with both short and long frames", () => {
    for (const dt of [1 / 120, 1 / 30, 0.07]) {
      const body = { x: -116, y: 218, vx: 535, vy: 713, latched: true };
      for (let t = 0; t < 6; t += dt) integrate(body, dt, 34);
      expect([body.x, body.y, body.vx, body.vy]).toEqual([0, 0, 0, 0]);
    }
  });
});

function projection(accelerated: boolean) {
  let vertices = 0,
    valid = true;
  function sample(v: Vertex) {
    vertices++;
    valid =
      valid &&
      v.every(Number.isFinite) &&
      v[2] > 0.33 &&
      v[3] >= 0 &&
      v[3] <= 1 &&
      v[4] >= 0 &&
      v[4] <= 1 &&
      v[8] >= 0 &&
      v[8] <= 1;
  }
  const mesh: Renderer = {
    accelerated,
    begin() {
      valid = true;
      vertices = 0;
    },
    end() {
      expect(valid).toBe(true);
      expect(vertices).toBeGreaterThan(0);
    },
    texture() {},
    resize() {},
    quad(...vs) {
      vs.forEach(sample);
    },
  };
  return mesh;
}
describe("Ribbon and book projections", () => {
  for (const [w, h] of [
    [320, 568],
    [768, 1024],
    [1280, 720],
    [1657, 949],
    [2340, 1080],
  ]) {
    it("keeps the centre link and UVs valid at " + w + " × " + h, () => {
      const v: View = { w, h, portrait: w <= h, dpr: 2, quiet: false };
      const { width, height, cy } = wallBounds(v);
      expect(width).toBeLessThan(w * 0.8);
      expect(cy - height / 2).toBeGreaterThan(0);
      expect(cy + height / 2).toBeLessThan(h * 0.78);
      for (const fast of [true, false]) {
        const drawing = projection(fast);
        for (const [t, turn] of [
          [13.46, 0],
          [16.34, -2.55],
          [18.7, 3.1],
        ])
          drawBloom(drawing, t, turn, v);
        for (const [t, turn] of [
          [18.4, 0],
          [20.05, 0],
          [21.91, -0.67],
          [24.3, 3.19],
        ])
          drawWall(drawing, t, turn, v);
      }
    });
  }
});
