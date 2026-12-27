import { raccoonStand, raccoonStepLeft, raccoonStepRight } from '@/theme/sprites';
import { PixelSprite } from './PixelSprite';

/** The mascot. It takes a step each time you do. */
export function Raccoon({ steps = 0, moving = false, pixel }: { steps?: number; moving?: boolean; pixel?: number }) {
  const sprite = !moving ? raccoonStand : steps % 2 ? raccoonStepLeft : raccoonStepRight;
  return <PixelSprite sprite={sprite} pixel={pixel} />;
}
