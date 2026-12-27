import { groundAxes, magnitude, toGroundFrame } from '@/algorithms/groundFrame';
import { movingAverage, localVariance } from '@/algorithms/movingAverage';
import { StepDetector } from '@/algorithms/stepDetection';
import { detectPhonePose } from '@/algorithms/phonePoseDetector';
import { classifyActivity, computeCadence } from '@/algorithms/activityClassifier';
import { HeadingFusion } from '@/algorithms/headingFusion';
import { motionSource } from '@/services/motionSource';
import type { MotionReading } from '@/types/motion';
import { SensorSample, StepEvent, Vec3 } from '@/types/sensors';
import { ActivityType, PhonePose } from '@/types/session';

const BUFFER_MAX = 300;
const GRAVITY_BUFFER_MAX = 50;

export type SensorCallback = (sample: SensorSample) => void;
export type StepCallback = (step: StepEvent) => void;
export type ActivityCallback = (activity: ActivityType, pose: PhonePose, cadence: number) => void;

// How long to wait for the first reading before saying there are no sensors
const NO_SENSOR_TIMEOUT_MS = 2000;

export class SensorService {
  private stopMotion: (() => void) | null = null;
  private noSensorTimer: ReturnType<typeof setTimeout> | undefined;

  private accelBuffer: number[] = [];
  private gravityBuffer: Vec3[] = [];
  private stepTimestamps: number[] = [];
  private stepHeadings: number[] = [];

  private stepCount = 0;
  private posX = 0;
  private posY = 0;
  private lastStepTs = 0;
  private calibrationK = 1.0;
  private stepDetector = new StepDetector();
  private fusion = new HeadingFusion();

  private onSample: SensorCallback | null = null;
  private onStep: StepCallback | null = null;
  private onActivity: ActivityCallback | null = null;
  private activityCheckCounter = 0;

  setCalibration(k: number) {
    this.calibrationK = k;
  }

  get isRunning(): boolean {
    return this.stopMotion !== null;
  }

  requestPermissions(): Promise<boolean> {
    return motionSource.requestPermission();
  }

  start(
    onSample: SensorCallback,
    onStep: StepCallback,
    onActivity: ActivityCallback,
    onNoSensor: () => void,
  ) {
    this.stop();
    this.onSample = onSample;
    this.onStep = onStep;
    this.onActivity = onActivity;
    this.reset();

    this.noSensorTimer = setTimeout(() => {
      this.stop();
      onNoSensor();
    }, NO_SENSOR_TIMEOUT_MS);
    this.stopMotion = motionSource.start(this.handleMotion);
  }

  stop() {
    clearTimeout(this.noSensorTimer);
    this.stopMotion?.();
    this.stopMotion = null;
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
    this.stepDetector.reset();
    this.fusion.reset();
    this.activityCheckCounter = 0;
  }

  private handleMotion = ({ acceleration, down, yaw, compass }: MotionReading) => {
    clearTimeout(this.noSensorTimer);
    const axes = groundAxes(down);
    if (!axes) return;

    const heading = this.fusion.update(yaw, compass);

    const groundAccel = toGroundFrame(acceleration, axes);
    const mag = magnitude(groundAccel);

    // Bounded circular buffer
    this.accelBuffer.push(mag);
    if (this.accelBuffer.length > BUFFER_MAX) this.accelBuffer.shift();

    this.gravityBuffer.push(down);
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
