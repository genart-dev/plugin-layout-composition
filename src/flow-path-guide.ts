import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle } from "./shared.js";
import { bezierPoint, bezierTangent, type Point } from "./math.js";

const PATTERN_OPTIONS = ["s-curve", "z-pattern", "c-curve", "circular", "diagonal"] as const;
const DIRECTION_OPTIONS = ["normal", "reversed"] as const;

const FLOW_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "pattern",
    label: "Pattern",
    type: "select",
    default: "s-curve",
    options: [
      { value: "s-curve", label: "S-Curve" },
      { value: "z-pattern", label: "Z-Pattern" },
      { value: "c-curve", label: "C-Curve" },
      { value: "circular", label: "Circular" },
      { value: "diagonal", label: "Diagonal" },
    ],
    group: "flow",
  },
  {
    key: "direction",
    label: "Direction",
    type: "select",
    default: "normal",
    options: [
      { value: "normal", label: "Normal" },
      { value: "reversed", label: "Reversed" },
    ],
    group: "flow",
  },
  {
    key: "showArrows",
    label: "Show Arrows",
    type: "boolean",
    default: true,
    group: "flow",
  },
  {
    key: "tension",
    label: "Tension",
    type: "number",
    default: 0.5,
    min: 0.1,
    max: 0.9,
    step: 0.1,
    group: "flow",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

interface BezierSegment {
  p0: Point; p1: Point; p2: Point; p3: Point;
}

function getPatternSegments(
  pattern: string, tension: number,
  x: number, y: number, w: number, h: number,
): BezierSegment[] {
  const s = (nx: number, ny: number): Point => ({ x: x + nx * w, y: y + ny * h });

  switch (pattern) {
    case "s-curve":
      return [
        { p0: s(0.1, 0.1), p1: s(0.5 + tension, 0.0), p2: s(0.5 - tension, 0.5), p3: s(0.9, 0.5) },
        { p0: s(0.9, 0.5), p1: s(0.5 - tension, 0.5), p2: s(0.5 + tension, 1.0), p3: s(0.9, 0.9) },
      ];
    case "z-pattern":
      return [
        { p0: s(0.1, 0.1), p1: s(0.4, 0.1), p2: s(0.6, 0.1), p3: s(0.9, 0.1) },
        { p0: s(0.9, 0.1), p1: s(0.7, 0.3 + tension * 0.4), p2: s(0.3, 0.7 - tension * 0.4), p3: s(0.1, 0.9) },
        { p0: s(0.1, 0.9), p1: s(0.4, 0.9), p2: s(0.6, 0.9), p3: s(0.9, 0.9) },
      ];
    case "c-curve":
      return [
        { p0: s(0.5, 0.1), p1: s(0.9 + tension * 0.3, 0.2), p2: s(0.9 + tension * 0.3, 0.8), p3: s(0.5, 0.9) },
      ];
    case "circular": {
      // Approximate ellipse with 4 cubic Bezier segments
      const k = 0.5522847498 * tension * 2;
      const cx = 0.5, cy = 0.5, rx = 0.35, ry = 0.35;
      return [
        { p0: s(cx, cy - ry), p1: s(cx + rx * k, cy - ry), p2: s(cx + rx, cy - ry * k), p3: s(cx + rx, cy) },
        { p0: s(cx + rx, cy), p1: s(cx + rx, cy + ry * k), p2: s(cx + rx * k, cy + ry), p3: s(cx, cy + ry) },
        { p0: s(cx, cy + ry), p1: s(cx - rx * k, cy + ry), p2: s(cx - rx, cy + ry * k), p3: s(cx - rx, cy) },
        { p0: s(cx - rx, cy), p1: s(cx - rx, cy - ry * k), p2: s(cx - rx * k, cy - ry), p3: s(cx, cy - ry) },
      ];
    }
    case "diagonal":
      return [
        { p0: s(0.1, 0.1), p1: s(0.3, 0.5 - tension * 0.3), p2: s(0.7, 0.5 + tension * 0.3), p3: s(0.9, 0.9) },
      ];
    default:
      return [];
  }
}

function drawArrowhead(ctx: CanvasRenderingContext2D, pt: Point, tangent: Point, size: number): void {
  const len = Math.sqrt(tangent.x * tangent.x + tangent.y * tangent.y);
  if (len < 1e-6) return;
  const dx = tangent.x / len;
  const dy = tangent.y / len;
  const px = -dy;
  const py = dx;

  ctx.beginPath();
  ctx.moveTo(pt.x + dx * size, pt.y + dy * size);
  ctx.lineTo(pt.x - dx * size * 0.5 + px * size * 0.5, pt.y - dy * size * 0.5 + py * size * 0.5);
  ctx.lineTo(pt.x - dx * size * 0.5 - px * size * 0.5, pt.y - dy * size * 0.5 - py * size * 0.5);
  ctx.closePath();
  ctx.fill();
}

export const flowPathGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:flow-path",
  displayName: "Flow Path",
  icon: "flow",
  category: "guide",
  properties: FLOW_PROPERTIES,
  propertyEditorId: "guides:flow-path-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of FLOW_PROPERTIES) {
      props[schema.key] = schema.default;
    }
    return props;
  },

  render(
    properties: LayerProperties,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    _resources: RenderResources,
  ): void {
    const color = (properties.guideColor as string) ?? "rgba(0,200,255,0.5)";
    const lw = (properties.lineWidth as number) ?? 1;
    const dash = (properties.dashPattern as string) ?? "6,4";
    const pattern = (properties.pattern as string) ?? "s-curve";
    const direction = (properties.direction as string) ?? "normal";
    const showArrows = (properties.showArrows as boolean) ?? true;
    const tension = (properties.tension as number) ?? 0.5;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    let segments = getPatternSegments(pattern, tension, x, y, w, h);

    if (direction === "reversed") {
      segments = segments
        .map((seg) => ({ p0: seg.p3, p1: seg.p2, p2: seg.p1, p3: seg.p0 }))
        .reverse();
    }

    // Draw Bezier curves
    for (const seg of segments) {
      ctx.beginPath();
      ctx.moveTo(seg.p0.x, seg.p0.y);
      ctx.bezierCurveTo(seg.p1.x, seg.p1.y, seg.p2.x, seg.p2.y, seg.p3.x, seg.p3.y);
      ctx.stroke();
    }

    // Draw arrows
    if (showArrows) {
      ctx.fillStyle = color;
      const arrowSize = Math.min(w, h) / 20;
      for (const seg of segments) {
        for (const t of [0.25, 0.5, 0.75]) {
          const pt = bezierPoint(t, seg.p0, seg.p1, seg.p2, seg.p3);
          const tan = bezierTangent(t, seg.p0, seg.p1, seg.p2, seg.p3);
          drawArrowhead(ctx, pt, tan, arrowSize);
        }
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const t = properties.tension as number;
    if (typeof t === "number" && (t < 0.1 || t > 0.9)) {
      errors.push({ property: "tension", message: "Tension must be 0.1–0.9." });
    }
    const p = properties.pattern as string;
    if (p && !PATTERN_OPTIONS.includes(p as typeof PATTERN_OPTIONS[number])) {
      errors.push({ property: "pattern", message: "Invalid pattern." });
    }
    return errors.length > 0 ? errors : null;
  },
};
