import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine } from "./shared.js";
import { musicalRatioPositions } from "./math.js";

const RATIO_OPTIONS = ["diatessaron", "diapente", "diapason", "double-diatessaron", "custom"] as const;

const MUSICAL_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "ratio",
    label: "Ratio",
    type: "select",
    default: "double-diatessaron",
    options: [
      { value: "diatessaron", label: "Diatessaron (3:4)" },
      { value: "diapente", label: "Diapente (2:3)" },
      { value: "diapason", label: "Diapason (1:2)" },
      { value: "double-diatessaron", label: "Double Diatessaron (9:12:16)" },
      { value: "custom", label: "Custom" },
    ],
    group: "ratios",
  },
  {
    key: "divisions",
    label: "Custom Divisions",
    type: "string",
    default: "",
    group: "ratios",
  },
  {
    key: "showBothAxes",
    label: "Show Both Axes",
    type: "boolean",
    default: true,
    group: "ratios",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const musicalRatiosGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:musical-ratios",
  displayName: "Musical Ratios",
  icon: "music",
  category: "guide",
  properties: MUSICAL_PROPERTIES,
  propertyEditorId: "guides:musical-ratios-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of MUSICAL_PROPERTIES) {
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
    const ratio = (properties.ratio as string) ?? "double-diatessaron";
    const divisions = (properties.divisions as string) ?? "";
    const showBothAxes = (properties.showBothAxes as boolean) ?? true;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    let positions: number[];
    if (ratio === "custom") {
      positions = divisions
        .split(",")
        .map((s) => parseFloat(s.trim()))
        .filter((n) => !isNaN(n) && n > 0 && n < 1);
    } else {
      positions = musicalRatioPositions(ratio);
    }

    // Horizontal lines
    for (const pos of positions) {
      const py = y + h * pos;
      drawLine(ctx, x, py, x + w, py);
    }

    // Vertical lines
    if (showBothAxes) {
      for (const pos of positions) {
        const px = x + w * pos;
        drawLine(ctx, px, y, px, y + h);
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const r = properties.ratio as string;
    if (r && !RATIO_OPTIONS.includes(r as typeof RATIO_OPTIONS[number])) {
      errors.push({ property: "ratio", message: "Invalid ratio." });
    }
    return errors.length > 0 ? errors : null;
  },
};
