/** Black or white, whichever reads better over a `#rgb`/`#rrggbb` color; white for the rest. */
export function contrastColor(background: string): '#000000' | '#ffffff' {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(background)?.[1];
  if (!hex) return '#ffffff';
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff';
}
