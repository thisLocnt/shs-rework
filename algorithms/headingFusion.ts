/**
 * Complementary filter: follows the change in device yaw (fast, drifts) and
 * leans slowly towards the compass (noisy, but knows where north is).
 *
 *   heading = heading + yawChange + (1 - ALPHA) * (compass - heading)
 *
 * Headings are compass style: radians, 0 = north, clockwise, in [0, 2π).
 */

const ALPHA = 0.96;
const TWO_PI = 2 * Math.PI;

export class HeadingFusion {
  private heading = 0;
  private lastYaw: number | null = null;
  private hasCompass = false;

  reset() {
    this.heading = 0;
    this.lastYaw = null;
    this.hasCompass = false;
  }

  /**
   * @param yawRad device yaw from DeviceMotion, in radians, counterclockwise
   * @param compassRad compass heading in radians, or null if there is none
   */
  update(yawRad: number, compassRad: number | null): number {
    // Yaw grows counterclockwise, headings grow clockwise.
    this.heading -= this.lastYaw === null ? yawRad : wrapAngle(yawRad - this.lastYaw);
    this.lastYaw = yawRad;

    if (compassRad !== null) {
      const error = wrapAngle(compassRad - this.heading);
      // Take the first compass reading as is, since yaw may have any zero point.
      this.heading += this.hasCompass ? (1 - ALPHA) * error : error;
      this.hasCompass = true;
    }

    this.heading = ((this.heading % TWO_PI) + TWO_PI) % TWO_PI;
    return this.heading;
  }
}

/** Wraps an angle to [-π, π]. */
export function wrapAngle(rad: number): number {
  return Math.atan2(Math.sin(rad), Math.cos(rad));
}
