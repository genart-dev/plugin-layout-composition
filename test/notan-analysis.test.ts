import { describe, it, expect } from "vitest";
import { analyzeNotan } from "../src/notan-analysis.js";

/** Create a mock ImageData from an array of RGBA pixel values. */
function createImageData(width: number, height: number, pixels: number[]): ImageData {
  return {
    data: new Uint8ClampedArray(pixels),
    width,
    height,
    colorSpace: "srgb",
  } as ImageData;
}

/** Create a uniform-color ImageData. */
function uniformImage(width: number, height: number, r: number, g: number, b: number): ImageData {
  const data: number[] = [];
  for (let i = 0; i < width * height; i++) {
    data.push(r, g, b, 255);
  }
  return createImageData(width, height, data);
}

describe("analyzeNotan", () => {
  it("classifies all-white image as fully light", () => {
    const img = uniformImage(4, 4, 255, 255, 255);
    const result = analyzeNotan(img);
    expect(result.lightArea).toBe(16);
    expect(result.darkArea).toBe(0);
    expect(result.ratio).toBe(Infinity);
  });

  it("classifies all-black image as fully dark", () => {
    const img = uniformImage(4, 4, 0, 0, 0);
    const result = analyzeNotan(img);
    expect(result.lightArea).toBe(0);
    expect(result.darkArea).toBe(16);
    expect(result.ratio).toBe(0);
  });

  it("computes 1:1 ratio for half light half dark", () => {
    // 4x2: top row white, bottom row black
    const data: number[] = [];
    for (let i = 0; i < 4; i++) data.push(255, 255, 255, 255); // top row
    for (let i = 0; i < 4; i++) data.push(0, 0, 0, 255);       // bottom row
    const img = createImageData(4, 2, data);
    const result = analyzeNotan(img);
    expect(result.lightArea).toBe(4);
    expect(result.darkArea).toBe(4);
    expect(result.ratio).toBe(1);
  });

  it("respects custom threshold", () => {
    // Gray pixels at luminance ~128
    const img = uniformImage(2, 2, 128, 128, 128);
    // Default threshold 128 — luminance = 128 >= 128 → light
    const result128 = analyzeNotan(img, 128);
    expect(result128.lightArea).toBe(4);
    expect(result128.darkArea).toBe(0);

    // Higher threshold → all dark
    const result200 = analyzeNotan(img, 200);
    expect(result200.lightArea).toBe(0);
    expect(result200.darkArea).toBe(4);
  });

  it("computes correct center of mass for light pixels", () => {
    // 3x1: [white, black, black]
    const data = [
      255, 255, 255, 255,  // pixel 0,0 — light
      0, 0, 0, 255,        // pixel 1,0 — dark
      0, 0, 0, 255,        // pixel 2,0 — dark
    ];
    const img = createImageData(3, 1, data);
    const result = analyzeNotan(img);
    expect(result.lightArea).toBe(1);
    expect(result.darkArea).toBe(2);
    // Light center at x=0 → normalized = 0/(3-1) = 0
    expect(result.lightCenterX).toBeCloseTo(0, 5);
    // Dark center at avg(1,2) = 1.5 → normalized = 1.5/2 = 0.75
    expect(result.darkCenterX).toBeCloseTo(0.75, 5);
  });

  it("returns balanced for centered light mass", () => {
    // 3x1: [black, white, black]
    const data = [
      0, 0, 0, 255,
      255, 255, 255, 255,
      0, 0, 0, 255,
    ];
    const img = createImageData(3, 1, data);
    const result = analyzeNotan(img);
    // Light center at x=1 → normalized = 1/2 = 0.5
    expect(result.balance).toBe("balanced");
  });

  it("returns left-heavy when light mass is on the left", () => {
    // 4x1: [white, white, black, black]
    const data = [
      255, 255, 255, 255,
      255, 255, 255, 255,
      0, 0, 0, 255,
      0, 0, 0, 255,
    ];
    const img = createImageData(4, 1, data);
    const result = analyzeNotan(img);
    // Light center at avg(0,1)=0.5 → normalized = 0.5/3 ≈ 0.167
    expect(result.balance).toBe("left-heavy");
  });

  it("returns right-heavy when light mass is on the right", () => {
    // 4x1: [black, black, white, white]
    const data = [
      0, 0, 0, 255,
      0, 0, 0, 255,
      255, 255, 255, 255,
      255, 255, 255, 255,
    ];
    const img = createImageData(4, 1, data);
    const result = analyzeNotan(img);
    // Light center at avg(2,3)=2.5 → normalized = 2.5/3 ≈ 0.833
    expect(result.balance).toBe("right-heavy");
  });

  it("computes center of mass Y correctly", () => {
    // 1x3: [white, black, black]
    const data = [
      255, 255, 255, 255,  // pixel (0,0) — light
      0, 0, 0, 255,        // pixel (0,1) — dark
      0, 0, 0, 255,        // pixel (0,2) — dark
    ];
    const img = createImageData(1, 3, data);
    const result = analyzeNotan(img);
    // Light center Y at row 0 → normalized = 0/2 = 0
    expect(result.lightCenterY).toBeCloseTo(0, 5);
    // Dark center Y at avg(1,2) = 1.5 → normalized = 1.5/2 = 0.75
    expect(result.darkCenterY).toBeCloseTo(0.75, 5);
  });

  it("handles 1x1 image", () => {
    const img = createImageData(1, 1, [255, 255, 255, 255]);
    const result = analyzeNotan(img);
    expect(result.lightArea).toBe(1);
    expect(result.darkArea).toBe(0);
    // Center of a 1x1 → 0/0, should default gracefully
    expect(result.lightCenterX).toBeCloseTo(0, 5);
    expect(result.lightCenterY).toBeCloseTo(0, 5);
  });

  it("uses BT.709 luminance weighting", () => {
    // A pixel that is green-only at value 179:
    // luminance = 0.2126*0 + 0.7152*179 + 0.0722*0 ≈ 128.0
    const img = createImageData(1, 1, [0, 179, 0, 255]);
    const resultAt128 = analyzeNotan(img, 128);
    // 0.7152 * 179 = 128.02 → >= 128 → light
    expect(resultAt128.lightArea).toBe(1);

    // Same green but threshold 129 → dark
    const resultAt129 = analyzeNotan(img, 129);
    expect(resultAt129.darkArea).toBe(1);
  });
});
