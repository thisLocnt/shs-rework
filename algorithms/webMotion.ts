import { groundAxes, dot, negate, subtract } from '@/algorithms/groundFrame';
import type { MotionReading } from '@/types/motion';
import type { Vec3 } from '@/types/sensors';

/** Angles of a browser deviceorientation event, in degrees. */
export interface BrowserAngles {
  alpha: number;
  beta: number;
  gamma: number;
}

export interface BrowserOrientation {
  relative: BrowserAngles; // any zero point for alpha
  absolute: BrowserAngles | null; // alpha counted from north, if the browser has it
  compassHeading: number | null; // webkitCompassHeading on iOS, degrees clockwise
}

/**
 * Turns browser events into a MotionReading.
 *
 * Android browsers follow the W3C spec, but iOS Safari sends both acceleration
 * values with the opposite sign. The angles agree everywhere, so they tell
 * which of the two this phone uses.
 */
export function fromBrowser(
  acceleration: Vec3,
  accelerationIncludingGravity: Vec3,
  orientation: BrowserOrientation,
): MotionReading | null {
  const [, , up] = earthAxes(orientation.relative);
  const gravity = subtract(accelerationIncludingGravity, acceleration);
  const inverted = dot(gravity, up) < 0;

  const down = inverted ? gravity : negate(gravity);
  const axes = groundAxes(down);
  if (!axes) return null;

  let compass: number | null = null;
  if (orientation.compassHeading !== null) {
    compass = (orientation.compassHeading * Math.PI) / 180;
  } else if (orientation.absolute) {
    compass = headingOf(axes.forward, orientation.absolute);
  }

  return {
    acceleration: inverted ? negate(acceleration) : acceleration,
    down,
    yaw: -headingOf(axes.forward, orientation.relative),
    compass,
  };
}

/** Clockwise heading in radians of a direction given in the device frame. */
function headingOf(direction: Vec3, angles: BrowserAngles): number {
  const [east, north] = earthAxes(angles);
  return Math.atan2(dot(direction, east), dot(direction, north));
}

/** East, north and up in the device frame: the rows of Rz(alpha)·Rx(beta)·Ry(gamma). */
function earthAxes({ alpha, beta, gamma }: BrowserAngles): [Vec3, Vec3, Vec3] {
  const [a, b, g] = [alpha, beta, gamma].map((d) => (d * Math.PI) / 180);
  const [ca, sa, cb, sb, cg, sg] = [
    Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g),
  ];
  return [
    { x: ca * cg - sa * sb * sg, y: -cb * sa, z: ca * sg + cg * sa * sb },
    { x: cg * sa + ca * sb * sg, y: ca * cb, z: sa * sg - ca * cg * sb },
    { x: -cb * sg, y: sb, z: cb * cg },
  ];
}
