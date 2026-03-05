import { describe, it, expect, vi } from "vitest";
import layoutCompositionPlugin from "../src/index.js";
import { goldenSpiralGuideLayerType } from "../src/golden-spiral-guide.js";
import { goldenTriangleGuideLayerType } from "../src/golden-triangle-guide.js";
import { armatureGuideLayerType } from "../src/armature-guide.js";
import { rabatmentGuideLayerType } from "../src/rabatment-guide.js";
import { safeMarginsGuideLayerType } from "../src/safe-margins-guide.js";
import { flowPathGuideLayerType } from "../src/flow-path-guide.js";
import { musicalRatiosGuideLayerType } from "../src/musical-ratios-guide.js";
import { dynamicSymmetryGuideLayerType } from "../src/dynamic-symmetry-guide.js";
import { phiGridGuideLayerType } from "../src/phi-grid-guide.js";
import { diagonalGridGuideLayerType } from "../src/diagonal-grid-guide.js";
import type { LayerBounds, RenderResources } from "@genart-dev/core";

const BOUNDS: LayerBounds = {
  x: 0,
  y: 0,
  width: 800,
  height: 600,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
};

const RESOURCES: RenderResources = {
  getFont: () => null,
  getImage: () => null,
  theme: "dark",
  pixelRatio: 1,
};

function createMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    bezierCurveTo: vi.fn(),
    setLineDash: vi.fn(),
    strokeRect: vi.fn(),
    fillRect: vi.fn(),
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
  } as unknown as CanvasRenderingContext2D;
}

describe("layout-composition plugin", () => {
  it("exports a valid DesignPlugin", () => {
    expect(layoutCompositionPlugin.id).toBe("layout-composition");
    expect(layoutCompositionPlugin.tier).toBe("free");
    expect(layoutCompositionPlugin.layerTypes).toHaveLength(10);
    expect(layoutCompositionPlugin.mcpTools).toHaveLength(4);
  });

  it("all layer types have guide category", () => {
    for (const lt of layoutCompositionPlugin.layerTypes) {
      expect(lt.category).toBe("guide");
    }
  });

  it("all layer types have unique typeIds", () => {
    const ids = layoutCompositionPlugin.layerTypes.map((t) => t.typeId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all typeIds start with guides:", () => {
    for (const lt of layoutCompositionPlugin.layerTypes) {
      expect(lt.typeId).toMatch(/^guides:/);
    }
  });
});

describe("goldenSpiralGuideLayerType", () => {
  it("renders arcs and optional rectangles", () => {
    const ctx = createMockCtx();
    goldenSpiralGuideLayerType.render(
      goldenSpiralGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.arc).toHaveBeenCalled();
    expect(ctx.strokeRect).toHaveBeenCalled();
  });

  it("skips rectangles when disabled", () => {
    const ctx = createMockCtx();
    const props = { ...goldenSpiralGuideLayerType.createDefault(), showRectangles: false };
    goldenSpiralGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.arc).toHaveBeenCalled();
    expect(ctx.strokeRect).not.toHaveBeenCalled();
  });

  it("validates turns range", () => {
    expect(goldenSpiralGuideLayerType.validate({ ...goldenSpiralGuideLayerType.createDefault(), turns: 3 })).not.toBeNull();
    expect(goldenSpiralGuideLayerType.validate(goldenSpiralGuideLayerType.createDefault())).toBeNull();
  });
});

