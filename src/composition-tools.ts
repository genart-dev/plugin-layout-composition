import type {
  McpToolDefinition,
  McpToolContext,
  McpToolResult,
  JsonSchema,
  DesignLayer,
  LayerTransform,
} from "@genart-dev/core";
import { goldenSpiralGuideLayerType } from "./golden-spiral-guide.js";
import { goldenTriangleGuideLayerType } from "./golden-triangle-guide.js";
import { armatureGuideLayerType } from "./armature-guide.js";
import { rabatmentGuideLayerType } from "./rabatment-guide.js";
import { safeMarginsGuideLayerType } from "./safe-margins-guide.js";
import { flowPathGuideLayerType } from "./flow-path-guide.js";
import { musicalRatiosGuideLayerType } from "./musical-ratios-guide.js";
import { dynamicSymmetryGuideLayerType } from "./dynamic-symmetry-guide.js";
import { phiGridGuideLayerType } from "./phi-grid-guide.js";
import { diagonalGridGuideLayerType } from "./diagonal-grid-guide.js";
import { PHI, lineIntersection, musicalRatioPositions } from "./math.js";

const GUIDE_TYPES = {
  "golden-spiral": goldenSpiralGuideLayerType,
  "golden-triangle": goldenTriangleGuideLayerType,
  armature: armatureGuideLayerType,
  rabatment: rabatmentGuideLayerType,
  "safe-margins": safeMarginsGuideLayerType,
  "flow-path": flowPathGuideLayerType,
  "musical-ratios": musicalRatiosGuideLayerType,
  "dynamic-symmetry": dynamicSymmetryGuideLayerType,
  "phi-grid": phiGridGuideLayerType,
  "diagonal-grid": diagonalGridGuideLayerType,
} as const;

function textResult(text: string): McpToolResult {
  return { content: [{ type: "text", text }] };
}

function errorResult(text: string): McpToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

