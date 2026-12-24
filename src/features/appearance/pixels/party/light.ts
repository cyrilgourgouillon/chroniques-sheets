import { isWoven } from '@/shared/utils/weave';
import { mix, rgb } from '../color';
import type { PixelGrid } from '../PixelGrid';

/** Light in rings that melt into each other. The further, the less of it. */
export function shine(picture: PixelGrid, { x: centerX, y: centerY }: { x: number; y: number }, reach: number, color: string, strength = 0.3) {
  const light = rgb(color);
  const [left, top] = [Math.max(0, centerX - reach), Math.max(0, centerY - reach)];
  picture.fill(left, top, Math.min(picture.width, centerX + reach + 1) - left, Math.min(picture.height, centerY + reach + 1) - top, (x, y) => {
    const below = picture.at(x, y);
    const share = Math.max(0, 1 - Math.hypot(x - centerX, y - centerY) / reach) * 5;
    const ring = Math.floor(share) + (isWoven(x, y, share % 1) ? 1 : 0);
    return below && ring ? mix(below, light, (ring / 5) * strength) : null;
  });
}
