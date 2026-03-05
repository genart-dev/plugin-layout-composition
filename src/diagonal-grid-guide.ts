import type {
  LayerTypeDefinition,
  LayerProperties,
  LayerBounds,
  RenderResources,
  LayerPropertySchema,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine } from "./shared.js";

const DIAGONAL_GRID_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "showDiamond",
    label: "Show Diamond",
    type: "boolean",
    default: true,
    group: "diagonal",
  },
  {
    key: "diamondColor",
    label: "Diamond Color",
    type: "color",
    default: "rgba(0,200,255,0.08)",
    group: "diagonal",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const diagonalGridGuideLayerType: LayerTypeDefinition = {
  typeId: "guides:diagonal-grid",
  displayName: "Diagonal Grid",
  icon: "diamond",
  category: "guide",
  properties: DIAGONAL_GRID_PROPERTIES,
  propertyEditorId: "guides:diagonal-grid-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of DIAGONAL_GRID_PROPERTIES) {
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
    const showDiamond = (properties.showDiamond as boolean) ?? true;
    const diamondColor = (properties.diamondColor as string) ?? "rgba(0,200,255,0.08)";

    const { x, y, width: w, height: h } = bounds;
    const mx = x + w / 2;
    const my = y + h / 2;
    const r = x + w;
    const b = y + h;

    ctx.save();
    setupGuideStyle(ctx, color, lw, dash);

    // 4 diagonals: each corner to midpoint of opposite edge
    drawLine(ctx, x, y, mx, b);     // TL to bottom-center
    drawLine(ctx, x, y, r, my);     // TL to right-center
    drawLine(ctx, r, y, x, my);     // TR to left-center
    drawLine(ctx, r, y, mx, b);     // TR to bottom-center

    // The diamond is formed by the 4 midpoints of the half-diagonals
    // Actually: the diamond vertices are where the lines intersect
    // Lines: TL→BC and TR→LC intersect, TL→RC and TR→BC intersect, etc.
    if (showDiamond) {
      // Diamond vertices: midpoints of each edge
      const top = { x: mx, y: y + h / 4 };
      const right = { x: x + w * 3 / 4, y: my };
      const bottom = { x: mx, y: y + h * 3 / 4 };
      const left = { x: x + w / 4, y: my };

      ctx.fillStyle = diamondColor;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  },

  validate(_properties: LayerProperties): ValidationError[] | null {
    return null;
  },
};
