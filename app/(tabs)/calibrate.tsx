import { View, Text, TextInput } from 'react-native';
import { useState, useRef } from 'react';
import { PixelBox } from '@/components/PixelBox';
import { PixelButton } from '@/components/PixelButton';
import { Raccoon } from '@/components/Raccoon';
import { Screen } from '@/components/Screen';
import { useTrackingStore } from '@/store/trackingStore';
import { useScreenAwake } from '@/hooks/useScreenAwake';
import { notify } from '@/services/dialog';
import { sensorService } from '@/services/sensorService';
import { storageService } from '@/services/storageService';

type Phase = 'idle' | 'walking' | 'done';

// Some keyboards type a comma as the decimal mark
function parseDistance(text: string): number {
  return parseFloat(text.replace(',', '.'));
}

export default function CalibrateScreen() {
  const { calibration, setCalibration, isTracking } = useTrackingStore();
  const [distance, setDistance] = useState('10');
  const [phase, setPhase] = useState<Phase>('idle');
  const [stepCount, setStepCount] = useState(0);
  // Walked distance according to the step length model with k = 1
  const modelDistanceRef = useRef(0);

  useScreenAwake(phase === 'walking');

  async function startCalibration() {
    const dist = parseDistance(distance);
    if (isNaN(dist) || dist <= 0) {
      notify('Invalid distance', 'Enter a positive distance in meters.');
      return;
    }
    if (isTracking) {
      notify('Tracking is running', 'Stop tracking before you calibrate.');
      return;
    }
    if (!(await sensorService.requestPermissions())) {
      notify('Permission denied', 'Motion sensors are required.');
      return;
    }
    setPhase('walking');
    setStepCount(0);
    modelDistanceRef.current = 0;

    let steps = 0;
    sensorService.setCalibration(1);
    sensorService.start(
      () => {},
      (step) => {
        steps++;
        modelDistanceRef.current += step.stepLength;
        setStepCount(steps);
      },
      () => {},
      () => {
        cancelCalibration();
        notify('No motion sensors', 'Open this on a phone. In a browser, the address must start with https.');
      },
    );
  }

  function finishCalibration() {
    sensorService.stop();
    sensorService.setCalibration(calibration.k);
    setPhase('done');

    const dist = parseDistance(distance);
    if (modelDistanceRef.current === 0) {
      notify('No steps detected', 'Walk again and try.');
      setPhase('idle');
      return;
    }

    const k = dist / modelDistanceRef.current;
    setCalibration({ k, isCalibrated: true, distanceMeters: dist, stepCount });
    sensorService.setCalibration(k);
    storageService.saveCalibration({ k, distanceMeters: dist, stepCount, savedAt: Date.now() });
  }

  function cancelCalibration() {
    sensorService.stop();
    sensorService.setCalibration(calibration.k);
    setPhase('idle');
    setStepCount(0);
  }

  return (
    <Screen scene="beach" title="Calibrate">
      <PixelBox className="px-3 pt-3 pb-4">
        <Text className="font-body text-xl leading-6 text-muted">Current k factor</Text>
        <Text className="font-display text-2xl text-ink my-1">{calibration.k.toFixed(4)}</Text>
        <Text className={`font-body text-xl leading-6 ${calibration.isCalibrated ? 'text-leafDark' : 'text-berry'}`}>
          {calibration.isCalibrated
            ? `Calibrated over ${calibration.distanceMeters}m / ${calibration.stepCount} steps`
            : 'Not calibrated (default)'}
        </Text>
      </PixelBox>

      {phase === 'idle' && (
        <>
          <PixelBox className="px-3 pt-2 pb-4">
            <Text className="font-body text-xl text-ink mb-1">Known distance (meters)</Text>
            <TextInput
              className="bg-white text-ink font-body text-2xl border-4 border-ink outline-none focus:border-sea px-3 py-2 mb-3"
              keyboardType="numeric"
              value={distance}
              onChangeText={setDistance}
              accessibilityLabel="Known distance in meters"
            />
            <Text className="font-body text-xl leading-6 text-ink">
              1. Enter a distance you'll walk in a straight line.{'\n'}
              2. Point the top of the phone where you walk and keep it steady.{'\n'}
              3. Press Start, walk the distance, press Done.
            </Text>
          </PixelBox>
          <PixelButton title="Start Walking" look="go" onPress={startCalibration} />
        </>
      )}

      {phase === 'walking' && (
        <>
          <PixelBox className="items-center gap-3 px-3 pt-4 pb-5">
            <Raccoon steps={stepCount} moving pixel={5} />
            <Text className="font-display text-4xl text-ink">{stepCount}</Text>
            <Text className="font-body text-xl leading-6 text-muted">steps detected</Text>
            <Text className="font-body text-xl leading-6 text-ink text-center">
              Walk {distance}m in a straight line, then tap Done.
            </Text>
          </PixelBox>
          <PixelButton title="Done Walking" look="go" onPress={finishCalibration} />
          <PixelButton title="Cancel" look="plain" onPress={cancelCalibration} />
        </>
      )}

      {phase === 'done' && (
        <>
          <PixelBox className="flex-row items-center gap-4 px-3 pt-3 pb-4">
            <Raccoon pixel={3} />
            <View className="flex-1">
              <Text className="font-body text-2xl text-leafDark">Calibration saved!</Text>
              <Text className="font-body text-xl leading-6 text-ink">
                k = {calibration.k.toFixed(4)} ({calibration.stepCount} steps / {calibration.distanceMeters}m)
              </Text>
            </View>
          </PixelBox>
          <PixelButton title="Recalibrate" look="plain" onPress={() => setPhase('idle')} />
        </>
      )}
    </Screen>
  );
}
