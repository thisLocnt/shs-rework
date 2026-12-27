/**
 * Step detection + step length estimation on vertical acceleration.
 * Same method and constants as detect.js in the original Step-and-Heading-System,
 * reworked to run one sample at a time.
 */

import { movingAverage } from '@/algorithms/movingAverage';

const G = 9.80665;
const PEAK_RADIUS_MS = 200; // a peak must be the highest point this far each way
const MIN_STEP_INTERVAL_MS = 250;
const VARIANCE_WINDOW_MS = 500;
const HISTORY_MS = 1000;
const MAGNITUDE_THRESHOLD = 0.075; // g
const DYNAMIC_THRESHOLD = 0.05; // g above the middle of the recent range
const DEFAULT_CADENCE_SPM = 100;

export interface DetectedStep {
  timestamp: number;
  stepLength: number; // meters
  variance: number; // g²
}

interface Point {
  t: number;
  v: number;
}

export class StepDetector {
  private raw: number[] = [];
  private history: Point[] = [];
  private candidate: Point | null = null;
  private lastStepTs: number | null = null;

  reset() {
    this.raw = [];
    this.history = [];
    this.candidate = null;
    this.lastStepTs = null;
  }

  /**
   * Feed one sample. Returns a step once its peak is confirmed, which happens
   * PEAK_RADIUS_MS after the peak itself.
   *
   * @param verticalAccel upward acceleration without gravity, in m/s²
   * @param timestamp milliseconds
   * @param k calibration factor
   */
  push(verticalAccel: number, timestamp: number, k: number): DetectedStep | null {
    this.raw.push(verticalAccel / G);
    if (this.raw.length > 5) this.raw.shift();

    const point = { t: timestamp, v: movingAverage(this.raw) };
    this.history.push(point);
    while (timestamp - this.history[0].t > HISTORY_MS) this.history.shift();

    const before = this.history.filter((p) => p !== point && timestamp - p.t <= PEAK_RADIUS_MS);
    if (before.length > 0 && before.every((p) => p.v < point.v)) {
      this.candidate = point; // also replaces a lower candidate still waiting
      return null;
    }

    const peak = this.candidate;
    if (!peak || timestamp - peak.t < PEAK_RADIUS_MS) return null;
    this.candidate = null;

    if (peak.v < MAGNITUDE_THRESHOLD) return null;
    if (this.lastStepTs !== null && peak.t - this.lastStepTs < MIN_STEP_INTERVAL_MS) return null;

    const recent = this.history.filter((p) => timestamp - p.t <= VARIANCE_WINDOW_MS).map((p) => p.v);
    const middle = (Math.min(...recent) + Math.max(...recent)) / 2;
    if (peak.v - middle < DYNAMIC_THRESHOLD) return null;

    const variance = varianceOf(recent);
    const cadence =
      this.lastStepTs === null ? DEFAULT_CADENCE_SPM : 60000 / (peak.t - this.lastStepTs);
    this.lastStepTs = peak.t;

    return { timestamp: peak.t, variance, stepLength: k * estimateStepLength(variance, cadence) };
  }
}

/**
 * Solves a(f)·sl² + b(f)·sl + c(f) = variance for the step length sl.
 * Coefficients were fitted in the original project with the variance in g² and
 * f in steps per minute, so other units give nonsense lengths.
 */
export function estimateStepLength(varianceG2: number, cadenceSpm: number): number {
  const f = Math.min(180, Math.max(60, cadenceSpm)); // range the model covers
  const a = 0.0000545 * f * f - 0.00501 * f + 0.15495;
  const b = -0.0000461 * f * f + 0.00404 * f - 0.13;
  const c = 0.0000102 * f * f - 0.000913 * f + 0.0336;

  // Below the curve's minimum there is no solution; use the minimum itself.
  const discriminant = Math.max(0, b * b - 4 * a * (c - varianceG2));
  return (-b + Math.sqrt(discriminant)) / (2 * a);
}

function varianceOf(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
}
