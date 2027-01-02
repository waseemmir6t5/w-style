export interface ColorSelection {
  color: string;
  colorHex: string;
}

interface HslColor {
  hue: number;
  saturation: number;
  lightness: number;
}

function toHsl(value: string): HslColor | null {
  if (!/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value)) return null;

  const hex = value.length === 4
    ? value.slice(1).split("").map((digit) => `${digit}${digit}`).join("")
    : value.slice(1);
  const red = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const green = Number.parseInt(hex.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(hex.slice(4, 6), 16) / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const difference = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  const saturation = difference === 0
    ? 0
    : difference / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;

  if (difference > 0) {
    if (maximum === red) hue = ((green - blue) / difference) % 6;
    else if (maximum === green) hue = (blue - red) / difference + 2;
    else hue = (red - green) / difference + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return { hue, saturation, lightness };
}

function isNeutral(color: HslColor) {
  return color.saturation < 0.18 || color.lightness < 0.12 || color.lightness > 0.9;
}

export function colorPairingTip(items: ColorSelection[]) {
  const current = items[items.length - 1];
  if (!current) return "Choose a product to get a color-pairing tip.";

  const previous = items[items.length - 2];
  if (!previous) {
    return `${current.color} is your starting shade. Add another piece to see how the colors work together.`;
  }

  const currentHsl = toHsl(current.colorHex);
  const previousHsl = toHsl(previous.colorHex);
  if (!currentHsl || !previousHsl) {
    return "Compare the selected product swatches, then use a neutral piece to balance the look.";
  }

  if (isNeutral(currentHsl) || isNeutral(previousHsl)) {
    return `${current.color} and ${previous.color} include a versatile neutral. Keep the remaining pieces simple to let your selected items stand out.`;
  }

  const difference = Math.abs(currentHsl.hue - previousHsl.hue);
  const hueDistance = Math.min(difference, 360 - difference);
  if (hueDistance <= 35) {
    return `${current.color} and ${previous.color} sit close on the color wheel. This tonal pairing works well with a neutral accessory.`;
  }
  if (hueDistance >= 145) {
    return `${current.color} and ${previous.color} create a complementary contrast. Let one shade be the accent and keep other pieces neutral.`;
  }

  return `${current.color} adds a balanced contrast to ${previous.color}. A neutral layer can tie the outfit together.`;
}
