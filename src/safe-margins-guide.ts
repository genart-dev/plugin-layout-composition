import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle } from "./shared.js";

const PRESET_OPTIONS = ["title-safe", "action-safe", "broadcast", "print-bleed", "custom"] as const;

const MARGINS_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "preset",
    label: "Preset",
    type: "select",
    default: "title-safe",
    options: [
      { value: "title-safe", label: "Title Safe (5%)" },
      { value: "action-safe", label: "Action Safe (3.5%)" },
      { value: "broadcast", label: "Broadcast (both)" },
      { value: "print-bleed", label: "Print Bleed (1%)" },
      { value: "custom", label: "Custom" },
    ],
    group: "margins",
  },
  {
    key: "margin",
    label: "Margin %",
    type: "number",
    default: 10,
    min: 0,
    max: 25,
    group: "margins",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

function presetMargins(preset: string, customMargin: number): number[] {
  switch (preset) {
    case "title-safe": return [5];
    case "action-safe": return [3.5];
    case "broadcast": return [3.5, 5]; // action-safe outer, title-safe inner
    case "print-bleed": return [1];
    case "custom": return [customMargin];
    default: return [5];
  }
}

export const safeMarginsGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:safe-margins",
  displayName: "Safe Margins",
  icon: "frame",
  category: "guide",
  properties: MARGINS_PROPERTIES,
  propertyEditorId: "guides:safe-margins-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of MARGINS_PROPERTIES) {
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
    const preset = (properties.preset as string) ?? "title-safe";
    const customMargin = (properties.margin as number) ?? 10;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    const margins = presetMargins(preset, customMargin);
    for (const pct of margins) {
      const insetX = (w * pct) / 100;
      const insetY = (h * pct) / 100;
      ctx.strokeRect(x + insetX, y + insetY, w - 2 * insetX, h - 2 * insetY);
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const m = properties.margin as number;
    if (typeof m === "number" && (m < 0 || m > 25)) {
      errors.push({ property: "margin", message: "Margin must be 0–25%." });
    }
    const p = properties.preset as string;
    if (p && !PRESET_OPTIONS.includes(p as typeof PRESET_OPTIONS[number])) {
      errors.push({ property: "preset", message: "Invalid preset." });
    }
    return errors.length > 0 ? errors : null;
  },
};
