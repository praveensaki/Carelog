import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { Message } from '@/lib/api';
import { color, font, radius } from '@/lib/theme';
import { Text, tap } from './ui';

export function Bubble({ message, savedToProfile }: { message: Message; savedToProfile?: boolean }) {
  const mine = message.role === 'user';
  const [fade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [fade]);

  if (message.escalation === 'emergency') return <EmergencyCard text={message.content} />;

  return (
    <Animated.View
      style={[
        styles.row,
        mine ? { justifyContent: 'flex-end' } : null,
        { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
      ]}
    >
      {!mine ? (
        <View style={styles.avatar}>
          <Ionicons name="leaf" size={14} color={color.ink} />
        </View>
      ) : null}
      <View style={{ maxWidth: '82%', gap: 6, alignItems: mine ? 'flex-end' : 'flex-start' }}>
        <View
          style={[
            styles.bubble,
            mine ? styles.mine : styles.theirs,
            message.escalation === 'urgent' ? styles.urgent : null,
          ]}
        >
          {message.escalation === 'urgent' ? (
            <View style={styles.urgentHead}>
              <Ionicons name="alert-circle" size={15} color="#9A6510" />
              <Text style={styles.urgentLabel}>Please get advice today</Text>
            </View>
          ) : null}
          <Text style={mine ? styles.mineText : styles.theirsText}>{message.content}</Text>
        </View>
        {savedToProfile ? (
          <View style={styles.saved}>
            <Ionicons name="checkmark-circle" size={13} color="#3D7A55" />
            <Text style={styles.savedText}>Saved to your health profile</Text>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

function EmergencyCard({ text }: { text: string }) {
  return (
    <View style={styles.emergency} accessibilityRole="alert">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={styles.sos}>
          <Ionicons name="medkit" size={16} color={color.white} />
        </View>
        <Text style={{ fontFamily: font.bold, color: color.danger, fontSize: 15 }}>This may be an emergency</Text>
      </View>
      <Text style={{ color: '#5B1D17', marginTop: 8 }}>{text}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <CallButton label="Call 112" number="112" primary />
        <CallButton label="Call 1177" number="1177" />
      </View>
    </View>
  );
}

function CallButton({ label, number, primary }: { label: string; number: string; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        void Linking.openURL(`tel:${number}`);
      }}
      style={({ pressed }) => [styles.call, primary ? { backgroundColor: color.danger } : { backgroundColor: color.white }, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Ionicons name="call" size={15} color={primary ? color.white : color.danger} />
      <Text style={{ fontFamily: font.semibold, color: primary ? color.white : color.danger }}>{label}</Text>
    </Pressable>
  );
}

export function TypingDots() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));
  useEffect(() => {
    const loops = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(d, { toValue: 1, duration: 320, useNativeDriver: Platform.OS !== 'web' }),
          Animated.timing(d, { toValue: 0.3, duration: 320, useNativeDriver: Platform.OS !== 'web' }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);
  return (
    <View style={styles.row} accessibilityLabel="Carelog is typing">
      <View style={styles.avatar}>
        <Ionicons name="leaf" size={14} color={color.ink} />
      </View>
      <View style={[styles.bubble, styles.theirs, { flexDirection: 'row', gap: 5, paddingVertical: 16 }]}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: d, transform: [{ scale: d }] }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 14 },
  avatar: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#FFE3D9', alignItems: 'center', justifyContent: 'center' },
  bubble: { paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20 },
  mine: { backgroundColor: color.ink, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: color.card, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: '#EFE7DC' },
  mineText: { color: color.white },
  theirsText: { color: color.ink },
  urgent: { backgroundColor: color.sunSoft, borderColor: '#F1D9A6' },
  urgentHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  urgentLabel: { fontFamily: font.semibold, color: '#9A6510', fontSize: 13 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: color.sageSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  savedText: { fontFamily: font.medium, fontSize: 12, color: '#3D7A55' },
  emergency: { backgroundColor: color.dangerSoft, borderRadius: radius.lg, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#F4C3BD' },
  sos: { width: 28, height: 28, borderRadius: 9, backgroundColor: color.danger, alignItems: 'center', justifyContent: 'center' },
  call: { flex: 1, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: radius.pill, borderWidth: 1, borderColor: '#F4C3BD' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: color.sage },
});
