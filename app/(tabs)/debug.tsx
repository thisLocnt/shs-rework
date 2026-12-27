import { ReactNode } from 'react';
import { View, Text } from 'react-native';
import { utils, write } from 'xlsx';
import { PixelBox } from '@/components/PixelBox';
import { PixelButton } from '@/components/PixelButton';
import { Screen } from '@/components/Screen';
import { exportFile } from '@/services/exportFile';
import { useTrackingStore } from '@/store/trackingStore';

export default function DebugScreen() {
  const { steps, totalSteps, totalDistanceM, latestSample, chartBuffer } = useTrackingStore();

  async function exportXLSX() {
    if (steps.length === 0) return;

    const ws = utils.json_to_sheet(
      steps.map((s) => ({
        step: s.index,
        timestamp: s.timestamp,
        x: s.x.toFixed(4),
        y: s.y.toFixed(4),
        heading_rad: s.heading.toFixed(4),
        step_length_m: s.stepLength.toFixed(4),
        variance: s.variance.toFixed(6),
      })),
    );

    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Steps');

    const b64: string = write(wb, { type: 'base64' });
    await exportFile(
      `shs_export_${Date.now()}.xlsx`,
      b64,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }

  const rawAccel = latestSample?.rawAccel;
  const groundAccel = latestSample?.groundAccel;

  return (
    <Screen
      scene="night"
      title="Debug"
      footer={
        <PixelButton
          title={`Export XLSX (${steps.length})`}
          onPress={exportXLSX}
          disabled={steps.length === 0}
        />
      }
    >
      <Section title="Raw acceleration (device frame)">
        <Row label="x" value={formatAccel(rawAccel?.x)} />
        <Row label="y" value={formatAccel(rawAccel?.y)} />
        <Row label="z" value={formatAccel(rawAccel?.z)} />
      </Section>

      <Section title="Acceleration (ground frame)">
        <Row label="x" value={formatAccel(groundAccel?.x)} />
        <Row label="y" value={formatAccel(groundAccel?.y)} />
        <Row label="z" value={formatAccel(groundAccel?.z)} />
      </Section>

      <Section title="Buffer">
        <Row label="Buffer samples" value={String(chartBuffer.length)} />
        <Row label="Total steps" value={String(totalSteps)} />
        <Row label="Total distance" value={totalSteps > 0 ? `${totalDistanceM.toFixed(2)} m` : '-'} />
        <Row
          label="Latest step length"
          value={steps.length > 0 ? `${steps[steps.length - 1].stepLength.toFixed(3)} m` : '-'}
        />
      </Section>

      {steps.length > 0 && (
        <Section title="Last 20 steps">
          {steps.slice(-20).reverse().map((s) => (
            <View key={s.index} className="flex-row justify-between">
              <Text className="font-body text-lg text-ink">#{s.index}</Text>
              <Text className="font-body text-lg text-sea">{s.stepLength.toFixed(3)}m</Text>
              <Text className="font-body text-lg text-muted">
                ({s.x.toFixed(2)}, {s.y.toFixed(2)})
              </Text>
              <Text className="font-body text-lg text-muted">{((s.heading * 180) / Math.PI).toFixed(0)}°</Text>
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}

function formatAccel(value?: number): string {
  return value === undefined ? '-' : value.toFixed(4);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PixelBox className="px-3 pt-2 pb-4">
      <Text className="font-body text-xl text-muted">{title}</Text>
      {children}
    </PixelBox>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="font-body text-xl text-ink">{label}</Text>
      <Text className="font-body text-xl text-ink">{value}</Text>
    </View>
  );
}
