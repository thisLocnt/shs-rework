import { ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SceneName, scenes } from '@/theme/scenes';
import { Scenery } from './Scenery';

const HEADER = 96;
const MAX_CONTENT = 480;
const MARGIN = 16;

/** Width of the content column, which stays phone sized on a wide browser window. */
export function useContentWidth(): number {
  return Math.min(useWindowDimensions().width, MAX_CONTENT) - MARGIN * 2;
}

interface Props {
  scene: SceneName;
  title: string;
  /** Shown at the right end of the header. */
  aside?: ReactNode;
  /** Stays below the scrolling content. */
  footer?: ReactNode;
  children: ReactNode;
}

export function Screen({ scene, title, aside, footer, children }: Props) {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { ground, title: titleColor } = scenes[scene];
  const contentWidth = useContentWidth();

  return (
    <View className="flex-1 overflow-hidden" style={{ backgroundColor: ground }}>
      <View style={{ height: HEADER + top }}>
        <View className="absolute">
          <Scenery name={scene} width={width} height={HEADER + top} />
        </View>
        <View
          className="flex-row items-center justify-between self-center"
          style={{ width: contentWidth, marginTop: top + 20 }}
        >
          <Text className="font-display text-xl flex-1" style={{ color: titleColor }} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {aside}
        </View>
      </View>
      <ScrollView className="flex-1" contentContainerStyle={{ alignItems: 'center', paddingBottom: 16 }}>
        <View className="gap-3 pt-3" style={{ width: contentWidth }}>
          {children}
        </View>
      </ScrollView>
      {footer && (
        <View className="self-center pt-2 pb-4" style={{ width: contentWidth }}>
          {footer}
        </View>
      )}
    </View>
  );
}
