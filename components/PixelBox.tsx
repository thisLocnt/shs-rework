import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import colors from '@/theme/colors';

const EDGE = 4;

interface Props {
  children?: ReactNode;
  fill?: string;
  border?: string;
  /** Darker strip inside the bottom edge, which gives the box some depth. */
  shade?: string;
  className?: string;
}

/** A box with stepped corners. `className` styles the content. */
export function PixelBox({ children, fill = colors.paper, border = colors.ink, shade = colors.shade, className }: Props) {
  return (
    <View style={{ padding: EDGE }}>
      <View style={[styles.layer, { left: EDGE, right: EDGE, backgroundColor: border }]} />
      <View style={[styles.layer, { top: EDGE, bottom: EDGE, backgroundColor: border }]} />
      <View style={{ backgroundColor: fill }}>
        <View style={[styles.shade, { backgroundColor: shade }]} />
        <View className={className}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: EDGE },
});
