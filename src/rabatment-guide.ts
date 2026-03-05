import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle } from "./shared.js";

const RABATMENT_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "fillColor",
    label: "Fill Color",
    type: "color",
    default: "rgba(0,200,255,0.05)",
    group: "rabatment",
  },
  {
    key: "showFill",
    label: "Show Fill",
    type: "boolean",
    default: true,
    group: "rabatment",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const rabatmentGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:rabatment",
  displayName: "Rabatment",
  icon: "square",
  category: "guide",
  properties: RABATMENT_PROPERTIES,
  propertyEditorId: "guides:rabatment-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of RABATMENT_PROPERTIES) {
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
    const fillColor = (properties.fillColor as string) ?? "rgba(0,200,255,0.05)";
    const showFill = (properties.showFill as boolean) ?? true;

    const { x, y, width: w, height: h } = bounds;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    if (w > h) {
      // Landscape: two H×H squares
      if (showFill) {
        ctx.fillStyle = fillColor;
        ctx.fillRect(x, y, h, h);
        ctx.fillRect(x + w - h, y, h, h);
      }
      ctx.strokeRect(x, y, h, h);
      ctx.strokeRect(x + w - h, y, h, h);
    } else if (h > w) {
      // Portrait: two W×W squares
      if (showFill) {
        ctx.fillStyle = fillColor;
        ctx.fillRect(x, y, w, w);
        ctx.fillRect(x, y + h - w, w, w);
      }
      ctx.strokeRect(x, y, w, w);
      ctx.strokeRect(x, y + h - w, w, w);
    } else {
      // Square: single square (identity)
      if (showFill) {
        ctx.fillStyle = fillColor;
        ctx.fillRect(x, y, w, h);
      }
      ctx.strokeRect(x, y, w, h);
    }

    ctx.restore();
  },

  validate(_properties: LayerProperties): ValidationError[] | null {
    return null;
  },
};
