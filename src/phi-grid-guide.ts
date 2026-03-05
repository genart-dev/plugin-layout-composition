import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine, drawDot } from "./shared.js";
import { PHI } from "./math.js";

const PHI_GRID_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "showIntersections",
    label: "Show Intersections",
    type: "boolean",
    default: true,
    group: "grid",
  },
  {
    key: "intersectionRadius",
    label: "Intersection Radius",
    type: "number",
    default: 4,
    min: 3,
    max: 12,
    group: "grid",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const phiGridGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:phi-grid",
  displayName: "Phi Grid",
  icon: "phi",
  category: "guide",
  properties: PHI_GRID_PROPERTIES,
  propertyEditorId: "guides:phi-grid-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of PHI_GRID_PROPERTIES) {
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
    const showIntersections = (properties.showIntersections as boolean) ?? true;
    const radius = (properties.intersectionRadius as number) ?? 4;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    // Lines at 1/φ and 1 - 1/φ positions
    const phiInv = 1 / PHI; // ≈ 0.618
    const vx1 = x + w * (1 - phiInv);
    const vx2 = x + w * phiInv;
    const hy1 = y + h * (1 - phiInv);
    const hy2 = y + h * phiInv;

    drawLine(ctx, vx1, y, vx1, y + h);
    drawLine(ctx, vx2, y, vx2, y + h);
    drawLine(ctx, x, hy1, x + w, hy1);
    drawLine(ctx, x, hy2, x + w, hy2);

    if (showIntersections) {
      drawDot(ctx, vx1, hy1, radius, color);
      drawDot(ctx, vx1, hy2, radius, color);
      drawDot(ctx, vx2, hy1, radius, color);
      drawDot(ctx, vx2, hy2, radius, color);
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const r = properties.intersectionRadius as number;
    if (typeof r === "number" && (r < 3 || r > 12)) {
      errors.push({ property: "intersectionRadius", message: "Radius must be 3–12." });
    }
    return errors.length > 0 ? errors : null;
  },
};
