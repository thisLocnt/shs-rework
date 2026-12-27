import { Pressable, Text } from 'react-native';
import colors from '@/theme/colors';
import { PixelBox } from './PixelBox';

const LOOKS = {
  primary: { fill: colors.berry, shade: colors.berryDark, text: '#ffffff' },
  go: { fill: colors.leaf, shade: colors.leafDark, text: '#ffffff' },
  plain: { fill: colors.paper, shade: colors.shade, text: colors.ink },
  disabled: { fill: '#d9cfc0', shade: '#bfb3a3', text: colors.muted },
};

interface Props {
  title: string;
  onPress: () => void;
  look?: 'primary' | 'go' | 'plain';
  disabled?: boolean;
}

export function PixelButton({ title, onPress, look = 'primary', disabled = false }: Props) {
  const { fill, shade, text } = LOOKS[disabled ? 'disabled' : look];
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button">
      {({ pressed }) => (
        <PixelBox fill={fill} shade={pressed ? fill : shade} className={`items-center px-2 ${pressed ? 'pt-5 pb-3' : 'py-4'}`}>
          <Text className="font-display text-sm text-center" style={{ color: text }}>
            {title}
          </Text>
        </PixelBox>
      )}
    </Pressable>
  );
}
