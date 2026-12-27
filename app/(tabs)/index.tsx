import { View, Text, Platform, TextInput, Modal } from 'react-native';
import { useEffect, useState } from 'react';
import { useTrackingStore } from '@/store/trackingStore';
import { useScreenAwake } from '@/hooks/useScreenAwake';
import { notify } from '@/services/dialog';
import { sensorService } from '@/services/sensorService';
import { sessionRecorder } from '@/services/sessionService';
import { storageService } from '@/services/storageService';
import { TrajectoryMap } from '@/components/TrajectoryMap';
import { CadenceMeter } from '@/components/CadenceMeter';
import { Notice } from '@/components/Notice';
import { PixelBox } from '@/components/PixelBox';
import { PixelButton } from '@/components/PixelButton';
import { Screen, useContentWidth } from '@/components/Screen';
import { StatCard } from '@/components/Stat';
import colors from '@/theme/colors';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export default function TrackScreen() {
  const mapSize = useContentWidth();
  const {
    isTracking,
    calibration,
    steps,
    totalSteps,
    totalDistanceM,
    trajectory,
    latestSample,
    activity,
    phonePose,
    cadenceSpm,
    setTracking,
    setActivity,
    setPhonePose,
    setCalibration,
    addSample,
    addStep,
    reset,
  } = useTrackingStore();

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [sessionName, setSessionName] = useState('');

  // Load saved calibration on mount
  useEffect(() => {
    const saved = storageService.loadCalibration();
    if (saved) {
      setCalibration({
        k: saved.k,
        isCalibrated: true,
        distanceMeters: saved.distanceMeters,
        stepCount: saved.stepCount,
      });
      sensorService.setCalibration(saved.k);
    }
  }, []);

  useEffect(() => {
    sensorService.setCalibration(calibration.k);
  }, [calibration.k]);

  useScreenAwake(isTracking);

  async function handleStart() {
    if (sensorService.isRunning) {
      notify('Calibration is running', 'Finish or cancel it before you start tracking.');
      return;
    }
    const granted = await sensorService.requestPermissions();
    if (!granted) {
      notify('Permission denied', 'Motion sensors are required.');
      return;
    }

    reset();
    const sessionId = sessionRecorder.start();

    sensorService.start(
      (sample) => addSample(sample),
      (step) => {
        addStep(step);
        sessionRecorder.addStep(step);
      },
      (act, pose, _cadence) => {
        setActivity(act);
        setPhonePose(pose);
        sessionRecorder.setActivity(act);
      },
      () => {
        setTracking(false);
        notify('No motion sensors', 'Open this on a phone. In a browser, the address must start with https.');
      },
    );
    setTracking(true, sessionId);
  }

  function handleStop() {
    sensorService.stop();
    sessionRecorder.stop();
    setTracking(false);
    if (steps.length > 0) {
      setSessionName(`Session ${new Date().toLocaleString()}`);
      setSaveModalOpen(true);
    }
  }

  function handleSave() {
    if (!sessionName.trim()) {
      notify('Name required', 'Please enter a session name.');
      return;
    }
    sessionRecorder.save(sessionName.trim(), calibration.k);
    setSaveModalOpen(false);
    setSessionName('');
    reset();
    notify('Saved', 'Session saved to library.');
  }

  function handleDiscard() {
    setSaveModalOpen(false);
    setSessionName('');
    reset();
  }

  const lastStep = steps[steps.length - 1];

  return (
    <Screen
      scene="meadow"
      title="Track"
      aside={
        phonePose !== 'unknown' && (
          <PixelBox className="px-2 pb-1">
            <Text className="font-body text-xl leading-6 text-ink">
              Phone: {phonePose}
            </Text>
          </PixelBox>
        )
      }
      footer={
        <PixelButton
          title={isTracking ? 'Stop & Save' : 'Start Tracking'}
          onPress={isTracking ? handleStop : handleStart}
          look={isTracking ? 'primary' : 'go'}
        />
      }
    >
      {Platform.OS === 'web' && isTracking && (
        <Notice>Keep this page open and the screen on, or the sensors stop.</Notice>
      )}
      {!calibration.isCalibrated && (
        <Notice>Not calibrated yet, so distances are rough. Open Calibrate to fix that.</Notice>
      )}

      <CadenceMeter cadenceSpm={cadenceSpm} activity={activity} steps={totalSteps} />

      <TrajectoryMap
        points={trajectory}
        width={mapSize}
        height={mapSize}
        moving={isTracking && activity !== 'standing'}
      />

      <View className="flex-row flex-wrap gap-3">
        <StatCard label="Steps" value={String(totalSteps)} />
        <StatCard label="Distance" value={`${totalDistanceM.toFixed(1)}m`} />
        <StatCard label="Heading" value={lastStep ? formatHeading(lastStep.heading) : '-'} />
        <StatCard label="Accel" value={latestSample ? latestSample.filteredAccelMag.toFixed(3) : '-'} />
      </View>

      <Modal visible={saveModalOpen} transparent animationType="fade">
        <View className="flex-1 bg-ink/70 items-center justify-center px-4">
          <View style={{ width: mapSize }}>
            <PixelBox className="p-4 pb-5">
              <Text className="font-display text-base text-ink mb-3">Save Session</Text>
              <Text className="font-body text-xl text-muted mb-3">
                {totalSteps} steps · {totalDistanceM.toFixed(1)}m
              </Text>
              <TextInput
                className="bg-white text-ink font-body text-xl border-4 border-ink outline-none focus:border-sea px-3 py-2 mb-4"
                value={sessionName}
                onChangeText={setSessionName}
                placeholder="Session name"
                placeholderTextColor={colors.muted}
              />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <PixelButton title="Discard" look="plain" onPress={handleDiscard} />
                </View>
                <View className="flex-1">
                  <PixelButton title="Save" look="go" onPress={handleSave} />
                </View>
              </View>
            </PixelBox>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function formatHeading(radians: number): string {
  const degrees = Math.round((radians * 180) / Math.PI) % 360;
  return `${degrees}°${COMPASS[Math.round(degrees / 45) % 8]}`;
}
