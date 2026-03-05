import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine, drawDot } from "./shared.js";
import { lineIntersection } from "./math.js";

const VARIANT_OPTIONS = ["full", "major", "reciprocals"] as const;

const ARMATURE_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "variant",
    label: "Variant",
    type: "select",
    default: "full",
    options: [
      { value: "full", label: "Full (14 lines)" },
      { value: "major", label: "Major (6 lines)" },
      { value: "reciprocals", label: "Reciprocals (4 lines)" },
    ],
    group: "armature",
  },
  {
    key: "showIntersections",
    label: "Show Intersections",
    type: "boolean",
    default: true,
    group: "armature",
  },
  {
    key: "intersectionRadius",
    label: "Intersection Radius",
    type: "number",
    default: 5,
    min: 3,
    max: 12,
    group: "armature",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const armatureGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:armature",
  displayName: "Harmonic Armature",
  icon: "armature",
  category: "guide",
  properties: ARMATURE_PROPERTIES,
  propertyEditorId: "guides:armature-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of ARMATURE_PROPERTIES) {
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
    const variant = (properties.variant as string) ?? "full";
    const showIntersections = (properties.showIntersections as boolean) ?? true;
    const radius = (properties.intersectionRadius as number) ?? 5;

    const { x, y, width: w, height: h } = bounds;
    const r = x + w;
    const b = y + h;
    const mx = x + w / 2;
    const my = y + h / 2;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    // Reciprocal diagonals (always drawn): corner to midpoint of opposite edge
    drawLine(ctx, x, y, mx, b);   // TL to bottom-center
    drawLine(ctx, x, y, r, my);   // TL to right-center
    drawLine(ctx, r, y, x, my);   // TR to left-center
    drawLine(ctx, r, y, mx, b);   // TR to bottom-center

    if (variant === "full" || variant === "major") {
      // 2 main diagonals
      drawLine(ctx, x, y, r, b);   // TL to BR
      drawLine(ctx, r, y, x, b);   // TR to BL
    }

    if (variant === "full") {
      // Horizontal center, vertical center
      drawLine(ctx, x, my, r, my);
      drawLine(ctx, mx, y, mx, b);
      // 4 additional lines: midpoints to adjacent corners
      drawLine(ctx, x, b, mx, y);    // BL to top-center
      drawLine(ctx, x, b, r, my);    // BL to right-center
      drawLine(ctx, r, b, mx, y);    // BR to top-center
      drawLine(ctx, r, b, x, my);    // BR to left-center
    }

    // Compute "eye" intersections (where main diagonals cross reciprocals)
    if (showIntersections) {
      const eyes = [
        lineIntersection(x, y, r, b, x, y, mx, b),     // won't intersect usefully, use reciprocal pairs
        lineIntersection(x, y, r, b, r, y, x, my),      // main diag 1 vs reciprocal
        lineIntersection(x, y, r, b, r, y, mx, b),      // main diag 1 vs reciprocal
        lineIntersection(r, y, x, b, x, y, r, my),      // main diag 2 vs reciprocal
        lineIntersection(r, y, x, b, x, y, mx, b),      // main diag 2 vs reciprocal
      ];

      const seen = new Set<string>();
      for (const eye of eyes) {
        if (!eye) continue;
        const key = `${Math.round(eye.x)},${Math.round(eye.y)}`;
        if (seen.has(key)) continue;
        // Only draw if within bounds
        if (eye.x >= x && eye.x <= r && eye.y >= y && eye.y <= b) {
          seen.add(key);
          drawDot(ctx, eye.x, eye.y, radius, color);
        }
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const v = properties.variant as string;
    if (v && !VARIANT_OPTIONS.includes(v as typeof VARIANT_OPTIONS[number])) {
      errors.push({ property: "variant", message: "Invalid variant." });
    }
    const r = properties.intersectionRadius as number;
    if (typeof r === "number" && (r < 3 || r > 12)) {
      errors.push({ property: "intersectionRadius", message: "Radius must be 3–12." });
    }
    return errors.length > 0 ? errors : null;
  },
};
