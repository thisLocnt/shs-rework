import { Text } from 'react-native';
import colors from '@/theme/colors';
import { PixelBox } from './PixelBox';

export function Notice({ children }: { children: string }) {
  return (
    <PixelBox fill={colors.sun} shade={colors.sunDark} className="px-3 pt-2 pb-3">
      <Text className="font-body text-xl leading-6 text-ink">{children}</Text>
    </PixelBox>
  );
}
