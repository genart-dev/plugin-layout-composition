import { describe, it, expect } from "vitest";
import {
  lineIntersection,
  perpendicularFoot,
  goldenSubdivide,
  bezierPoint,
  bezierTangent,
  nearestRootRectangle,
  musicalRatioPositions,
  PHI,
} from "../src/math.js";

describe("lineIntersection", () => {
  it("finds intersection of perpendicular lines", () => {
    const p = lineIntersection(0, 0, 10, 10, 0, 10, 10, 0);
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(5, 5);
    expect(p!.y).toBeCloseTo(5, 5);
  });

  it("returns null for parallel lines", () => {
    expect(lineIntersection(0, 0, 10, 0, 0, 5, 10, 5)).toBeNull();
  });

  it("finds intersection at origin", () => {
    const p = lineIntersection(-5, 0, 5, 0, 0, -5, 0, 5);
    expect(p!.x).toBeCloseTo(0, 5);
    expect(p!.y).toBeCloseTo(0, 5);
  });
});

describe("perpendicularFoot", () => {
  it("projects onto horizontal line", () => {
    const f = perpendicularFoot(5, 10, 0, 0, 10, 0);
    expect(f.x).toBeCloseTo(5, 5);
    expect(f.y).toBeCloseTo(0, 5);
  });

  it("projects onto vertical line", () => {
    const f = perpendicularFoot(10, 5, 0, 0, 0, 10);
    expect(f.x).toBeCloseTo(0, 5);
    expect(f.y).toBeCloseTo(5, 5);
  });

  it("projects onto diagonal line", () => {
    const f = perpendicularFoot(0, 10, 0, 0, 10, 10);
    expect(f.x).toBeCloseTo(5, 5);
    expect(f.y).toBeCloseTo(5, 5);
  });
});

describe("goldenSubdivide", () => {
  it("subdivides a wide rectangle at rotation 0", () => {
    const sub = goldenSubdivide(0, 0, PHI * 100, 100, 0);
    expect(sub.square.size).toBeCloseTo(100, 1);
    expect(sub.remainder.w).toBeCloseTo(PHI * 100 - 100, 1);
    expect(sub.remainder.h).toBeCloseTo(100, 1);
  });

  it("subdivides a tall rectangle", () => {
    const sub = goldenSubdivide(0, 0, 50, 100, 0);
    expect(sub.square.size).toBeCloseTo(50, 1);
    expect(sub.remainder.h).toBeCloseTo(50, 1);
    expect(sub.remainder.w).toBeCloseTo(50, 1);
  });
});

describe("bezierPoint", () => {
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 0, y: 10 };
  const p2 = { x: 10, y: 10 };
  const p3 = { x: 10, y: 0 };

  it("returns start point at t=0", () => {
    const p = bezierPoint(0, p0, p1, p2, p3);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });

  it("returns end point at t=1", () => {
    const p = bezierPoint(1, p0, p1, p2, p3);
    expect(p.x).toBeCloseTo(10);
    expect(p.y).toBeCloseTo(0);
  });

  it("returns midpoint approximately at t=0.5", () => {
    const p = bezierPoint(0.5, p0, p1, p2, p3);
    expect(p.x).toBeCloseTo(5, 0);
    expect(p.y).toBeCloseTo(7.5, 0);
  });
});

describe("bezierTangent", () => {
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 10, y: 0 };
  const p2 = { x: 10, y: 10 };
  const p3 = { x: 10, y: 10 };

  it("tangent at t=0 points from p0 to p1", () => {
    const t = bezierTangent(0, p0, p1, p2, p3);
    expect(t.x).toBeGreaterThan(0);
    expect(t.y).toBeCloseTo(0);
  });
});

describe("nearestRootRectangle", () => {
  it("identifies phi rectangle", () => {
    expect(nearestRootRectangle(PHI).name).toBe("phi");
  });

  it("identifies root-2 rectangle", () => {
    expect(nearestRootRectangle(Math.sqrt(2)).name).toBe("root-2");
  });

  it("identifies root-3 rectangle", () => {
    expect(nearestRootRectangle(Math.sqrt(3)).name).toBe("root-3");
  });

  it("handles portrait aspect ratio (inverts)", () => {
    expect(nearestRootRectangle(1 / PHI).name).toBe("phi");
  });

  it("falls back to phi for extreme ratios", () => {
    expect(nearestRootRectangle(5).name).toBe("phi");
  });
});

describe("musicalRatioPositions", () => {
  it("returns diatessaron positions", () => {
    const pos = musicalRatioPositions("diatessaron");
    expect(pos).toHaveLength(2);
    expect(pos[0]).toBeCloseTo(3 / 7, 4);
    expect(pos[1]).toBeCloseTo(4 / 7, 4);
  });

  it("returns diapente positions", () => {
    const pos = musicalRatioPositions("diapente");
    expect(pos[0]).toBeCloseTo(0.4, 4);
    expect(pos[1]).toBeCloseTo(0.6, 4);
  });

  it("returns empty for unknown ratio", () => {
    expect(musicalRatioPositions("unknown")).toEqual([]);
  });
});
