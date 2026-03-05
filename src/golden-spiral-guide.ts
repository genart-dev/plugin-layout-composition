import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle } from "./shared.js";
import { PHI, goldenSubdivide } from "./math.js";

const ORIENTATION_OPTIONS = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;

const SPIRAL_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "orientation",
    label: "Orientation",
    type: "select",
    default: "top-left",
    options: [
      { value: "top-left", label: "Top Left" },
      { value: "top-right", label: "Top Right" },
      { value: "bottom-left", label: "Bottom Left" },
      { value: "bottom-right", label: "Bottom Right" },
    ],
    group: "spiral",
  },
  {
    key: "showRectangles",
    label: "Show Rectangles",
    type: "boolean",
    default: true,
    group: "spiral",
  },
  {
    key: "turns",
    label: "Turns",
    type: "number",
    default: 8,
    min: 4,
    max: 12,
    group: "spiral",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

function orientationToRotation(orientation: string): number {
  switch (orientation) {
    case "top-left": return 0;
    case "top-right": return 1;
    case "bottom-right": return 2;
    case "bottom-left": return 3;
    default: return 0;
  }
}

export const goldenSpiralGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:golden-spiral",
  displayName: "Golden Spiral",
  icon: "spiral",
  category: "guide",
  properties: SPIRAL_PROPERTIES,
  propertyEditorId: "guides:golden-spiral-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of SPIRAL_PROPERTIES) {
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
    const orientation = (properties.orientation as string) ?? "top-left";
    const showRects = (properties.showRectangles as boolean) ?? true;
    const turns = (properties.turns as number) ?? 8;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    // Find the largest golden rectangle that fits within bounds
    const { x: bx, y: by, width: bw, height: bh } = bounds;
    let gw: number, gh: number;
    if (bw / bh > PHI) {
      gh = bh;
      gw = gh * PHI;
    } else {
      gw = bw;
      gh = gw / PHI;
    }
    const ox = bx + (bw - gw) / 2;
    const oy = by + (bh - gh) / 2;

    let rx = ox, ry = oy, rw = gw, rh = gh;
    let rot = orientationToRotation(orientation);

    for (let i = 0; i < turns; i++) {
      if (rw < 1 || rh < 1) break;
      const sub = goldenSubdivide(rx, ry, rw, rh, rot);

      if (showRects) {
        ctx.strokeRect(sub.square.x, sub.square.y, sub.square.size, sub.square.size);
      }

      // Draw quarter-arc in the square
      const s = sub.square;
      const arcRot = rot % 4;
      let cx: number, cy: number, startAngle: number;

      switch (arcRot) {
        case 0: cx = s.x + s.size; cy = s.y + s.size; startAngle = Math.PI; break;
        case 1: cx = s.x; cy = s.y + s.size; startAngle = -Math.PI / 2; break;
        case 2: cx = s.x; cy = s.y; startAngle = 0; break;
        default: cx = s.x + s.size; cy = s.y; startAngle = Math.PI / 2; break;
      }

      ctx.beginPath();
      ctx.arc(cx, cy, s.size, startAngle, startAngle + Math.PI / 2);
      ctx.stroke();

      rx = sub.remainder.x;
      ry = sub.remainder.y;
      rw = sub.remainder.w;
      rh = sub.remainder.h;
      rot = sub.nextRotation;
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const turns = properties.turns as number;
    if (typeof turns === "number" && (turns < 4 || turns > 12)) {
      errors.push({ property: "turns", message: "Turns must be 4–12." });
    }
    const orientation = properties.orientation as string;
    if (orientation && !ORIENTATION_OPTIONS.includes(orientation as typeof ORIENTATION_OPTIONS[number])) {
      errors.push({ property: "orientation", message: "Invalid orientation." });
    }
    return errors.length > 0 ? errors : null;
  },
};
