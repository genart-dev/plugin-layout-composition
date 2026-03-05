export const PHI = (1 + Math.sqrt(5)) / 2;

export interface Point {
  x: number;
  y: number;
}

/** Parametric line-line intersection. Returns null if parallel. */
export function lineIntersection(
  x1: number, y1: number, x2: number, y2: number,
  x3: number, y3: number, x4: number, y4: number,
): Point | null {
  const denom = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(denom) < 1e-10) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / denom;
  return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
}

/** Perpendicular projection of point P onto line AB. */
export function perpendicularFoot(
  px: number, py: number,
  ax: number, ay: number,
  bx: number, by: number,
): Point {
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;
  const t = (apx * abx + apy * aby) / (abx * abx + aby * aby);
  return { x: ax + t * abx, y: ay + t * aby };
}

export interface GoldenSubdivision {
  square: { x: number; y: number; size: number };
  remainder: { x: number; y: number; w: number; h: number };
  nextRotation: number;
}

/**
 * Subdivide a rectangle into a square and a smaller golden rectangle.
 * rotationIndex 0-3 cycles through which corner the square occupies.
 */
export function goldenSubdivide(
  x: number, y: number, w: number, h: number,
  rotationIndex: number,
): GoldenSubdivision {
  const isWide = w >= h;
  const shortSide = isWide ? h : w;
  const squareSize = shortSide;
  const ri = ((rotationIndex % 4) + 4) % 4;

  if (isWide) {
    switch (ri) {
      case 0: // square on left
        return {
          square: { x, y, size: squareSize },
          remainder: { x: x + squareSize, y, w: w - squareSize, h },
          nextRotation: 1,
        };
      case 1: // square on right
        return {
          square: { x: x + w - squareSize, y, size: squareSize },
          remainder: { x, y, w: w - squareSize, h },
          nextRotation: 2,
        };
      case 2: // square on right (bottom-up)
        return {
          square: { x: x + w - squareSize, y, size: squareSize },
          remainder: { x, y, w: w - squareSize, h },
          nextRotation: 3,
        };
      default: // square on left (bottom-up)
        return {
          square: { x, y, size: squareSize },
          remainder: { x: x + squareSize, y, w: w - squareSize, h },
          nextRotation: 0,
        };
    }
  } else {
    switch (ri) {
      case 0: // square on top
        return {
          square: { x, y, size: squareSize },
          remainder: { x, y: y + squareSize, w, h: h - squareSize },
          nextRotation: 1,
        };
      case 1: // square on bottom
        return {
          square: { x, y: y + h - squareSize, size: squareSize },
          remainder: { x, y, w, h: h - squareSize },
          nextRotation: 2,
        };
      case 2: // square on bottom
        return {
          square: { x, y: y + h - squareSize, size: squareSize },
          remainder: { x, y, w, h: h - squareSize },
          nextRotation: 3,
        };
      default: // square on top
        return {
          square: { x, y, size: squareSize },
          remainder: { x, y: y + squareSize, w, h: h - squareSize },
          nextRotation: 0,
        };
    }
  }
}

/** Cubic Bezier evaluation at parameter t. */
export function bezierPoint(
  t: number,
  p0: Point, p1: Point, p2: Point, p3: Point,
): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  };
}

/** Cubic Bezier derivative (tangent direction) at parameter t. */
export function bezierTangent(
  t: number,
  p0: Point, p1: Point, p2: Point, p3: Point,
): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: 3 * mt2 * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t2 * (p3.x - p2.x),
    y: 3 * mt2 * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t2 * (p3.y - p2.y),
  };
}

export interface RootRectangleMatch {
  name: string;
  ratio: number;
}

const ROOT_RECTANGLES: RootRectangleMatch[] = [
  { name: "root-phi", ratio: Math.sqrt(PHI) },
  { name: "root-2", ratio: Math.sqrt(2) },
  { name: "phi", ratio: PHI },
  { name: "root-3", ratio: Math.sqrt(3) },
  { name: "root-4", ratio: 2.0 },
  { name: "root-5", ratio: Math.sqrt(5) },
];

/** Find the nearest root rectangle for a given aspect ratio. */
export function nearestRootRectangle(aspectRatio: number): RootRectangleMatch {
  const ar = aspectRatio >= 1 ? aspectRatio : 1 / aspectRatio;
  let best = ROOT_RECTANGLES[0]!;
  let bestDiff = Math.abs(ar - best.ratio);
  for (let i = 1; i < ROOT_RECTANGLES.length; i++) {
    const diff = Math.abs(ar - ROOT_RECTANGLES[i]!.ratio);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = ROOT_RECTANGLES[i]!;
    }
  }
  // If best match is >5% off, fall back to phi
  if (bestDiff / best.ratio > 0.05) {
    return { name: "phi", ratio: PHI };
  }
  return best;
}

/** Named musical ratio → fractional positions for dividing lines. */
export function musicalRatioPositions(ratioName: string): number[] {
  switch (ratioName) {
    case "diatessaron":
      return [3 / 7, 4 / 7];
    case "diapente":
      return [2 / 5, 3 / 5];
    case "diapason":
      return [1 / 3, 2 / 3];
    case "double-diatessaron":
      return [9 / 16, 12 / 16];
    default:
      return [];
  }
}
