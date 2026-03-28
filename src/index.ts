import type { DesignPlugin, PluginContext } from "@genart-dev/core";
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
import { compositionMcpTools } from "./composition-tools.js";

const layoutCompositionPlugin: DesignPlugin = {
  id: "layout-composition",
  name: "Layout Composition",
  version: "0.2.0",
  tier: "free",
  description:
    "Advanced composition guides: golden spiral, golden triangle, harmonic armature, rabatment, safe margins, flow path, musical ratios, dynamic symmetry, phi grid, diagonal grid.",

  layerTypes: [
    goldenSpiralGuideLayerType,
    goldenTriangleGuideLayerType,
    armatureGuideLayerType,
    rabatmentGuideLayerType,
    safeMarginsGuideLayerType,
    flowPathGuideLayerType,
    musicalRatiosGuideLayerType,
    dynamicSymmetryGuideLayerType,
    phiGridGuideLayerType,
    diagonalGridGuideLayerType,
  ],
  tools: [],
  exportHandlers: [],
  mcpTools: compositionMcpTools,

  async initialize(_context: PluginContext): Promise<void> {
    // No async setup needed
  },

  dispose(): void {
    // No resources to release
  },
};

export default layoutCompositionPlugin;
export { goldenSpiralGuideLayerType } from "./golden-spiral-guide.js";
export { goldenTriangleGuideLayerType } from "./golden-triangle-guide.js";
export { armatureGuideLayerType } from "./armature-guide.js";
export { rabatmentGuideLayerType } from "./rabatment-guide.js";
export { safeMarginsGuideLayerType } from "./safe-margins-guide.js";
export { flowPathGuideLayerType } from "./flow-path-guide.js";
export { musicalRatiosGuideLayerType } from "./musical-ratios-guide.js";
export { dynamicSymmetryGuideLayerType } from "./dynamic-symmetry-guide.js";
export { phiGridGuideLayerType } from "./phi-grid-guide.js";
export { diagonalGridGuideLayerType } from "./diagonal-grid-guide.js";
export { compositionMcpTools } from "./composition-tools.js";
export {
  lineIntersection,
  perpendicularFoot,
  goldenSubdivide,
  bezierPoint,
  bezierTangent,
  nearestRootRectangle,
  musicalRatioPositions,
  PHI,
} from "./math.js";
export { analyzeNotan } from "./notan-analysis.js";
export type { NotanResult } from "./notan-analysis.js";
