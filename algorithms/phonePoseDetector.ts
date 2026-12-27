import type { Vec3 } from '@/types/sensors';
import type { PhonePose } from '@/types/session';

/**
 * Detects phone position from gravity vector + accel magnitude variance.
 *
 * - HAND: screen facing up, tilted less than 50°
 * - POCKET: phone standing on an edge, tilted 50° or more
 * - SWINGING: high variance on horizontal axes (arm motion)
 * - UNKNOWN: insufficient data
 *
 * Uses last N gravity samples + accel magnitude variance.
 */

export interface PoseInput {
  gravitySamples: Vec3[]; // last N gravity readings
  accelMagVariance: number; // recent variance in |accel|
}

export function detectPhonePose({ gravitySamples, accelMagVariance }: PoseInput): PhonePose {
  if (gravitySamples.length < 10) return 'unknown';

  const recent = gravitySamples.slice(-20);
  const avg = recent.reduce(
    (acc, g) => ({ x: acc.x + g.x, y: acc.y + g.y, z: acc.z + g.z }),
    { x: 0, y: 0, z: 0 },
  );
  avg.x /= recent.length;
  avg.y /= recent.length;
  avg.z /= recent.length;

  const gMag = Math.sqrt(avg.x ** 2 + avg.y ** 2 + avg.z ** 2);
  if (gMag < 0.1) return 'unknown';

  // Angle between the screen and the horizontal plane, 0 = lying flat
  const tilt = Math.acos(Math.min(1, Math.abs(avg.z) / gMag));

  // Swinging: high variance in accel magnitude due to arm motion
  if (accelMagVariance > 5) return 'swinging';

  if (tilt > (50 * Math.PI) / 180) return 'pocket';

  return 'hand';
}
