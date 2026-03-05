import { describe, it, expect, vi } from "vitest";
import {
  addCompositionGuideTool,
  suggestFocalPointsTool,
  suggestFlowPathTool,
  clearCompositionGuidesTool,
} from "../src/composition-tools.js";
import type {
  McpToolContext,
  DesignLayer,
  LayerStackAccessor,
} from "@genart-dev/core";

function createMockLayer(overrides: Partial<DesignLayer> = {}): DesignLayer {
  return {
    id: "guide-1",
    type: "guides:golden-spiral",
    name: "Golden Spiral",
    visible: true,
    locked: true,
    opacity: 1,
    blendMode: "normal",
    transform: {
      x: 0, y: 0, width: 900, height: 600,
      rotation: 0, scaleX: 1, scaleY: 1, anchorX: 0, anchorY: 0,
    },
    properties: {},
    ...overrides,
  };
}

function createMockContext(layers: DesignLayer[] = []): McpToolContext {
  const layerMap = new Map(layers.map((l) => [l.id, l]));

  const accessor: LayerStackAccessor = {
    getAll: () => layers,
    get: (id: string) => layerMap.get(id) ?? null,
    add: vi.fn((layer: DesignLayer) => {
      layers.push(layer);
      layerMap.set(layer.id, layer);
    }),
    remove: vi.fn((id: string) => {
      const idx = layers.findIndex((l) => l.id === id);
      if (idx >= 0) { layers.splice(idx, 1); layerMap.delete(id); return true; }
      return false;
    }),
    updateProperties: vi.fn(),
    updateTransform: vi.fn(),
    updateBlend: vi.fn(),
    reorder: vi.fn(),
    duplicate: vi.fn(() => "dup-id"),
    count: layers.length,
  };

  return {
    layers: accessor,
    sketchState: {
      seed: 42, params: {}, colorPalette: [],
      canvasWidth: 900, canvasHeight: 600, rendererId: "canvas2d",
    },
    canvasWidth: 900,
    canvasHeight: 600,
    resolveAsset: vi.fn(async () => null),
    captureComposite: vi.fn(async () => Buffer.from("")),
    emitChange: vi.fn(),
  };
}

describe("add_composition_guide tool", () => {
  it("adds a golden-spiral guide", async () => {
    const ctx = createMockContext();
    const result = await addCompositionGuideTool.handler(
      { type: "golden-spiral", orientation: "bottom-right" },
      ctx,
    );
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("guides:golden-spiral");
    expect(layer.properties.orientation).toBe("bottom-right");
    expect(layer.locked).toBe(true);
  });

  it("adds an armature guide", async () => {
    const ctx = createMockContext();
    await addCompositionGuideTool.handler({ type: "armature", variant: "major" }, ctx);
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("guides:armature");
    expect(layer.properties.variant).toBe("major");
  });

  it("adds a flow-path guide", async () => {
    const ctx = createMockContext();
    await addCompositionGuideTool.handler({ type: "flow-path", pattern: "z-pattern" }, ctx);
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("guides:flow-path");
    expect(layer.properties.pattern).toBe("z-pattern");
  });

  it("adds each guide type", async () => {
    const types = [
      "golden-spiral", "golden-triangle", "armature", "rabatment",
      "safe-margins", "flow-path", "musical-ratios", "dynamic-symmetry",
      "phi-grid", "diagonal-grid",
    ];
    for (const t of types) {
      const ctx = createMockContext();
      const result = await addCompositionGuideTool.handler({ type: t }, ctx);
      expect(result.isError).toBeUndefined();
      expect(ctx.layers.add).toHaveBeenCalledTimes(1);
    }
  });

  it("rejects unknown type", async () => {
    const ctx = createMockContext();
    const result = await addCompositionGuideTool.handler({ type: "unknown" }, ctx);
    expect(result.isError).toBe(true);
  });
});

describe("suggest_focal_points tool", () => {
  it("returns thirds focal points", async () => {
    const ctx = createMockContext();
    const result = await suggestFocalPointsTool.handler({ system: "thirds" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("900x600");
    expect(text).toContain("thirds");
    expect(text).toContain("upper-left");
  });

  it("returns armature focal points", async () => {
    const ctx = createMockContext();
    const result = await suggestFocalPointsTool.handler({ system: "armature" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("Eye");
    expect(text).toContain("armature");
  });

  it("defaults to thirds", async () => {
    const ctx = createMockContext();
    const result = await suggestFocalPointsTool.handler({}, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("thirds");
  });

  it("rejects unknown system", async () => {
    const ctx = createMockContext();
    const result = await suggestFocalPointsTool.handler({ system: "unknown" }, ctx);
    expect(result.isError).toBe(true);
  });
});

describe("suggest_flow_path tool", () => {
  it("returns Z-pattern for read-left-to-right", async () => {
    const ctx = createMockContext();
    const result = await suggestFlowPathTool.handler({ goal: "read-left-to-right" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("Z-pattern");
    expect(text).toContain("entry point");
    expect(text).toContain("900x600");
  });

  it("returns diagonal for dramatic-diagonal", async () => {
    const ctx = createMockContext();
    const result = await suggestFlowPathTool.handler({ goal: "dramatic-diagonal" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("Diagonal");
  });

  it("returns circular for circular-focus", async () => {
    const ctx = createMockContext();
    const result = await suggestFlowPathTool.handler({ goal: "circular-focus" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("Circular");
  });

  it("returns S-curve for narrative-sequence", async () => {
    const ctx = createMockContext();
    const result = await suggestFlowPathTool.handler({ goal: "narrative-sequence" }, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("S-curve");
  });

  it("rejects unknown goal", async () => {
    const ctx = createMockContext();
    const result = await suggestFlowPathTool.handler({ goal: "unknown" }, ctx);
    expect(result.isError).toBe(true);
  });
});

describe("clear_composition_guides tool", () => {
  it("removes all guide layers", async () => {
    const guides = [
      createMockLayer({ id: "g1", type: "guides:golden-spiral" }),
      createMockLayer({ id: "g2", type: "guides:armature" }),
    ];
    const ctx = createMockContext(guides);
    const result = await clearCompositionGuidesTool.handler({}, ctx);

    expect(result.isError).toBeUndefined();
    expect(ctx.layers.remove).toHaveBeenCalledTimes(2);
    expect(ctx.emitChange).toHaveBeenCalledWith("layer-removed");
  });

  it("reports when no guides exist", async () => {
    const ctx = createMockContext();
    const result = await clearCompositionGuidesTool.handler({}, ctx);
    const text = (result.content[0] as { text: string }).text;
    expect(text).toContain("No guide layers");
  });

  it("ignores non-guide layers", async () => {
    const nonGuide = createMockLayer({ id: "l1", type: "typography:text" });
    const ctx = createMockContext([nonGuide]);
    const result = await clearCompositionGuidesTool.handler({}, ctx);
    expect(ctx.layers.remove).not.toHaveBeenCalled();
  });
});
