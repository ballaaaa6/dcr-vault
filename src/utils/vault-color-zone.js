// Boundaries are inclusive at the start and exclusive at the end.
const hueBoundaries = [12, 22, 32, 42, 52, 70, 105, 145, 170, 188, 202, 217, 235, 255, 275, 293, 315, 335, 350, 360];

export const vaultColorZoneNames = Object.freeze([
  'black', 'gray', 'white', 'brown', 'red', 'red-orange', 'orange', 'orange-gold',
  'gold', 'yellow', 'yellow-green', 'green', 'mint', 'teal', 'cyan', 'water-blue',
  'blue', 'indigo', 'blue-violet', 'purple', 'purple-pink', 'magenta', 'pink', 'rose-red'
]);

/** Classify a canonical #RRGGBB color into exactly one of 24 RGB zones. */
export function vaultColorZone(hex) {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const values = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = values;
  const max = Math.max(...values), min = Math.min(...values), delta = max - min;
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  if (lightness < .18) return 1;
  if (lightness >= .9 && (saturation < .35 || delta <= .06)) return 3;
  if (saturation < .15) return lightness >= .85 ? 3 : 2;
  let hue = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue = ((hue * 60) + 360) % 360;
  if (hue >= 15 && hue < 45 && lightness < .4) return 4;
  return 5 + hueBoundaries.findIndex(boundary => hue < boundary);
}
