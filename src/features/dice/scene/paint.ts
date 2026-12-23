/** The two paintings of a die: what each point looks like, and how it takes the light. */
export interface Paintings {
  color: CanvasRenderingContext2D;
  /** Roughness in green, metalness in blue. */
  surface: CanvasRenderingContext2D;
}

export interface Finish {
  color: string | CanvasGradient;
  roughness: number;
  metalness: number;
}

const channel = (share: number) => Math.round(share * 255);

export const surfaceColor = (roughness: number, metalness: number) => `rgb(0 ${channel(roughness)} ${channel(metalness)})`;

/** A colour with this share of another. Computed, since a gradient refuses what a browser cannot read, and stops the throw. */
export const blend = (from: string, to: string, share: number) => `rgb(${[1, 3, 5].map((at) => {
  const [own, other] = [from, to].map((hex) => Number.parseInt(hex.slice(at, at + 2), 16));
  return Math.round(own + (other - own) * share);
}).join(' ')})`;

/** Draws the same shape on both, each with its own colour. */
export function paintBoth({ color, surface }: Paintings, finish: Finish, draw: (context: CanvasRenderingContext2D) => void) {
  [[color, finish.color], [surface, surfaceColor(finish.roughness, finish.metalness)]].forEach(([target, paint]) => {
    const context = target as CanvasRenderingContext2D;
    context.fillStyle = paint as string;
    context.strokeStyle = paint as string;
    context.beginPath();
    draw(context);
  });
}
