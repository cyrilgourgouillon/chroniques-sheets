/** Words on a canvas, for the pictures made to be sent. */
type Context = CanvasRenderingContext2D;

/** The words of a text, on as many lines as the width asks for. */
export function wrap(context: Context, text: string, width: number) {
  return text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const longer = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && context.measureText(longer).width > width) return [...lines, word];
    return [...lines.slice(0, -1), longer];
  }, []);
}

/** Two lines of nearly the same length read better than a word left alone. */
export function balanced(context: Context, lines: string[]) {
  if (lines.length !== 2) return lines;
  const words = lines.join(' ').split(' ');
  const widest = (parts: string[]) => Math.max(...parts.map((part) => context.measureText(part).width));
  return words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
    .reduce((best, parts) => (widest(parts) < widest(best) ? parts : best), lines);
}

/** The largest size at which the text fits in its lines. */
export function fit(context: Context, text: string, {
  family, sizes, width, most,
}: { family: string; sizes: readonly number[]; width: number; most: number }) {
  for (const size of sizes) {
    context.font = `400 ${size}px ${family}`;
    const lines = wrap(context, text, width);
    if (size === sizes[sizes.length - 1] || (lines.length <= most && lines.every((line) => context.measureText(line).width <= width))) return { size, lines: balanced(context, lines.slice(0, most)) };
  }
  return { size: sizes[0], lines: [text] };
}
