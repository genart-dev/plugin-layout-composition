/**
 * Composition Guides Gallery (ADR 045)
 *
 * Montage 1: test-renders/composition-guides.png
 *   2 rows × 5 columns — one cell per guide type (10 total)
 *
 * Montage 2: test-renders/composition-guides-variations.png
 *   Golden spiral (4 orientations), Armature (3 variants),
 *   Flow path (5 patterns), Dynamic symmetry (3 root rects),
 *   Musical ratios (diatessaron vs double-diatessaron)
 */
const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

const {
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
} = require("./dist/index.cjs");

const CW = 600;
const CH = 400;
const PAD = 10;
const LABEL_H = 28;
const resources = { getFont: () => null, getImage: () => null, theme: "light", pixelRatio: 1 };

function cellBounds(col, row) {
  const x = PAD + col * (CW + PAD);
  const y = PAD + row * (CH + LABEL_H + PAD) + LABEL_H;
  return { x, y, width: CW, height: CH, rotation: 0, scaleX: 1, scaleY: 1 };
}

function drawLabel(ctx, col, row, title) {
  const x = PAD + col * (CW + PAD);
  const y = PAD + row * (CH + LABEL_H + PAD);
  ctx.fillStyle = "#333333";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(title, x + 6, y + 18);
}

function border(ctx, b) {
  ctx.strokeStyle = "#cccccc";
  ctx.lineWidth = 0.5;
  ctx.setLineDash([]);
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.width - 1, b.height - 1);
}

function cellBg(ctx, b) {
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(b.x, b.y, b.width, b.height);
}

const outDir = path.join(__dirname, "test-renders");
fs.mkdirSync(outDir, { recursive: true });

// ── Montage 1: All 10 guide types ──────────────────────────────────────────

const COLS1 = 5;
const ROWS1 = 2;
const W1 = COLS1 * CW + (COLS1 + 1) * PAD;
const H1 = ROWS1 * (CH + LABEL_H) + (ROWS1 + 1) * PAD;

const canvas1 = createCanvas(W1, H1);
const ctx1 = canvas1.getContext("2d");
ctx1.fillStyle = "#f5f5f0";
ctx1.fillRect(0, 0, W1, H1);

const guides = [
  { type: goldenSpiralGuideLayerType, name: "Golden Spiral" },
  { type: goldenTriangleGuideLayerType, name: "Golden Triangle" },
  { type: armatureGuideLayerType, name: "Harmonic Armature" },
  { type: rabatmentGuideLayerType, name: "Rabatment" },
  { type: safeMarginsGuideLayerType, name: "Safe Margins" },
  { type: flowPathGuideLayerType, name: "Flow Path" },
  { type: musicalRatiosGuideLayerType, name: "Musical Ratios" },
  { type: dynamicSymmetryGuideLayerType, name: "Dynamic Symmetry" },
  { type: phiGridGuideLayerType, name: "Phi Grid" },
  { type: diagonalGridGuideLayerType, name: "Diagonal Grid" },
];

guides.forEach((g, i) => {
  const col = i % COLS1;
  const row = Math.floor(i / COLS1);
  const b = cellBounds(col, row);
  cellBg(ctx1, b);
  border(ctx1, b);
  drawLabel(ctx1, col, row, g.name);
  const props = g.type.createDefault();
  g.type.render(props, ctx1, b, resources);
});

const outPath1 = path.join(outDir, "composition-guides.png");
fs.writeFileSync(outPath1, canvas1.toBuffer("image/png"));
console.log(`Wrote ${outPath1}`);

// ── Montage 2: Variations ──────────────────────────────────────────────────

const COLS2 = 5;
const ROWS2 = 4;
const W2 = COLS2 * CW + (COLS2 + 1) * PAD;
const H2 = ROWS2 * (CH + LABEL_H) + (ROWS2 + 1) * PAD;

const canvas2 = createCanvas(W2, H2);
const ctx2 = canvas2.getContext("2d");
ctx2.fillStyle = "#f5f5f0";
ctx2.fillRect(0, 0, W2, H2);

// Row 0: Golden spiral in 4 orientations + golden triangle mirrored
const spiralOrientations = ["top-left", "top-right", "bottom-left", "bottom-right"];
spiralOrientations.forEach((ori, i) => {
  const b = cellBounds(i, 0);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, i, 0, `Spiral: ${ori}`);
  const props = { ...goldenSpiralGuideLayerType.createDefault(), orientation: ori };
  goldenSpiralGuideLayerType.render(props, ctx2, b, resources);
});
{
  const b = cellBounds(4, 0);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, 4, 0, "Triangle: mirrored");
  const props = { ...goldenTriangleGuideLayerType.createDefault(), mirror: true };
  goldenTriangleGuideLayerType.render(props, ctx2, b, resources);
}

// Row 1: Armature variants (3) + safe margins presets (2)
const armatureVariants = ["full", "major", "reciprocals"];
armatureVariants.forEach((v, i) => {
  const b = cellBounds(i, 1);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, i, 1, `Armature: ${v}`);
  const props = { ...armatureGuideLayerType.createDefault(), variant: v };
  armatureGuideLayerType.render(props, ctx2, b, resources);
});
{
  const b = cellBounds(3, 1);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, 3, 1, "Margins: broadcast");
  const props = { ...safeMarginsGuideLayerType.createDefault(), preset: "broadcast" };
  safeMarginsGuideLayerType.render(props, ctx2, b, resources);
}
{
  const b = cellBounds(4, 1);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, 4, 1, "Margins: print-bleed");
  const props = { ...safeMarginsGuideLayerType.createDefault(), preset: "print-bleed" };
  safeMarginsGuideLayerType.render(props, ctx2, b, resources);
}

// Row 2: Flow path in all 5 patterns
const flowPatterns = ["s-curve", "z-pattern", "c-curve", "circular", "diagonal"];
flowPatterns.forEach((p, i) => {
  const b = cellBounds(i, 2);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, i, 2, `Flow: ${p}`);
  const props = { ...flowPathGuideLayerType.createDefault(), pattern: p };
  flowPathGuideLayerType.render(props, ctx2, b, resources);
});

// Row 3: Dynamic symmetry (3 root rects) + Musical ratios (2 variants)
const rootRects = ["root-2", "phi", "root-5"];
rootRects.forEach((rr, i) => {
  const b = cellBounds(i, 3);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, i, 3, `DynSym: ${rr}`);
  const props = { ...dynamicSymmetryGuideLayerType.createDefault(), rootRectangle: rr };
  dynamicSymmetryGuideLayerType.render(props, ctx2, b, resources);
});
{
  const b = cellBounds(3, 3);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, 3, 3, "Music: diatessaron");
  const props = { ...musicalRatiosGuideLayerType.createDefault(), ratio: "diatessaron" };
  musicalRatiosGuideLayerType.render(props, ctx2, b, resources);
}
{
  const b = cellBounds(4, 3);
  cellBg(ctx2, b);
  border(ctx2, b);
  drawLabel(ctx2, 4, 3, "Music: double-diatessaron");
  const props = { ...musicalRatiosGuideLayerType.createDefault(), ratio: "double-diatessaron" };
  musicalRatiosGuideLayerType.render(props, ctx2, b, resources);
}

const outPath2 = path.join(outDir, "composition-guides-variations.png");
fs.writeFileSync(outPath2, canvas2.toBuffer("image/png"));
console.log(`Wrote ${outPath2}`);
