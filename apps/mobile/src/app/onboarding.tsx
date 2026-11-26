import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconBadge, Text, tap, type IconName } from '@/components/ui';
import { useSession } from '@/lib/session';
import { color, font, gradient, MAX_WIDTH, radius } from '@/lib/theme';

const PROMISES: { icon: IconName; tint: string; bg: string; title: string; body: string }[] = [
  { icon: 'chatbubbles', tint: color.ink, bg: color.sageSoft, title: 'Just talk', body: 'Tell me about your medications, symptoms and visits in your own words.' },
  { icon: 'heart', tint: color.coral, bg: color.coralSoft, title: 'I remember', body: 'Everything I learn appears in your profile, where you can check or delete it.' },
  { icon: 'clipboard', tint: '#5B7FB0', bg: color.skySoft, title: 'Ready for your visit', body: 'Pick what to share with your clinic. Nothing leaves the app without you.' },
];

export default function Onboarding() {
  const { start } = useSession();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onStart() {
    setBusy(true);
    setError(null);
    try {
      await start(name);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={gradient.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 36 }]}>
          <View style={styles.blobA} />
          <View style={styles.blobB} />
          <View style={styles.inner}>
            <View style={styles.logo}>
              <Ionicons name="leaf" size={22} color={color.ink} />
            </View>
            <Text variant="display" style={styles.heroTitle}>
              Your health,{'\n'}
              <Text variant="display" style={[styles.heroTitle, { fontFamily: font.displayItalic, color: '#FFC9B8' }]}>remembered.</Text>
            </Text>
            <Text style={styles.heroBody}>
              Carelog is a companion that keeps track of your care, so you can walk into every appointment prepared.
            </Text>
          </View>
        </LinearGradient>

        <View style={[styles.inner, styles.sheet]}>
          {PROMISES.map((p) => (
            <View key={p.title} style={styles.promise}>
              <IconBadge name={p.icon} tint={p.tint} bg={p.bg} />
              <View style={{ flex: 1 }}>
                <Text variant="heading">{p.title}</Text>
                <Text variant="small">{p.body}</Text>
              </View>
            </View>
          ))}

          <Text variant="label" style={{ marginTop: 18, marginBottom: 8 }}>What should I call you?</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="First name or nickname (optional)"
            placeholderTextColor={color.muted}
            style={styles.input}
            maxLength={60}
            autoCapitalize="words"
          />

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            onPress={() => {
              tap();
              setAgreed((v) => !v);
            }}
            style={styles.consent}
          >
            <View style={[styles.check, agreed && styles.checkOn]}>
              {agreed ? <Ionicons name="checkmark" size={16} color={color.white} /> : null}
            </View>
            <Text variant="small" style={{ flex: 1, color: color.inkSoft }}>
              I understand Carelog is a prototype. I will only enter <Text variant="small" style={{ fontFamily: font.semibold, color: color.ink }}>made-up health data</Text>, and Carelog does not give medical advice.
            </Text>
          </Pressable>

          {error ? <Text variant="small" style={{ color: color.danger, marginBottom: 8 }}>{error}</Text> : null}
          <Button label="Get started" icon="arrow-forward" onPress={onStart} disabled={!agreed} loading={busy} />
          <Text variant="caption" style={{ textAlign: 'center', marginTop: 14, marginBottom: insets.bottom + 12 }}>
            EU-hosted · Export or delete your data at any time
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 56, overflow: 'hidden', alignItems: 'center' },
  inner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  blobA: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,214,199,0.10)', top: -60, right: -70 },
  blobB: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(143,185,160,0.18)', bottom: -80, left: -50 },
  logo: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFE3D9', alignItems: 'center', justifyContent: 'center', marginBottom: 26 },
  heroTitle: { color: color.white, fontSize: 38, lineHeight: 44 },
  heroBody: { color: 'rgba(255,255,255,0.82)', marginTop: 14, fontSize: 16, lineHeight: 24 },
  sheet: { marginTop: -28, backgroundColor: color.paper, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: 24, paddingTop: 28, flex: 1 },
  promise: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 16 },
  input: {
    backgroundColor: color.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: font.body,
    fontSize: 15.5,
    color: color.ink,
  },
  consent: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: 18, marginBottom: 18 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: color.sage, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkOn: { backgroundColor: color.ink, borderColor: color.ink },
});
