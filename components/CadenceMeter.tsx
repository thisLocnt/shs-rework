import { View, Text } from 'react-native';
import { ActivityType } from '@/types/session';
import colors from '@/theme/colors';
import { PixelBox } from './PixelBox';
import { Raccoon } from './Raccoon';

interface Props {
  cadenceSpm: number;
  activity: ActivityType;
  steps: number;
}

const ACTIVITIES: Record<ActivityType, { label: string; color: string }> = {
  standing: { label: 'Standing', color: colors.muted },
  walking: { label: 'Walking', color: colors.leaf },
  running: { label: 'Running', color: colors.berry },
  turning: { label: 'Turning', color: colors.sea },
};

const BLOCKS = 16;
const FULL_SPM = 200;

export function CadenceMeter({ cadenceSpm, activity, steps }: Props) {
  const { label, color } = ACTIVITIES[activity];
  const filled = Math.min(BLOCKS, Math.round((cadenceSpm / FULL_SPM) * BLOCKS));

  return (
    <PixelBox className="flex-row items-center gap-4 px-3 pt-3 pb-4">
      <Raccoon steps={steps} moving={activity !== 'standing'} pixel={4} />
      <View className="flex-1">
        <Text className="font-body text-2xl leading-6" style={{ color }}>
          {label}
        </Text>
        <View className="flex-row items-end mt-1">
          <Text className="font-display text-3xl text-ink">{cadenceSpm.toFixed(0)}</Text>
          <Text className="font-body text-xl leading-6 text-muted ml-2">steps/min</Text>
        </View>
        <View className="flex-row bg-ink p-[3px] gap-[2px] mt-2">
          {Array.from({ length: BLOCKS }, (_, i) => (
            <View key={i} className="flex-1 h-2" style={{ backgroundColor: i < filled ? color : '#5a4d70' }} />
          ))}
        </View>
      </View>
    </PixelBox>
  );
}
