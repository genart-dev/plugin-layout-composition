/**
 * Notan analysis — computes light/dark mass balance from image data.
 *
 * Notan is a Japanese design concept focusing on the interplay of light
 * and dark. This function classifies every pixel as light or dark based
 * on luminance, then computes area ratios and center-of-mass for each
 * group, useful for evaluating compositional balance.
 */

/** Result of a notan (light/dark) analysis. */
export interface NotanResult {
  /** Number of light pixels. */
  lightArea: number;
  /** Number of dark pixels. */
  darkArea: number;
  /** Ratio of light to dark area (lightArea / darkArea). Infinity if darkArea === 0. */
  ratio: number;
  /** Qualitative balance assessment. */
  balance: "left-heavy" | "right-heavy" | "balanced";
  /** Center-of-mass X for light pixels (normalized 0–1). 0.5 if no light pixels. */
  lightCenterX: number;
  /** Center-of-mass Y for light pixels (normalized 0–1). 0.5 if no light pixels. */
  lightCenterY: number;
  /** Center-of-mass X for dark pixels (normalized 0–1). 0.5 if no dark pixels. */
  darkCenterX: number;
  /** Center-of-mass Y for dark pixels (normalized 0–1). 0.5 if no dark pixels. */
  darkCenterY: number;
}

/**
 * Analyze the light/dark mass balance of an image.
 *
 * @param imageData - Standard ImageData with RGBA pixel data.
 * @param threshold - Luminance threshold (0–255) for classifying light vs dark.
 *                    Defaults to 128.
 * @returns A NotanResult describing the balance of light and dark areas.
 */
export function analyzeNotan(
  imageData: ImageData,
  threshold: number = 128,
): NotanResult {
  const { data, width, height } = imageData;
  const totalPixels = width * height;

  let lightArea = 0;
  let darkArea = 0;
  let lightSumX = 0;
  let lightSumY = 0;
  let darkSumX = 0;
  let darkSumY = 0;

  for (let i = 0; i < totalPixels; i++) {
    const offset = i * 4;
    const r = data[offset]!;
    const g = data[offset + 1]!;
    const b = data[offset + 2]!;

    // ITU-R BT.709 luminance
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    const px = i % width;
    const py = Math.floor(i / width);

    if (luminance >= threshold) {
      lightArea++;
      lightSumX += px;
      lightSumY += py;
    } else {
      darkArea++;
      darkSumX += px;
      darkSumY += py;
    }
  }

  // Normalize centers of mass to 0–1
  const lightCenterX = lightArea > 0 ? lightSumX / lightArea / (width - 1 || 1) : 0.5;
  const lightCenterY = lightArea > 0 ? lightSumY / lightArea / (height - 1 || 1) : 0.5;
  const darkCenterX = darkArea > 0 ? darkSumX / darkArea / (width - 1 || 1) : 0.5;
  const darkCenterY = darkArea > 0 ? darkSumY / darkArea / (height - 1 || 1) : 0.5;

  const ratio = darkArea > 0 ? lightArea / darkArea : Infinity;

  // Determine balance by comparing light center-of-mass X to midpoint
  let balance: NotanResult["balance"];
  if (lightArea === 0 && darkArea === 0) {
    balance = "balanced";
  } else {
    const lightBias = lightCenterX - 0.5;
    if (Math.abs(lightBias) < 0.05) {
      balance = "balanced";
    } else if (lightBias < 0) {
      balance = "left-heavy";
    } else {
      balance = "right-heavy";
    }
  }

  return {
    lightArea,
    darkArea,
    ratio,
    balance,
    lightCenterX,
    lightCenterY,
    darkCenterX,
    darkCenterY,
  };
}
