import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compassHeading, groundAxes, subtract, toGroundFrame } from '../algorithms/groundFrame';
import { HeadingFusion, wrapAngle } from '../algorithms/headingFusion';
import { detectPhonePose } from '../algorithms/phonePoseDetector';
import { estimateStepLength, StepDetector } from '../algorithms/stepDetection';
import { fromBrowser } from '../algorithms/webMotion';
import { browserReadings, phoneReadings, walkAccel } from './walk';

const deg = (rad: number) => (rad * 180) / Math.PI;

function countSteps(cadence: number, sampleMs: number, seconds: number) {
  const detector = new StepDetector();
  const steps = [];
  for (let t = 0; t < seconds * 1000; t += sampleMs) {
    const step = detector.push(walkAccel(t, cadence), 1_000_000 + t, 1);
    if (step) steps.push(step);
  }
  return steps;
}

for (const cadence of [80, 110, 165]) {
  for (const sampleMs of [20, 33]) {
    test(`counts each step once at ${cadence} steps/min, one sample per ${sampleMs} ms`, () => {
      const steps = countSteps(cadence, sampleMs, 60);
      assert.ok(Math.abs(steps.length - cadence) <= 2, `got ${steps.length}`);
    });
  }
}

test('a normal walk gives believable step lengths', () => {
  for (const step of countSteps(110, 20, 20).slice(1)) {
    assert.ok(step.stepLength > 0.4 && step.stepLength < 1.1, `got ${step.stepLength}`);
  }
});

test('a phone at rest counts no steps', () => {
  const detector = new StepDetector();
  for (let t = 0; t < 30000; t += 20) {
    assert.equal(detector.push(0.15 * Math.sin(t * 1.7), t, 1), null);
  }
});

test('step length grows with the variance', () => {
  assert.ok(estimateStepLength(0.04, 110) > estimateStepLength(0.02, 110));
});

test('heading and vertical acceleration survive tilt', () => {
  for (const tilt of [0, 30, 60, 90]) {
    for (const heading of [0, 90, 200, 315]) {
      const r = phoneReadings(heading, tilt, 1.5);
      // An upright phone uses its back as forward, which faces the same way here
      const axes = groundAxes(subtract(r.accelerationIncludingGravity, r.acceleration));
      assert.ok(axes);
      const error = wrapAngle(compassHeading(r.magneticField, axes) - (heading * Math.PI) / 180);
      assert.ok(Math.abs(deg(error)) < 0.01, `tilt ${tilt}, heading ${heading}`);
      assert.ok(Math.abs(toGroundFrame(r.acceleration, axes).z - 1.5) < 1e-9);
    }
  }
});

test('heading follows a full turn across the ±180° jump in yaw', () => {
  const fusion = new HeadingFusion();
  for (let d = 0; d <= 720; d += 2) {
    const rad = (d * Math.PI) / 180;
    const heading = fusion.update(wrapAngle(-rad), wrapAngle(rad));
    assert.ok(Math.abs(wrapAngle(heading - rad)) < 1e-6, `at ${d}°`);
  }
});

test('heading works without a compass and when yaw has another zero point', () => {
  const noCompass = new HeadingFusion();
  noCompass.update(0, null);
  assert.ok(Math.abs(deg(noCompass.update(-Math.PI / 2, null)) - 90) < 1e-6);

  const offset = new HeadingFusion();
  offset.update(-Math.PI / 2, null);
  assert.ok(Math.abs(deg(offset.update(-Math.PI / 2, 0.2)) - deg(0.2)) < 1e-6);
});

test('phone pose: flat is hand, on its edge is pocket', () => {
  const pose = (tilt: number) =>
    detectPhonePose({
      gravitySamples: Array(20).fill(phoneReadings(0, tilt, 0).accelerationIncludingGravity),
      accelMagVariance: 0.5,
    });
  assert.equal(pose(0), 'hand');
  assert.equal(pose(35), 'hand');
  assert.equal(pose(85), 'pocket');
});

for (const ios of [false, true]) {
  test(`browser events from ${ios ? 'iOS' : 'Android'} give the same reading as the app`, () => {
    for (const tilt of [0, 30, 60, 85]) {
      for (const heading of [0, 90, 200, 315]) {
        const b = browserReadings(heading, tilt, 1.5, ios);
        const reading = fromBrowser(b.acceleration, b.accelerationIncludingGravity, {
          relative: { ...b.angles, alpha: (b.angles.alpha + 70) % 360 }, // started somewhere else
          absolute: ios ? null : b.angles,
          compassHeading: ios ? heading : null,
        });
        assert.ok(reading);
        const axes = groundAxes(reading.down);
        assert.ok(axes);
        const where = `tilt ${tilt}, heading ${heading}`;
        const rad = (heading * Math.PI) / 180;
        assert.ok(Math.abs(toGroundFrame(reading.acceleration, axes).z - 1.5) < 1e-9, where);
        assert.ok(Math.abs(wrapAngle(reading.compass! - rad)) < 1e-6, where);
        assert.ok(Math.abs(wrapAngle(reading.yaw + rad - (70 * Math.PI) / 180)) < 1e-6, where);
      }
    }
  });
}
