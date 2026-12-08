interface ThrowAxis {
  start: number;
  direction: 1 | -1;
}

export interface ThrowPath {
  x: ThrowAxis;
  y: ThrowAxis;
}

/** Visual randomness is independent of the random values used for the actual roll. */
export function createThrowPath(samples = crypto.getRandomValues(new Uint32Array(4))): ThrowPath {
  const [edge, along, offset, crossDirection] = samples;
  const horizontal = edge % 4 < 2;
  const across: ThrowAxis = {
    start: 0.015 + (offset / 2 ** 32) * 0.075,
    direction: edge % 2 === 0 ? 1 : -1,
  };
  const sideways: ThrowAxis = {
    start: 0.14 + (along / 2 ** 32) * 0.72,
    direction: crossDirection % 2 === 0 ? 1 : -1,
  };
  return horizontal ? { x: across, y: sideways } : { x: sideways, y: across };
}

export function positionOnAxis({ start, direction }: ThrowAxis, destination: number, travel: number) {
  const end = direction === 1 ? destination : 1 - destination;
  const unfolded = start + (2 - start - end) * travel;
  const reflected = 1 - Math.abs(1 - unfolded);
  return direction === 1 ? reflected : 1 - reflected;
}
