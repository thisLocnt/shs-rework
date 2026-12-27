import { View, Text, Pressable, Modal } from 'react-native';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { confirmDestructive } from '@/services/dialog';
import { exportFile } from '@/services/exportFile';
import { storageService } from '@/services/storageService';
import { PixelBox } from '@/components/PixelBox';
import { PixelButton } from '@/components/PixelButton';
import { Raccoon } from '@/components/Raccoon';
import { Screen, useContentWidth } from '@/components/Screen';
import { Stat } from '@/components/Stat';
import { TrajectoryMap } from '@/components/TrajectoryMap';
import { Session, SessionSummary } from '@/types/session';

export default function SessionsScreen() {
  const mapSize = useContentWidth();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selected, setSelected] = useState<Session | null>(null);

  const refresh = useCallback(() => {
    const all = storageService.getSessionIndex();
    setSessions(all.sort((a, b) => b.startedAt - a.startedAt));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(refresh, [refresh]);

  function openSession(id: string) {
    const s = storageService.loadSession(id);
    if (s) setSelected(s);
  }

  function confirmDelete(id: string, name: string) {
    confirmDestructive('Delete session?', name, 'Delete', () => {
      storageService.deleteSession(id);
      refresh();
    });
  }

  async function exportCSV(session: Session) {
    const header = 'step,timestamp,x,y,heading_rad,heading_deg,step_length_m,variance\n';
    const rows = session.steps
      .map(
        (s) =>
          `${s.index},${s.timestamp},${s.x.toFixed(4)},${s.y.toFixed(4)},${s.heading.toFixed(4)},${((s.heading * 180) / Math.PI).toFixed(2)},${s.stepLength.toFixed(4)},${s.variance.toFixed(6)}`,
      )
      .join('\n');
    const csv = header + rows;

    // The rows hold ASCII only, so btoa is safe
    await exportFile(`${session.name.replace(/[^a-z0-9]/gi, '_')}.csv`, btoa(csv), 'text/csv');
  }

  const selectedPoints = useMemo(
    () => selected?.steps.map((s) => ({ step: s.index, x: s.x, y: s.y })) ?? [],
    [selected],
  );

  return (
    <Screen scene="sunset" title="Sessions">
      {sessions.length === 0 && (
        <PixelBox className="p-6 items-center gap-3">
          <Raccoon pixel={4} />
          <Text className="font-body text-2xl text-ink">No sessions yet</Text>
          <Text className="font-body text-xl text-muted text-center">Save a walk in Track and it shows up here.</Text>
        </PixelBox>
      )}

      {sessions.map((s) => (
        <Pressable key={s.id} onPress={() => openSession(s.id)} onLongPress={() => confirmDelete(s.id, s.name)}>
          <PixelBox className="px-3 pt-2 pb-4">
            <Text className="font-body text-2xl text-ink" numberOfLines={1}>
              {s.name}
            </Text>
            <Text className="font-body text-lg leading-5 text-muted mb-2">
              {new Date(s.startedAt).toLocaleString()}
            </Text>
            <View className="flex-row justify-between">
              <Stat label="Steps" value={String(s.totalSteps)} />
              <Stat label="Distance" value={`${s.totalDistanceM.toFixed(1)}m`} />
              <Stat label="Duration" value={formatDuration(s.durationMs)} />
              <Stat label="Cadence" value={`${s.avgCadenceSpm.toFixed(0)} spm`} />
            </View>
          </PixelBox>
        </Pressable>
      ))}
      {sessions.length > 0 && (
        <Text className="font-body text-xl text-ink text-center">Hold a session to delete it.</Text>
      )}

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        {selected && (
          <Screen
            scene="sunset"
            title="Session"
            aside={<PixelButton title="Close" look="plain" onPress={() => setSelected(null)} />}
            footer={<PixelButton title="Export CSV" onPress={() => exportCSV(selected)} />}
          >
            <Text className="font-body text-2xl text-ink">{selected.name}</Text>
            <TrajectoryMap points={selectedPoints} width={mapSize} height={mapSize} />

            <PixelBox className="flex-row flex-wrap gap-y-3 px-3 pt-2 pb-4">
              {[
                ['Steps', String(selected.totalSteps)],
                ['Distance', `${selected.totalDistanceM.toFixed(1)}m`],
                ['Duration', formatDuration(selected.durationMs)],
                ['Avg cadence', `${selected.avgCadenceSpm.toFixed(0)} spm`],
                ['Max cadence', `${selected.maxCadenceSpm.toFixed(0)} spm`],
                ['Calibration k', selected.calibrationK.toFixed(3)],
              ].map(([label, value]) => (
                <View key={label} className="w-1/3">
                  <Stat label={label} value={value} />
                </View>
              ))}
            </PixelBox>

            <PixelBox className="px-3 pt-2 pb-4">
              <Text className="font-body text-xl text-muted">Activity</Text>
              {selected.segments.map((seg, i) => (
                <View key={i} className="flex-row justify-between">
                  <Text className="font-body text-xl text-ink capitalize">{seg.type}</Text>
                  <Text className="font-body text-xl text-ink">
                    {formatDuration(seg.endTs - seg.startTs)} · {formatSteps(seg.stepEnd - seg.stepStart)}
                  </Text>
                </View>
              ))}
            </PixelBox>
          </Screen>
        )}
      </Modal>
    </Screen>
  );
}

function formatSteps(count: number): string {
  return `${count} ${count === 1 ? 'step' : 'steps'}`;
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
