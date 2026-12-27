import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PixelSprite } from '@/components/PixelSprite';
import colors from '@/theme/colors';
import { book, boot, lens, ruler, Sprite } from '@/theme/sprites';

const tab = (title: string, sprite: Sprite) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => <PixelSprite sprite={sprite} opacity={focused ? 1 : 0.45} />,
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 64 + bottom,
          paddingTop: 2,
          backgroundColor: colors.paper,
          borderTopColor: colors.ink,
          borderTopWidth: 4,
        },
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontFamily: 'VT323', fontSize: 18, lineHeight: 20 },
        tabBarActiveTintColor: colors.berry,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="index" options={tab('Track', boot)} />
      <Tabs.Screen name="sessions" options={tab('Sessions', book)} />
      <Tabs.Screen name="calibrate" options={tab('Calibrate', ruler)} />
      <Tabs.Screen name="debug" options={tab('Debug', lens)} />
    </Tabs>
  );
}
