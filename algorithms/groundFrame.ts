import type { Vec3 } from '@/types/sensors';

/**
 * Everything here works from the gravity vector instead of Euler angles, so it
 * does not depend on how each platform orders or signs pitch and roll.
 *
 * `down` is `accelerationIncludingGravity - acceleration`. expo-sensors reports
 * it pointing at the ground on both iOS and Android (z ≈ -9.8 when face up).
 */

/** Horizontal axes of the phone, expressed in the device frame. */
export interface GroundAxes {
  right: Vec3;
  forward: Vec3;
  up: Vec3;
}

export function groundAxes(down: Vec3): GroundAxes | null {
  const g = magnitude(down);
  if (g < 1) return null; // free fall or no reading yet

  const up = scale(down, -1 / g);
  // Forward is the top edge of the phone. If the phone stands upright that edge
  // points at the sky, so use the direction the back camera faces instead.
  const reference: Vec3 = Math.abs(up.y) > 0.95 ? { x: 0, y: 0, z: -1 } : { x: 0, y: 1, z: 0 };
  const flat = subtract(reference, scale(up, dot(reference, up)));
  const forward = scale(flat, 1 / magnitude(flat));

  return { right: cross(forward, up), forward, up };
}

/** Acceleration as x = right, y = forward, z = up. */
export function toGroundFrame(accel: Vec3, axes: GroundAxes): Vec3 {
  return { x: dot(accel, axes.right), y: dot(accel, axes.forward), z: dot(accel, axes.up) };
}

/** Tilt-compensated compass heading in radians: 0 = north, clockwise. */
export function compassHeading(mag: Vec3, axes: GroundAxes): number {
  return Math.atan2(-dot(mag, axes.right), dot(mag, axes.forward));
}

export function magnitude(v: Vec3): number {
  return Math.sqrt(dot(v, v));
}

export function subtract(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scale(v: Vec3, k: number): Vec3 {
  return { x: v.x * k, y: v.y * k, z: v.z * k };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
