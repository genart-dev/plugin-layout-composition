import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine, drawDot } from "./shared.js";
import { lineIntersection, perpendicularFoot, nearestRootRectangle } from "./math.js";

const ROOT_OPTIONS = ["auto", "root-2", "root-3", "root-4", "root-5", "root-phi", "phi"] as const;

const SYMMETRY_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "rootRectangle",
    label: "Root Rectangle",
    type: "select",
    default: "auto",
    options: [
      { value: "auto", label: "Auto-detect" },
      { value: "root-2", label: "Root 2 (1:√2)" },
      { value: "root-3", label: "Root 3 (1:√3)" },
      { value: "root-4", label: "Root 4 (1:2)" },
      { value: "root-5", label: "Root 5 (1:√5)" },
      { value: "root-phi", label: "Root Phi (1:√φ)" },
      { value: "phi", label: "Phi (1:φ)" },
    ],
    group: "symmetry",
  },
  {
    key: "showBaroqueDiagonal",
    label: "Baroque Diagonal",
    type: "boolean",
    default: true,
    group: "symmetry",
  },
  {
    key: "showSinisterDiagonal",
    label: "Sinister Diagonal",
    type: "boolean",
    default: true,
    group: "symmetry",
  },
  {
    key: "showReciprocals",
    label: "Show Reciprocals",
    type: "boolean",
    default: true,
    group: "symmetry",
  },
  {
    key: "showIntersections",
    label: "Show Intersections",
    type: "boolean",
    default: true,
    group: "symmetry",
  },
  {
    key: "intersectionRadius",
    label: "Intersection Radius",
    type: "number",
    default: 5,
    min: 3,
    max: 12,
    group: "symmetry",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const dynamicSymmetryGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:dynamic-symmetry",
  displayName: "Dynamic Symmetry",
  icon: "symmetry",
  category: "guide",
  properties: SYMMETRY_PROPERTIES,
  propertyEditorId: "guides:dynamic-symmetry-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of SYMMETRY_PROPERTIES) {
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
    const rootRect = (properties.rootRectangle as string) ?? "auto";
    const showBaroque = (properties.showBaroqueDiagonal as boolean) ?? true;
    const showSinister = (properties.showSinisterDiagonal as boolean) ?? true;
    const showReciprocals = (properties.showReciprocals as boolean) ?? true;
    const showIntersections = (properties.showIntersections as boolean) ?? true;
    const radius = (properties.intersectionRadius as number) ?? 5;

    const { x, y, width: w, height: h } = bounds;
    const r = x + w;
    const b = y + h;

    // Determine root rectangle (for display only — the diagonals apply to bounds)
    if (rootRect === "auto") {
      nearestRootRectangle(w / h); // side effect: none; just to validate it works
    }

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    const intersections: Array<{ x: number; y: number }> = [];

    // Baroque diagonal: lower-left to upper-right
    if (showBaroque) {
      drawLine(ctx, x, b, r, y);
    }

    // Sinister diagonal: upper-left to lower-right
    if (showSinister) {
      drawLine(ctx, x, y, r, b);
    }

    // Reciprocal lines: perpendicular from remaining corners to each diagonal
    if (showReciprocals) {
      if (showBaroque) {
        // Perpendicular from TL to baroque
        const foot1 = perpendicularFoot(x, y, x, b, r, y);
        drawLine(ctx, x, y, foot1.x, foot1.y);
        intersections.push(foot1);
        // Perpendicular from BR to baroque
        const foot2 = perpendicularFoot(r, b, x, b, r, y);
        drawLine(ctx, r, b, foot2.x, foot2.y);
        intersections.push(foot2);
      }
      if (showSinister) {
        // Perpendicular from TR to sinister
        const foot3 = perpendicularFoot(r, y, x, y, r, b);
        drawLine(ctx, r, y, foot3.x, foot3.y);
        intersections.push(foot3);
        // Perpendicular from BL to sinister
        const foot4 = perpendicularFoot(x, b, x, y, r, b);
        drawLine(ctx, x, b, foot4.x, foot4.y);
        intersections.push(foot4);
      }
    }

    // Find intersections between diagonals and reciprocals
    if (showIntersections && showBaroque && showSinister) {
      const center = lineIntersection(x, b, r, y, x, y, r, b);
      if (center) intersections.push(center);
    }

    if (showIntersections) {
      const seen = new Set<string>();
      for (const pt of intersections) {
        const key = `${Math.round(pt.x)},${Math.round(pt.y)}`;
        if (seen.has(key)) continue;
        if (pt.x >= x && pt.x <= r && pt.y >= y && pt.y <= b) {
          seen.add(key);
          drawDot(ctx, pt.x, pt.y, radius, color);
        }
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const rr = properties.rootRectangle as string;
    if (rr && !ROOT_OPTIONS.includes(rr as typeof ROOT_OPTIONS[number])) {
      errors.push({ property: "rootRectangle", message: "Invalid root rectangle." });
    }
    const r = properties.intersectionRadius as number;
    if (typeof r === "number" && (r < 3 || r > 12)) {
      errors.push({ property: "intersectionRadius", message: "Radius must be 3–12." });
    }
    return errors.length > 0 ? errors : null;
  },
};
