import { DeviceMotion, DeviceMotionMeasurement, Magnetometer, MagnetometerMeasurement } from 'expo-sensors';
import { Platform } from 'react-native';
import { compassHeading, groundAxes, magnitude, subtract, toGroundFrame } from '@/algorithms/groundFrame';
import { movingAverage, localVariance } from '@/algorithms/movingAverage';
import { StepDetector } from '@/algorithms/stepDetection';
import { detectPhonePose } from '@/algorithms/phonePoseDetector';
import { classifyActivity, computeCadence } from '@/algorithms/activityClassifier';
import { HeadingFusion } from '@/algorithms/headingFusion';
import { SensorSample, StepEvent, Vec3 } from '@/types/sensors';
import { ActivityType, PhonePose } from '@/types/session';

const SAMPLE_INTERVAL_MS = 20;
const BUFFER_MAX = 300;
const GRAVITY_BUFFER_MAX = 50;

export type SensorCallback = (sample: SensorSample) => void;
export type StepCallback = (step: StepEvent) => void;
export type ActivityCallback = (activity: ActivityType, pose: PhonePose, cadence: number) => void;

// expo-sensors 15 cannot subscribe to device motion in a browser
export const SENSORS_SUPPORTED = Platform.OS !== 'web';

export class SensorService {
  private motionSub: ReturnType<typeof DeviceMotion.addListener> | null = null;
  private magSub: ReturnType<typeof Magnetometer.addListener> | null = null;

  private accelBuffer: number[] = [];
  private gravityBuffer: Vec3[] = [];
  private stepTimestamps: number[] = [];
  private stepHeadings: number[] = [];

  private stepCount = 0;
  private posX = 0;
  private posY = 0;
  private lastStepTs = 0;
  private calibrationK = 1.0;
  private magField: Vec3 | null = null;
  private stepDetector = new StepDetector();
  private fusion = new HeadingFusion();

  private onSample: SensorCallback | null = null;
  private onStep: StepCallback | null = null;
  private onActivity: ActivityCallback | null = null;
  private activityCheckCounter = 0;

  setCalibration(k: number) {
    this.calibrationK = k;
  }

  async requestPermissions(): Promise<boolean> {
    const motion = await DeviceMotion.requestPermissionsAsync();
    return motion.granted;
  }

  async start(onSample: SensorCallback, onStep: StepCallback, onActivity: ActivityCallback) {
    this.onSample = onSample;
    this.onStep = onStep;
    this.onActivity = onActivity;
    this.reset();

    DeviceMotion.setUpdateInterval(SAMPLE_INTERVAL_MS);
    this.motionSub = DeviceMotion.addListener(this.handleMotion);

    if (await Magnetometer.isAvailableAsync()) {
      Magnetometer.setUpdateInterval(SAMPLE_INTERVAL_MS * 2);
      this.magSub = Magnetometer.addListener(this.handleMag);
    }
  }

  stop() {
    this.motionSub?.remove();
    this.magSub?.remove();
    this.motionSub = null;
    this.magSub = null;
  }

  reset() {
    this.accelBuffer = [];
    this.gravityBuffer = [];
    this.stepTimestamps = [];
    this.stepHeadings = [];
    this.stepCount = 0;
    this.posX = 0;
    this.posY = 0;
    this.lastStepTs = 0;
    this.magField = null;
    this.stepDetector.reset();
    this.fusion.reset();
    this.activityCheckCounter = 0;
  }

  private handleMag = (data: MagnetometerMeasurement) => {
    this.magField = { x: data.x, y: data.y, z: data.z };
  };

  private handleMotion = (data: DeviceMotionMeasurement) => {
    const { acceleration, accelerationIncludingGravity, rotation } = data;
    if (!acceleration || !accelerationIncludingGravity || !rotation) return;

    const axes = groundAxes(subtract(accelerationIncludingGravity, acceleration));
    if (!axes) return;

    // rotation is already in radians on iOS and Android
    const compass = this.magField ? compassHeading(this.magField, axes) : null;
    const heading = this.fusion.update(rotation.alpha ?? 0, compass);

    const groundAccel = toGroundFrame(acceleration, axes);
    const mag = magnitude(groundAccel);

    // Bounded circular buffer
    this.accelBuffer.push(mag);
    if (this.accelBuffer.length > BUFFER_MAX) this.accelBuffer.shift();

    this.gravityBuffer.push(accelerationIncludingGravity);
    if (this.gravityBuffer.length > GRAVITY_BUFFER_MAX) this.gravityBuffer.shift();

    const filtered = movingAverage(this.accelBuffer);
    const variance = localVariance(this.accelBuffer);

    const now = Date.now();
    const step = this.stepDetector.push(groundAccel.z, now, this.calibrationK);

    const sample: SensorSample = {
      timestamp: now,
      rawAccel: acceleration,
      groundAccel,
      filteredAccelMag: filtered,
      heading,
    };
    this.onSample?.(sample);

    if (step) {
      this.stepCount++;
      this.posX += step.stepLength * Math.sin(heading); // east
      this.posY += step.stepLength * Math.cos(heading); // north
      this.lastStepTs = step.timestamp;
      this.stepTimestamps.push(step.timestamp);
      this.stepHeadings.push(heading);
      if (this.stepTimestamps.length > 20) this.stepTimestamps.shift();
      if (this.stepHeadings.length > 20) this.stepHeadings.shift();

      this.onStep?.({
        index: this.stepCount,
        timestamp: step.timestamp,
        heading,
        stepLength: step.stepLength,
        variance: step.variance,
        x: this.posX,
        y: this.posY,
      });
    }

    // Activity + pose classification at ~5Hz (every 10 samples)
    this.activityCheckCounter++;
    if (this.activityCheckCounter >= 10) {
      this.activityCheckCounter = 0;
      const activity = classifyActivity({
        lastStepTs: this.lastStepTs,
        recentStepTimestamps: this.stepTimestamps,
        recentHeadings: this.stepHeadings,
        now,
      });
      const pose = detectPhonePose({
        gravitySamples: this.gravityBuffer,
        accelMagVariance: variance,
      });
      const cadence = computeCadence(this.stepTimestamps);
      this.onActivity?.(activity, pose, cadence);
    }
  };
}

export const sensorService = new SensorService();
