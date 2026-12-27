import { DeviceMotion, Magnetometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { compassHeading, groundAxes, negate, subtract } from '@/algorithms/groundFrame';
import type { MotionSource } from '@/types/motion';
import type { Vec3 } from '@/types/sensors';

const SAMPLE_INTERVAL_MS = 20;

export const motionSource: MotionSource = {
  async requestPermission() {
    return (await DeviceMotion.requestPermissionsAsync()).granted;
  },

  start(onReading) {
    let magField: Vec3 | null = null;

    Magnetometer.setUpdateInterval(SAMPLE_INTERVAL_MS * 2);
    const magSub = Magnetometer.addListener(({ x, y, z }) => {
      magField = { x, y, z };
    });

    DeviceMotion.setUpdateInterval(SAMPLE_INTERVAL_MS);
    const motionSub = DeviceMotion.addListener((data) => {
      const { acceleration, accelerationIncludingGravity, rotation } = data;
      if (!acceleration || !accelerationIncludingGravity || !rotation) return;

      const down = subtract(accelerationIncludingGravity, acceleration);
      const axes = groundAxes(down);
      onReading({
        // Core Motion reports acceleration with the opposite sign
        acceleration: Platform.OS === 'ios' ? negate(acceleration) : acceleration,
        down,
        yaw: rotation.alpha, // already in radians
        compass: magField && axes ? compassHeading(magField, axes) : null,
      });
    });

    return () => {
      motionSub.remove();
      magSub.remove();
    };
  },
};
