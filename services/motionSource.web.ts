import { fromBrowser, type BrowserAngles } from '@/algorithms/webMotion';
import type { MotionSource } from '@/types/motion';
import type { Vec3 } from '@/types/sensors';

// Only iOS has requestPermission and the webkit fields; TypeScript knows neither.
type PermissionApi = { requestPermission?: () => Promise<PermissionState> };
type OrientationEvent = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};

export const motionSource: MotionSource = {
  async requestPermission() {
    if (typeof DeviceMotionEvent === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      return false;
    }
    // Ask for both before the first await, while the tap still counts
    const answers = [DeviceMotionEvent, DeviceOrientationEvent].map(
      (api) => (api as PermissionApi).requestPermission?.() ?? 'granted',
    );
    try {
      return (await Promise.all(answers)).every((answer) => answer === 'granted');
    } catch {
      return false;
    }
  },

  start(onReading) {
    let relative: BrowserAngles | null = null;
    let absolute: BrowserAngles | null = null;
    let compassHeading: number | null = null;

    const onOrientation = (event: OrientationEvent) => {
      relative = readAngles(event);
      if (event.absolute) absolute = relative;
      const { webkitCompassHeading: heading, webkitCompassAccuracy: accuracy } = event;
      // A negative accuracy means the compass has no valid heading
      compassHeading = heading !== undefined && (accuracy ?? 0) >= 0 ? heading : null;
    };
    const onAbsolute = (event: DeviceOrientationEvent) => {
      absolute = readAngles(event);
    };
    const onMotion = (event: DeviceMotionEvent) => {
      const acceleration = readVector(event.acceleration);
      const withGravity = readVector(event.accelerationIncludingGravity);
      if (!acceleration || !withGravity || !relative) return;
      const reading = fromBrowser(acceleration, withGravity, { relative, absolute, compassHeading });
      if (reading) onReading(reading);
    };

    window.addEventListener('deviceorientation', onOrientation);
    window.addEventListener('deviceorientationabsolute', onAbsolute);
    window.addEventListener('devicemotion', onMotion);
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('deviceorientationabsolute', onAbsolute);
      window.removeEventListener('devicemotion', onMotion);
    };
  },
};

// Computers without the sensors still send one event, with every value null
function readAngles({ alpha, beta, gamma }: DeviceOrientationEvent): BrowserAngles | null {
  return alpha === null || beta === null || gamma === null ? null : { alpha, beta, gamma };
}

function readVector(v: DeviceMotionEventAcceleration | null): Vec3 | null {
  return !v || v.x === null || v.y === null || v.z === null ? null : { x: v.x, y: v.y, z: v.z };
}
