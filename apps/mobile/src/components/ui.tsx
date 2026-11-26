import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text as RNText,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { color, font, gradient, radius, shadow, space } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const tap = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
};

type Variant = 'display' | 'title' | 'heading' | 'body' | 'small' | 'label' | 'caption';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 32, lineHeight: 38, color: color.ink, letterSpacing: -0.5 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30, color: color.ink, letterSpacing: -0.3 },
  heading: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: color.ink },
  body: { fontFamily: font.body, fontSize: 15.5, lineHeight: 23, color: color.ink },
  small: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: color.muted },
  label: { fontFamily: font.semibold, fontSize: 11.5, lineHeight: 14, color: color.muted, letterSpacing: 1.1, textTransform: 'uppercase' },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: color.muted },
};

export function Text({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <RNText {...rest} style={[variants[variant], style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, shadow, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  icon,
  kind = 'primary',
  loading,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || loading;
  const fg = kind === 'primary' ? color.white : kind === 'danger' ? color.danger : color.ink;
  const content = (
    <View style={styles.btnInner}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.btnLabel, { color: fg }]}>{label}</Text>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      disabled={off}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [{ opacity: off ? 0.5 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
    >
      {kind === 'primary' ? (
        <LinearGradient colors={gradient.coral} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.btn,
            kind === 'secondary' && { backgroundColor: color.card, borderWidth: 1, borderColor: color.line },
            kind === 'danger' && { backgroundColor: color.dangerSoft },
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

export function IconBadge({ name, tint, bg, size = 40 }: { name: IconName; tint: string; bg: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={size * 0.5} color={tint} />
    </View>
  );
}

export function Chip({
  label,
  icon,
  active,
  onPress,
  tone = 'ink',
}: {
  label: string;
  icon?: IconName;
  active?: boolean;
  onPress?: () => void;
  tone?: 'ink' | 'sage';
}) {
  const on = tone === 'sage' ? color.sageSoft : color.ink;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        styles.chip,
        active ? { backgroundColor: on, borderColor: on } : null,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={15} color={active && tone === 'ink' ? color.white : color.inkSoft} /> : null}
      <Text style={[styles.chipLabel, active && tone === 'ink' ? { color: color.white } : null]}>{label}</Text>
    </Pressable>
  );
}

export function SourceTag({ source }: { source: 'chat' | 'manual' }) {
  return (
    <View style={[styles.tag, { backgroundColor: source === 'chat' ? color.skySoft : color.sunSoft }]}>
      <Ionicons name={source === 'chat' ? 'chatbubble-ellipses' : 'create'} size={11} color={color.inkSoft} />
      <Text style={styles.tagText}>{source === 'chat' ? 'From chat' : 'Added by you'}</Text>
    </View>
  );
}

export function Empty({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <IconBadge name={icon} tint={color.inkSoft} bg={color.paper} size={44} />
      <View style={{ flex: 1 }}>
        <Text variant="heading" style={{ fontSize: 14.5 }}>{title}</Text>
        <Text variant="small">{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.lg, padding: space(4), borderWidth: 1, borderColor: '#EFE7DC' },
  btn: { borderRadius: radius.pill, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnLabel: { fontFamily: font.semibold, fontSize: 15.5 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    maxWidth: '100%',
  },
  chipLabel: { fontFamily: font.medium, fontSize: 13.5, color: color.inkSoft, flexShrink: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  tagText: { fontFamily: font.medium, fontSize: 11, color: color.inkSoft },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: color.line },
});
