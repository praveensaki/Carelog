import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font, MAX_WIDTH, radius } from '@/lib/theme';
import { Text, tap, type IconName } from './ui';

const ICONS: Record<string, [IconName, IconName]> = {
  index: ['chatbubbles-outline', 'chatbubbles'],
  profile: ['heart-outline', 'heart'],
  visit: ['clipboard-outline', 'clipboard'],
};

/** Floating pill tab bar. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const { options } = descriptors[route.key];
          const label = (options.title ?? route.name) as string;
          const [off, on] = ICONS[route.name] ?? ['ellipse-outline', 'ellipse'];
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                tap();
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}
              style={[styles.item, focused && styles.itemOn]}
            >
              <Ionicons name={focused ? on : off} size={20} color={focused ? color.white : color.inkSoft} />
              {focused ? <Text style={styles.label}>{label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    gap: 4,
    padding: 6,
    width: '100%',
    maxWidth: MAX_WIDTH - 80,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 253, 249, 0.97)',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.line,
    shadowColor: color.ink,
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  item: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 46, borderRadius: radius.pill },
  itemOn: { backgroundColor: color.ink, flex: 1.6 },
  label: { color: color.white, fontFamily: font.semibold, fontSize: 13.5 },
});
