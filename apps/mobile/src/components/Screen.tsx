import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, MAX_WIDTH } from '@/lib/theme';
import { Text, tap, type IconName } from './ui';

/** Standard scrolling tab screen with a large serif title. */
export function Screen({
  eyebrow,
  title,
  action,
  children,
  refreshing,
  onRefresh,
}: {
  eyebrow: string;
  title: string;
  action?: { icon: IconName; label: string; onPress: () => void };
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 120 }]}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.ink} /> : undefined}
    >
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text variant="label">{eyebrow}</Text>
          <Text variant="display" style={{ marginTop: 4 }}>{title}</Text>
        </View>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={() => {
              tap();
              action.onPress();
            }}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name={action.icon} size={20} color={color.ink} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </ScrollView>
  );
}

export function SectionHeader({ title, onAdd }: { title: string; onAdd?: () => void }) {
  return (
    <View style={styles.section}>
      <Text variant="heading" style={{ fontSize: 17 }}>{title}</Text>
      {onAdd ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add to ${title}`}
          onPress={() => {
            tap();
            onAdd();
          }}
          style={({ pressed }) => [styles.add, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="add" size={16} color={color.ink} />
          <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold' }}>Add</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 20 },
  action: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 10 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: color.sageSoft },
});
