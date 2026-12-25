// The accent colour is chosen in the dashboard and can be anything. These
// functions make sure that what is written on it, or in it, can still be read.

type Rgb = [number, number, number];

const INK = "#17201c";
const PAPER = "#ffffff";

export function parseHex(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const full = match[1].length === 3 ? match[1].replace(/./g, "$&$&") : match[1];
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16)) as Rgb;
}

const toHex = (rgb: Rgb) =>
  `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio as defined by WCAG, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [a, b].map((hex) => luminance(parseHex(hex) ?? [0, 0, 0]));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Dark or light text, whichever is easier to read on this colour. */
export function inkOn(background: string): string {
  return contrast(INK, background) >= contrast(PAPER, background) ? INK : PAPER;
}

/** The colour itself, darkened or lightened just enough to be read as text. */
export function readableOn(color: string, background: string): string {
  const from = parseHex(color);
  if (!from) return inkOn(background);
  const target = parseHex(inkOn(background))!;
  for (let share = 0; share < 1; share += 0.05) {
    const mixed = toHex(from.map((value, i) => value + (target[i] - value) * share) as Rgb);
    if (contrast(mixed, background) >= 4.5) return mixed;
  }
  return toHex(target);
}
