import type { Vec3 } from './sensors';

/** One motion sample, with the same signs and units on every platform. */
export interface MotionReading {
  acceleration: Vec3; // device frame, without gravity, m/s²; +z when a face-up phone is lifted
  down: Vec3; // device frame, points at the ground, length ≈ 9.8
  yaw: number; // radians, counterclockwise, any zero point
  compass: number | null; // radians, 0 = north, clockwise
}

export interface MotionSource {
  /** Call straight from a tap: iOS browsers only ask for permission then. */
  requestPermission(): Promise<boolean>;
  /** Returns a function that stops the updates. */
  start(onReading: (reading: MotionReading) => void): () => void;
}
