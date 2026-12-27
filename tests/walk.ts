import type { Vec3 } from '../types/sensors';

const G = 9.80665;

/** Vertical acceleration (m/s², gravity removed) of a steady walk. */
export function walkAccel(tMs: number, cadenceSpm: number, amplitude = 2.2): number {
  const phase = (2 * Math.PI * cadenceSpm * tMs) / 60000;
  // Main bounce once per step plus the smaller heel-strike bump
  return amplitude * Math.sin(phase) + amplitude * 0.35 * Math.sin(2 * phase + 0.6);
}

/** Phone tilted back by `tiltDeg` (top edge up), its top pointing at `headingDeg`. */
export function phoneReadings(headingDeg: number, tiltDeg: number, verticalAccel: number) {
  const h = (headingDeg * Math.PI) / 180;
  const t = (tiltDeg * Math.PI) / 180;
  // World axes (east, north, up) of each device axis
  const x = [Math.cos(h), -Math.sin(h), 0];
  const y = [Math.sin(h) * Math.cos(t), Math.cos(h) * Math.cos(t), Math.sin(t)];
  const z = [-Math.sin(h) * Math.sin(t), -Math.cos(h) * Math.sin(t), Math.cos(t)];
  const toDevice = (w: number[]): Vec3 => {
    const dot = (a: number[]) => a[0] * w[0] + a[1] * w[1] + a[2] * w[2];
    return { x: dot(x), y: dot(y), z: dot(z) };
  };
  return {
    acceleration: toDevice([0, 0, verticalAccel]),
    accelerationIncludingGravity: toDevice([0, 0, verticalAccel - G]),
    magneticField: toDevice([0, 22, -40]), // north and into the ground
    yaw: -h,
  };
}

/** What a browser sends for the same phone. iOS Safari flips both accelerations. */
export function browserReadings(headingDeg: number, tiltDeg: number, verticalAccel: number, ios: boolean) {
  const { acceleration, accelerationIncludingGravity: down } = phoneReadings(headingDeg, tiltDeg, 0);
  const lift = phoneReadings(headingDeg, tiltDeg, verticalAccel).acceleration;
  const sign = ios ? -1 : 1;
  const mix = (g: number): Vec3 => ({
    x: sign * (acceleration.x + lift.x - g * down.x),
    y: sign * (acceleration.y + lift.y - g * down.y),
    z: sign * (acceleration.z + lift.z - g * down.z),
  });
  return {
    acceleration: mix(0),
    accelerationIncludingGravity: mix(1),
    angles: { alpha: (360 - headingDeg) % 360, beta: tiltDeg, gamma: 0 },
  };
}