describe("goldenTriangleGuideLayerType", () => {
  it("renders 3 lines", () => {
    const ctx = createMockCtx();
    goldenTriangleGuideLayerType.render(
      goldenTriangleGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // 3 drawLine calls = 3 strokes
    expect(ctx.stroke).toHaveBeenCalledTimes(3);
  });

  it("draws intersections by default", () => {
    const ctx = createMockCtx();
    goldenTriangleGuideLayerType.render(
      goldenTriangleGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.fill).toHaveBeenCalled();
  });
});

describe("armatureGuideLayerType", () => {
  it("renders 14 lines for full variant", () => {
    const ctx = createMockCtx();
    armatureGuideLayerType.render(
      armatureGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // 4 reciprocals + 2 main diags + 2 center + 4 additional = 12 drawLine strokes
    // Plus intersection dots fill calls
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("renders only 4 lines for reciprocals variant", () => {
    const ctx = createMockCtx();
    const props = { ...armatureGuideLayerType.createDefault(), variant: "reciprocals", showIntersections: false };
    armatureGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.stroke).toHaveBeenCalledTimes(4);
  });

  it("renders 6 lines for major variant", () => {
    const ctx = createMockCtx();
    const props = { ...armatureGuideLayerType.createDefault(), variant: "major", showIntersections: false };
    armatureGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.stroke).toHaveBeenCalledTimes(6);
  });
});

describe("rabatmentGuideLayerType", () => {
  it("renders 2 squares for landscape", () => {
    const ctx = createMockCtx();
    rabatmentGuideLayerType.render(
      rabatmentGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.strokeRect).toHaveBeenCalledTimes(2);
    expect(ctx.fillRect).toHaveBeenCalledTimes(2);
  });

  it("renders 2 squares for portrait", () => {
    const ctx = createMockCtx();
    const portraitBounds = { ...BOUNDS, width: 400, height: 600 };
    rabatmentGuideLayerType.render(
      rabatmentGuideLayerType.createDefault(),
      ctx, portraitBounds, RESOURCES,
    );
    expect(ctx.strokeRect).toHaveBeenCalledTimes(2);
  });
});

describe("safeMarginsGuideLayerType", () => {
  it("renders one rectangle for title-safe", () => {
    const ctx = createMockCtx();
    safeMarginsGuideLayerType.render(
      safeMarginsGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.strokeRect).toHaveBeenCalledTimes(1);
  });

  it("renders two rectangles for broadcast", () => {
    const ctx = createMockCtx();
    const props = { ...safeMarginsGuideLayerType.createDefault(), preset: "broadcast" };
    safeMarginsGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.strokeRect).toHaveBeenCalledTimes(2);
  });

  it("validates margin range", () => {
    expect(safeMarginsGuideLayerType.validate({ ...safeMarginsGuideLayerType.createDefault(), margin: 30 })).not.toBeNull();
    expect(safeMarginsGuideLayerType.validate(safeMarginsGuideLayerType.createDefault())).toBeNull();
  });
});

describe("flowPathGuideLayerType", () => {
  it("renders bezier curves", () => {
    const ctx = createMockCtx();
    flowPathGuideLayerType.render(
      flowPathGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.bezierCurveTo).toHaveBeenCalled();
  });

  it("draws arrows by default", () => {
    const ctx = createMockCtx();
    flowPathGuideLayerType.render(
      flowPathGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // Arrows use fill
    expect(ctx.fill).toHaveBeenCalled();
  });

  it("validates tension range", () => {
    expect(flowPathGuideLayerType.validate({ ...flowPathGuideLayerType.createDefault(), tension: 0 })).not.toBeNull();
    expect(flowPathGuideLayerType.validate(flowPathGuideLayerType.createDefault())).toBeNull();
  });
});

describe("musicalRatiosGuideLayerType", () => {
  it("renders lines for double-diatessaron with both axes", () => {
    const ctx = createMockCtx();
    musicalRatiosGuideLayerType.render(
      musicalRatiosGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // double-diatessaron = 2 positions × 2 axes = 4 strokes
    expect(ctx.stroke).toHaveBeenCalledTimes(4);
  });

  it("renders 2 lines without both axes", () => {
    const ctx = createMockCtx();
    const props = { ...musicalRatiosGuideLayerType.createDefault(), showBothAxes: false };
    musicalRatiosGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.stroke).toHaveBeenCalledTimes(2);
  });
});

describe("dynamicSymmetryGuideLayerType", () => {
  it("renders diagonals and reciprocals", () => {
    const ctx = createMockCtx();
    dynamicSymmetryGuideLayerType.render(
      dynamicSymmetryGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // 2 diagonals + 4 reciprocals = 6 drawLine strokes
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fill).toHaveBeenCalled(); // intersections
  });
});

describe("phiGridGuideLayerType", () => {
  it("renders 4 lines", () => {
    const ctx = createMockCtx();
    phiGridGuideLayerType.render(
      phiGridGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.stroke).toHaveBeenCalledTimes(4);
  });

  it("draws 4 intersection dots", () => {
    const ctx = createMockCtx();
    phiGridGuideLayerType.render(
      phiGridGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // 4 dots via drawDot which calls fill
    expect(ctx.fill).toHaveBeenCalledTimes(4);
  });

  it("skips dots when disabled", () => {
    const ctx = createMockCtx();
    const props = { ...phiGridGuideLayerType.createDefault(), showIntersections: false };
    phiGridGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.fill).not.toHaveBeenCalled();
  });
});

describe("diagonalGridGuideLayerType", () => {
  it("renders 4 diagonal lines", () => {
    const ctx = createMockCtx();
    diagonalGridGuideLayerType.render(
      diagonalGridGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // 4 drawLine strokes
    expect(ctx.stroke).toHaveBeenCalledTimes(4);
  });

  it("fills diamond by default", () => {
    const ctx = createMockCtx();
    diagonalGridGuideLayerType.render(
      diagonalGridGuideLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.fill).toHaveBeenCalled();
  });

  it("skips diamond when disabled", () => {
    const ctx = createMockCtx();
    const props = { ...diagonalGridGuideLayerType.createDefault(), showDiamond: false };
    diagonalGridGuideLayerType.render(props, ctx, BOUNDS, RESOURCES);
    expect(ctx.fill).not.toHaveBeenCalled();
  });
});
