import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine, drawDot } from "./shared.js";
import { perpendicularFoot } from "./math.js";

const TRIANGLE_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "mirror",
    label: "Mirror",
    type: "boolean",
    default: false,
    group: "triangle",
  },
  {
    key: "showIntersections",
    label: "Show Intersections",
    type: "boolean",
    default: true,
    group: "triangle",
  },
  {
    key: "intersectionRadius",
    label: "Intersection Radius",
    type: "number",
    default: 5,
    min: 3,
    max: 12,
    group: "triangle",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const goldenTriangleGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:golden-triangle",
  displayName: "Golden Triangle",
  icon: "triangle",
  category: "guide",
  properties: TRIANGLE_PROPERTIES,
  propertyEditorId: "guides:golden-triangle-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of TRIANGLE_PROPERTIES) {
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
    const mirror = (properties.mirror as boolean) ?? false;
    const showIntersections = (properties.showIntersections as boolean) ?? true;
    const radius = (properties.intersectionRadius as number) ?? 5;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    // Main diagonal
    let ax: number, ay: number, bx: number, by: number;
    if (mirror) {
      ax = x + w; ay = y + h; bx = x; by = y;
    } else {
      ax = x; ay = y + h; bx = x + w; by = y;
    }
    drawLine(ctx, ax, ay, bx, by);

    // The two remaining corners
    const c1x = mirror ? x : x;
    const c1y = mirror ? y : y;
    const c2x = mirror ? x + w : x + w;
    const c2y = mirror ? y + h : y + h;

    // Perpendicular from each remaining corner to the main diagonal
    const foot1 = perpendicularFoot(c1x, c1y, ax, ay, bx, by);
    const foot2 = perpendicularFoot(c2x, c2y, ax, ay, bx, by);

    drawLine(ctx, c1x, c1y, foot1.x, foot1.y);
    drawLine(ctx, c2x, c2y, foot2.x, foot2.y);

    if (showIntersections) {
      drawDot(ctx, foot1.x, foot1.y, radius, color);
      drawDot(ctx, foot2.x, foot2.y, radius, color);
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
