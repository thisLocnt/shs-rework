import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useState, useRef, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeviceMotion } from 'expo-sensors';
import { groundAxes, subtract, toGroundFrame } from '@/algorithms/groundFrame';
import { StepDetector } from '@/algorithms/stepDetection';
import { useTrackingStore } from '@/store/trackingStore';
import { SENSORS_SUPPORTED, sensorService } from '@/services/sensorService';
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
  const subscriptionRef = useRef<ReturnType<typeof DeviceMotion.addListener> | null>(null);

  useEffect(() => stopListening, []);

  function stopListening() {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
  }

  async function startCalibration() {
    const dist = parseDistance(distance);
    if (isNaN(dist) || dist <= 0) {
      Alert.alert('Invalid distance', 'Enter a positive distance in meters.');
      return;
    }
    if (isTracking) {
      Alert.alert('Tracking is running', 'Stop tracking before you calibrate.');
      return;
    }
    if (!(await sensorService.requestPermissions())) {
      Alert.alert('Permission denied', 'Motion sensors are required.');
      return;
    }
    setPhase('walking');
    setStepCount(0);
    modelDistanceRef.current = 0;

    DeviceMotion.setUpdateInterval(20);
    const detector = new StepDetector();
    let steps = 0;

    stopListening();
    subscriptionRef.current = DeviceMotion.addListener((data) => {
      const { acceleration, accelerationIncludingGravity } = data;
      if (!acceleration || !accelerationIncludingGravity) return;

      const axes = groundAxes(subtract(accelerationIncludingGravity, acceleration));
      if (!axes) return;

      const step = detector.push(toGroundFrame(acceleration, axes).z, Date.now(), 1);
      if (step) {
        steps++;
        modelDistanceRef.current += step.stepLength;
        setStepCount(steps);
      }
    });
  }

  function finishCalibration() {
    stopListening();
    setPhase('done');

    const dist = parseDistance(distance);
    if (modelDistanceRef.current === 0) {
      Alert.alert('No steps detected', 'Walk again and try.');
      setPhase('idle');
      return;
    }

    const k = dist / modelDistanceRef.current;
    setCalibration({ k, isCalibrated: true, distanceMeters: dist, stepCount });
    sensorService.setCalibration(k);
    storageService.saveCalibration({ k, distanceMeters: dist, stepCount, savedAt: Date.now() });
  }

  function cancelCalibration() {
    stopListening();
    setPhase('idle');
    setStepCount(0);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-4 pt-6">
        <Text className="text-white text-2xl font-bold mb-6">Calibration</Text>

        {/* Current calibration */}
        <View className="bg-surface rounded-xl p-4 mb-6">
          <Text className="text-muted text-xs mb-1">Current k factor</Text>
          <Text className="text-white text-3xl font-mono font-bold">
            {calibration.k.toFixed(4)}
          </Text>
          {calibration.isCalibrated && (
            <Text className="text-secondary text-sm mt-1">
              Calibrated over {calibration.distanceMeters}m / {calibration.stepCount} steps
            </Text>
          )}
          {!calibration.isCalibrated && (
            <Text className="text-yellow-400 text-sm mt-1">Not calibrated (default)</Text>
          )}
        </View>

        {phase === 'idle' && (
          <View className="gap-4">
            <View>
              <Text className="text-muted text-sm mb-2">Known distance (meters)</Text>
              <TextInput
                className="bg-surface text-white rounded-xl px-4 py-3 font-mono text-lg"
                keyboardType="numeric"
                value={distance}
                onChangeText={setDistance}
                placeholderTextColor="#6b7280"
              />
            </View>
            <Text className="text-muted text-sm">
              1. Enter a distance you'll walk in a straight line.{'\n'}
              2. Point the top of the phone where you walk and keep it steady.{'\n'}
              3. Press Start, walk the distance, press Done.
            </Text>
            <TouchableOpacity
              onPress={startCalibration}
              disabled={!SENSORS_SUPPORTED}
              className={`bg-primary rounded-2xl py-4 items-center ${SENSORS_SUPPORTED ? '' : 'opacity-40'}`}
            >
              <Text className="text-white font-bold text-lg">Start Walking</Text>
            </TouchableOpacity>
          </View>
        )}

        {phase === 'walking' && (
          <View className="gap-4 items-center">
            <View className="bg-surface rounded-full w-40 h-40 items-center justify-center">
              <Text className="text-white text-5xl font-mono font-bold">{stepCount}</Text>
              <Text className="text-muted text-sm mt-1">steps detected</Text>
            </View>
            <Text className="text-white text-base">
              Walk {distance}m in a straight line, then tap Done.
            </Text>
            <TouchableOpacity
              onPress={finishCalibration}
              className="bg-green-600 rounded-2xl py-4 items-center w-full"
            >
              <Text className="text-white font-bold text-lg">Done Walking</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cancelCalibration}>
              <Text className="text-muted">Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {phase === 'done' && (
          <View className="gap-4">
            <View className="bg-green-900/40 border border-green-600 rounded-xl p-4">
              <Text className="text-green-400 font-bold text-lg">Calibration saved!</Text>
              <Text className="text-white text-sm mt-1">
                k = {calibration.k.toFixed(4)} ({calibration.stepCount} steps / {calibration.distanceMeters}m)
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setPhase('idle')}
              className="border border-white/20 rounded-2xl py-3 items-center"
            >
              <Text className="text-muted">Recalibrate</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