function generateLayerId(): string {
  return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function fullCanvasTransform(ctx: McpToolContext): LayerTransform {
  return {
    x: 0,
    y: 0,
    width: ctx.canvasWidth,
    height: ctx.canvasHeight,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    anchorX: 0,
    anchorY: 0,
  };
}

export const addCompositionGuideTool: McpToolDefinition = {
  name: "add_composition_guide",
  description:
    "Add a composition guide layer. Types: golden-spiral, golden-triangle, armature, rabatment, safe-margins, flow-path, musical-ratios, dynamic-symmetry, phi-grid, diagonal-grid.",
  inputSchema: {
    type: "object",
    properties: {
      type: {
        type: "string",
        enum: Object.keys(GUIDE_TYPES),
        description: "Composition guide type to add.",
      },
      guideColor: {
        type: "string",
        description: "Guide line color (default: 'rgba(0,200,255,0.5)').",
      },
      orientation: {
        type: "string",
        description: "Orientation for golden-spiral (top-left/top-right/bottom-left/bottom-right).",
      },
      showRectangles: {
        type: "boolean",
        description: "Show subdivision rectangles for golden-spiral.",
      },
      turns: {
        type: "number",
        description: "Number of spiral turns (4-12, default: 8).",
      },
      mirror: {
        type: "boolean",
        description: "Mirror the golden-triangle diagonal.",
      },
      variant: {
        type: "string",
        description: "Armature variant (full/major/reciprocals).",
      },
      preset: {
        type: "string",
        description: "Safe margins preset (title-safe/action-safe/broadcast/print-bleed/custom).",
      },
      margin: {
        type: "number",
        description: "Custom margin percentage (0-25).",
      },
      pattern: {
        type: "string",
        description: "Flow path pattern (s-curve/z-pattern/c-curve/circular/diagonal).",
      },
      direction: {
        type: "string",
        description: "Flow path direction (normal/reversed).",
      },
      tension: {
        type: "number",
        description: "Flow path tension (0.1-0.9).",
      },
      ratio: {
        type: "string",
        description: "Musical ratio (diatessaron/diapente/diapason/double-diatessaron/custom).",
      },
      divisions: {
        type: "string",
        description: "Custom divisions as comma-separated decimals.",
      },
      rootRectangle: {
        type: "string",
        description: "Dynamic symmetry root rectangle (auto/root-2/root-3/root-4/root-5/root-phi/phi).",
      },
    },
    required: ["type"],
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const guideKey = input.type as string;
    const guideDef = GUIDE_TYPES[guideKey as keyof typeof GUIDE_TYPES];
    if (!guideDef) return errorResult(`Unknown composition guide type '${guideKey}'.`);

    const defaults = guideDef.createDefault();
    const properties = { ...defaults };

    // Merge user-provided overrides
    const overrideKeys = [
      "guideColor", "orientation", "showRectangles", "turns", "mirror",
      "variant", "preset", "margin", "pattern", "direction", "tension",
      "ratio", "divisions", "rootRectangle",
    ];
    for (const key of overrideKeys) {
      if (input[key] !== undefined) properties[key] = input[key] as string | number | boolean;
    }

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: guideDef.typeId,
      name: guideDef.displayName,
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties,
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(`Added ${guideDef.displayName} layer '${id}'.`);
  },
};

export const suggestFocalPointsTool: McpToolDefinition = {
  name: "suggest_focal_points",
  description:
    "Return focal point coordinates for the current canvas based on a composition system.",
  inputSchema: {
    type: "object",
    properties: {
      system: {
        type: "string",
        enum: ["thirds", "golden-ratio", "armature", "phi-grid"],
        description: "Composition system to use (default: thirds).",
      },
    },
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const system = (input.system as string) ?? "thirds";
    const w = context.canvasWidth;
    const h = context.canvasHeight;

    let points: Array<{ label: string; x: number; y: number }>;
    let strongest: string;

    switch (system) {
      case "thirds":
        points = [
          { label: "upper-left", x: Math.round(w / 3), y: Math.round(h / 3) },
          { label: "upper-right", x: Math.round((2 * w) / 3), y: Math.round(h / 3) },
          { label: "lower-left", x: Math.round(w / 3), y: Math.round((2 * h) / 3) },
          { label: "lower-right", x: Math.round((2 * w) / 3), y: Math.round((2 * h) / 3) },
        ];
        strongest = "upper-left + lower-right (reading diagonal)";
        break;

      case "golden-ratio": {
        const phiInv = 1 / PHI;
        points = [
          { label: "upper-left", x: Math.round(w * (1 - phiInv)), y: Math.round(h * (1 - phiInv)) },
          { label: "upper-right", x: Math.round(w * phiInv), y: Math.round(h * (1 - phiInv)) },
          { label: "lower-left", x: Math.round(w * (1 - phiInv)), y: Math.round(h * phiInv) },
          { label: "lower-right", x: Math.round(w * phiInv), y: Math.round(h * phiInv) },
        ];
        strongest = "upper-right + lower-left (golden cross)";
        break;
      }

      case "armature": {
        // Armature "eyes" — where main diagonals cross reciprocals
        const eyes = [
          lineIntersection(0, 0, w, h, w, 0, w / 2, h),
          lineIntersection(0, 0, w, h, w, 0, 0, h / 2),
          lineIntersection(w, 0, 0, h, 0, 0, w / 2, h),
          lineIntersection(w, 0, 0, h, 0, 0, w, h / 2),
        ];
        points = eyes
          .filter((e): e is { x: number; y: number } => e !== null)
          .map((e, i) => ({
            label: `Eye ${i + 1}`,
            x: Math.round(e.x),
            y: Math.round(e.y),
          }));
        strongest = points.length >= 4
          ? `${points[0]!.label} + ${points[3]!.label} (baroque diagonal)`
          : "center";
        break;
      }

      case "phi-grid": {
        const phiInv = 1 / PHI;
        points = [
          { label: "upper-left", x: Math.round(w * (1 - phiInv)), y: Math.round(h * (1 - phiInv)) },
          { label: "upper-right", x: Math.round(w * phiInv), y: Math.round(h * (1 - phiInv)) },
          { label: "lower-left", x: Math.round(w * (1 - phiInv)), y: Math.round(h * phiInv) },
          { label: "lower-right", x: Math.round(w * phiInv), y: Math.round(h * phiInv) },
        ];
        strongest = "upper-right + lower-left (phi cross)";
        break;
      }

      default:
        return errorResult(`Unknown system '${system}'.`);
    }

    const lines = [`Focal points for ${w}x${h} canvas using "${system}" system:`];
    for (const p of points) {
      lines.push(`  ${p.label}: (${p.x}, ${p.y})`);
    }
    lines.push(`Strongest pair: ${strongest}`);
    return textResult(lines.join("\n"));
  },
};

export const suggestFlowPathTool: McpToolDefinition = {
  name: "suggest_flow_path",
  description:
    "Return flow path waypoints and suggested element placement for the current canvas.",
  inputSchema: {
    type: "object",
    properties: {
      goal: {
        type: "string",
        enum: [
          "read-left-to-right",
          "dramatic-diagonal",
          "circular-focus",
          "narrative-sequence",
        ],
        description: "Visual flow goal.",
      },
    },
    required: ["goal"],
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const goal = input.goal as string;
    const w = context.canvasWidth;
    const h = context.canvasHeight;
    const m = 0.1; // 10% margin

    let pattern: string;
    let waypoints: Array<{ label: string; x: number; y: number }>;
    let placement: string[];

    switch (goal) {
      case "read-left-to-right":
        pattern = "Z-pattern";
        waypoints = [
          { label: "entry point (top-left)", x: Math.round(w * m), y: Math.round(h * m) },
          { label: "first scan (top-right)", x: Math.round(w * (1 - m)), y: Math.round(h * m) },
          { label: "diagonal transition (bottom-left)", x: Math.round(w * m), y: Math.round(h * (1 - m)) },
          { label: "exit point (bottom-right)", x: Math.round(w * (1 - m)), y: Math.round(h * (1 - m)) },
        ];
        placement = [
          "Primary subject: waypoint 2 or 4",
          "Supporting elements: along diagonal between 2→3",
        ];
        break;

      case "dramatic-diagonal":
        pattern = "Diagonal";
        waypoints = [
          { label: "entry (top-left)", x: Math.round(w * m), y: Math.round(h * m) },
          { label: "midpoint", x: Math.round(w * 0.5), y: Math.round(h * 0.5) },
          { label: "exit (bottom-right)", x: Math.round(w * (1 - m)), y: Math.round(h * (1 - m)) },
        ];
        placement = [
          "Primary subject: midpoint or golden section of diagonal",
          "Tension elements: offset from main diagonal",
        ];
        break;

      case "circular-focus":
        pattern = "Circular";
        waypoints = [
          { label: "top", x: Math.round(w * 0.5), y: Math.round(h * 0.15) },
          { label: "right", x: Math.round(w * 0.85), y: Math.round(h * 0.5) },
          { label: "bottom", x: Math.round(w * 0.5), y: Math.round(h * 0.85) },
          { label: "left", x: Math.round(w * 0.15), y: Math.round(h * 0.5) },
        ];
        placement = [
          "Primary subject: center of canvas",
          "Supporting elements: along circular path",
        ];
        break;

      case "narrative-sequence":
        pattern = "S-curve";
        waypoints = [
          { label: "opening (top-left)", x: Math.round(w * m), y: Math.round(h * m) },
          { label: "development (right)", x: Math.round(w * (1 - m)), y: Math.round(h * 0.5) },
          { label: "climax (center-right)", x: Math.round(w * 0.6), y: Math.round(h * 0.5) },
          { label: "resolution (bottom-right)", x: Math.round(w * (1 - m)), y: Math.round(h * (1 - m)) },
        ];
        placement = [
          "Primary subject: waypoint 3 (climax)",
          "Secondary elements: along S-curve path",
        ];
        break;

      default:
        return errorResult(`Unknown goal '${goal}'.`);
    }

    const lines = [`Flow path for "${goal}" on ${w}x${h} canvas:`];
    lines.push(`  Pattern: ${pattern}`);
    lines.push("  Waypoints:");
    waypoints.forEach((wp, i) => {
      lines.push(`    ${i + 1}. (${wp.x}, ${wp.y}) — ${wp.label}`);
    });
    lines.push("  Suggested element placement:");
    for (const p of placement) {
      lines.push(`    - ${p}`);
    }
    return textResult(lines.join("\n"));
  },
};

export const clearCompositionGuidesTool: McpToolDefinition = {
  name: "clear_composition_guides",
  description: "Remove all composition guide layers from the layer stack.",
  inputSchema: {
    type: "object",
    properties: {},
  } satisfies JsonSchema,

  async handler(
    _input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const layers = context.layers.getAll();
    const guideIds = layers
      .filter((l) => l.type.startsWith("guides:"))
      .map((l) => l.id);

    if (guideIds.length === 0)
      return textResult("No guide layers to remove.");

    for (const id of guideIds) {
      context.layers.remove(id);
    }

    context.emitChange("layer-removed");
    return textResult(`Removed ${guideIds.length} guide layer(s).`);
  },
};

export const compositionMcpTools: McpToolDefinition[] = [
  addCompositionGuideTool,
  suggestFocalPointsTool,
  suggestFlowPathTool,
  clearCompositionGuidesTool,
];
