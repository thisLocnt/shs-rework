import { Text, View } from 'react-native';
import { PixelBox } from './PixelBox';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="font-body text-lg leading-5 text-muted">{label}</Text>
      <Text className="font-body text-2xl leading-6 text-ink">{value}</Text>
    </View>
  );
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 min-w-[140px]">
      <PixelBox className="px-3 pt-2 pb-3">
        <Text className="font-body text-xl leading-6 text-muted">{label}</Text>
        <Text className="font-display text-lg text-ink" numberOfLines={1}>
          {value}
        </Text>
      </PixelBox>
    </View>
  );
}
