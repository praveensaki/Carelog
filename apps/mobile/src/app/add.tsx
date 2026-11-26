import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconBadge, Text, tap } from '@/components/ui';
import { api } from '@/lib/api';
import { useUserId } from '@/lib/session';
import { color, font, MAX_WIDTH, radius } from '@/lib/theme';

type Kind = 'medications' | 'symptoms' | 'appointments';

const META = {
  medications: { title: 'Add medication', icon: 'medical', tint: color.ink, bg: color.sageSoft },
  symptoms: { title: 'Log a symptom', icon: 'pulse', tint: '#7A5CC2', bg: color.lilacSoft },
  appointments: { title: 'Add appointment', icon: 'calendar', tint: '#4A72A8', bg: color.skySoft },
} as const;

function defaultDate() {
  const d = new Date(Date.now() + 7 * 86_400_000);
  return `${d.toISOString().slice(0, 10)} 09:30`;
}

export default function Add() {
  const { kind = 'medications' } = useLocalSearchParams<{ kind: Kind }>();
  const userId = useUserId();
  const insets = useSafeAreaInsets();
  const meta = META[kind] ?? META.medications;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [c, setC] = useState(kind === 'appointments' ? defaultDate() : '');
  const [severity, setSeverity] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      if (kind === 'medications') await api.addMedication(userId, { name: a, dose: b || undefined, schedule: c || undefined });
      else if (kind === 'symptoms') await api.addSymptom(userId, { description: a, severity: severity ?? undefined });
      else {
        const when = new Date(c.replace(' ', 'T'));
        if (Number.isNaN(when.getTime())) throw new Error('Use the format YYYY-MM-DD HH:MM');
        await api.addAppointment(userId, { title: a, clinic: b || undefined, startsAt: when.toISOString() });
      }
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const fields: [string, string, (v: string) => void, string][] =
    kind === 'medications'
      ? [['Name', a, setA, 'e.g. Metformin'], ['Dose', b, setB, 'e.g. 500 mg'], ['When', c, setC, 'e.g. twice a day with food']]
      : kind === 'symptoms'
        ? [['What do you notice?', a, setA, 'e.g. dizzy when standing up']]
        : [['What is it?', a, setA, 'e.g. Annual diabetes check-up'], ['Where?', b, setB, 'e.g. Vårdcentralen Söder'], ['When?', c, setC, 'YYYY-MM-DD HH:MM']];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <IconBadge name={meta.icon} tint={meta.tint} bg={meta.bg} size={44} />
          <Text variant="title" style={{ flex: 1 }}>{meta.title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.close}>
            <Ionicons name="close" size={20} color={color.ink} />
          </Pressable>
        </View>

        {fields.map(([label, value, set, placeholder], i) => (
          <View key={label} style={{ marginBottom: 16 }}>
            <Text variant="label" style={{ marginBottom: 8 }}>{label}</Text>
            <TextInput
              autoFocus={i === 0}
              value={value}
              onChangeText={set}
              placeholder={placeholder}
              placeholderTextColor={color.muted}
              style={styles.input}
              maxLength={120}
            />
          </View>
        ))}

        {kind === 'symptoms' ? (
          <View style={{ marginBottom: 20 }}>
            <Text variant="label" style={{ marginBottom: 8 }}>How strong? (optional)</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: severity === n }}
                  onPress={() => {
                    tap();
                    setSeverity(severity === n ? null : n);
                  }}
                  style={[styles.sev, severity === n && { backgroundColor: n >= 4 ? color.coral : color.lilac, borderColor: 'transparent' }]}
                >
                  <Text style={{ fontFamily: font.semibold, color: severity === n ? color.white : color.inkSoft }}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text variant="caption">Mild</Text>
              <Text variant="caption">Severe</Text>
            </View>
          </View>
        ) : null}

        {error ? <Text variant="small" style={{ color: color.danger, marginBottom: 10 }}>{error}</Text> : null}
        <Button label="Save" icon="checkmark" onPress={save} loading={busy} disabled={!a.trim()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 26 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: color.card, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, paddingHorizontal: 16, paddingVertical: 14, fontFamily: font.body, fontSize: 15.5, color: color.ink },
  sev: { flex: 1, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
});
