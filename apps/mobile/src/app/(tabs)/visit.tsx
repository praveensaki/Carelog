import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Button, Card, Chip, Empty, Text, tap } from '@/components/ui';
import { api, type Profile, type VisitSummary } from '@/lib/api';
import { dayMonth, relativeDay } from '@/lib/format';
import { useProfile } from '@/lib/useProfile';
import { color, font, radius } from '@/lib/theme';

const SUGGESTED_QUESTIONS = [
  'Do any of my medications need to change?',
  'Which test results should I follow up on?',
  'What should make me contact you before my next visit?',
];

const RECENT_DAYS = 14;

/** Default selection: all current medications and symptoms from the last two weeks. */
function defaultPicked(profile: Profile | null): Set<string> {
  if (!profile) return new Set();
  const cutoff = Date.now() - RECENT_DAYS * 86_400_000;
  return new Set([
    ...profile.medications.map((m) => m.id),
    ...profile.symptoms.filter((s) => new Date(s.notedOn).getTime() >= cutoff).map((s) => s.id),
  ]);
}

/**
 * "Beyond chat": a structured, tap-to-confirm card for preparing a visit (N-04).
 * The user decides item by item what goes into the summary, reviews it, and shares it themselves.
 */
export default function VisitPrep() {
  const { userId, profile, loading, reload } = useProfile();
  // `undefined` means "not chosen yet": fall back to the next appointment and the default selection.
  const [chosenAppointment, setAppointmentId] = useState<string | null | undefined>(undefined);
  const [chosenItems, setPicked] = useState<Set<string> | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [summary, setSummary] = useState<VisitSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appointmentId = chosenAppointment === undefined ? (profile?.appointments[0]?.id ?? null) : chosenAppointment;
  const picked = useMemo(() => chosenItems ?? defaultPicked(profile), [chosenItems, profile]);

  const total = (profile?.medications.length ?? 0) + (profile?.symptoms.length ?? 0);
  const progress = useMemo(() => (total ? picked.size / total : 0), [picked, total]);

  const toggle = (id: string) => {
    tap();
    setSummary(null);
    setPicked((s) => {
      const n = new Set(s ?? defaultPicked(profile));
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const addQuestion = (text: string) => {
    const t = text.trim();
    if (!t || questions.includes(t) || questions.length >= 10) return;
    setSummary(null);
    setQuestions((qs) => [...qs, t]);
    setQ('');
  };

  async function preview() {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      setSummary(
        await api.createSummary(userId, {
          appointmentId: appointmentId ?? undefined,
          medicationIds: profile.medications.filter((m) => picked.has(m.id)).map((m) => m.id),
          symptomIds: profile.symptoms.filter((s) => picked.has(s.id)).map((s) => s.id),
          questions,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!summary) return;
    try {
      const r = await Share.share({ message: summary.body, title: 'My visit preparation' });
      if (r.action !== Share.dismissedAction) setSummary(await api.markShared(userId, summary.id));
    } catch {
      setError('Sharing is not available on this device. You can copy the text above.');
    }
  }

  return (
    <Screen eyebrow="Before your appointment" title="Visit prep" refreshing={loading} onRefresh={reload}>
      <Card style={styles.progressCard}>
        <View style={{ flex: 1 }}>
          <Text variant="heading">You decide what to share</Text>
          <Text variant="small">Tap each item to include or leave it out. Nothing is sent until you press Share.</Text>
        </View>
        <View style={styles.ring}>
          <Text style={styles.ringN}>{picked.size}</Text>
          <Text variant="caption" style={{ fontSize: 10 }}>of {total}</Text>
        </View>
      </Card>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>

      <Step n={1} title="Which visit?" />
      <View style={styles.chips}>
        {profile?.appointments.map((a) => (
          <Chip
            key={a.id}
            icon="calendar"
            label={`${a.title} · ${dayMonth(a.startsAt).day} ${dayMonth(a.startsAt).month.toLowerCase()}`}
            active={appointmentId === a.id}
            onPress={() => {
              setSummary(null);
              setAppointmentId(a.id);
            }}
          />
        ))}
        <Chip label="No specific visit" active={appointmentId === null} onPress={() => { setSummary(null); setAppointmentId(null); }} />
      </View>

      <Step n={2} title="Confirm what to bring up" />
      <Card style={{ padding: 8 }}>
        {profile && total === 0 ? (
          <Empty icon="chatbubbles-outline" title="Nothing to include yet" body="Chat with Carelog first, or add items under My health." />
        ) : null}
        {profile?.medications.map((m) => (
          <ConfirmRow key={m.id} on={picked.has(m.id)} onPress={() => toggle(m.id)} icon="medical" tint={color.ink} bg={color.sageSoft} title={m.name} subtitle={[m.dose, m.schedule].filter(Boolean).join(' · ') || 'Medication'} />
        ))}
        {profile?.symptoms.map((s) => (
          <ConfirmRow key={s.id} on={picked.has(s.id)} onPress={() => toggle(s.id)} icon="pulse" tint="#7A5CC2" bg={color.lilacSoft} title={s.description} subtitle={`Symptom · ${relativeDay(s.notedOn)}${s.severity ? ` · ${s.severity}/5` : ''}`} />
        ))}
      </Card>

      <Step n={3} title="Questions for your clinician" />
      {questions.map((qq) => (
        <View key={qq} style={styles.question}>
          <Ionicons name="help-circle" size={18} color={color.coral} />
          <Text style={{ flex: 1 }}>{qq}</Text>
          <Pressable accessibilityLabel={`Remove question ${qq}`} onPress={() => { setSummary(null); setQuestions((qs) => qs.filter((x) => x !== qq)); }}>
            <Ionicons name="close" size={18} color={color.muted} />
          </Pressable>
        </View>
      ))}
      <View style={styles.qInput}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Write your own question…"
          placeholderTextColor={color.muted}
          style={styles.input}
          onSubmitEditing={() => addQuestion(q)}
          maxLength={200}
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Add question" onPress={() => addQuestion(q)} style={styles.qAdd}>
          <Ionicons name="add" size={20} color={color.white} />
        </Pressable>
      </View>
      <View style={[styles.chips, { marginTop: 10 }]}>
        {SUGGESTED_QUESTIONS.filter((s) => !questions.includes(s)).map((s) => (
          <Chip key={s} icon="add-circle-outline" label={s} tone="sage" onPress={() => addQuestion(s)} />
        ))}
      </View>

      <Step n={4} title="Review and share" />
      {summary ? (
        <View style={styles.paper}>
          <View style={styles.paperHead}>
            <Ionicons name="document-text" size={16} color={color.inkSoft} />
            <Text variant="label" style={{ flex: 1 }}>{summary.status === 'shared' ? 'Shared' : 'Draft, not shared yet'}</Text>
            {summary.status === 'shared' ? <Ionicons name="checkmark-circle" size={18} color="#3D7A55" /> : null}
          </View>
          <Text selectable style={styles.paperText}>{summary.body}</Text>
        </View>
      ) : null}
      {error ? <Text variant="small" style={{ color: color.danger, marginVertical: 8 }}>{error}</Text> : null}
      {summary ? (
        <Button label={summary.status === 'shared' ? 'Share again' : 'Share with my clinic'} icon="share-outline" onPress={share} style={{ marginTop: 12 }} />
      ) : (
        <Button label="Preview summary" icon="eye-outline" onPress={preview} loading={busy} disabled={!profile} />
      )}
    </Screen>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepN}>
        <Text style={{ color: color.white, fontFamily: font.bold, fontSize: 12 }}>{n}</Text>
      </View>
      <Text variant="heading" style={{ fontSize: 17 }}>{title}</Text>
    </View>
  );
}

function ConfirmRow({ on, onPress, icon, tint, bg, title, subtitle }: { on: boolean; onPress: () => void; icon: 'medical' | 'pulse'; tint: string; bg: string; title: string; subtitle: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => [styles.confirm, on && { backgroundColor: '#F3F8F4' }, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.dot, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={16} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="heading" style={{ fontSize: 15, opacity: on ? 1 : 0.55 }}>{title}</Text>
        <Text variant="small" style={{ opacity: on ? 1 : 0.6 }}>{subtitle}</Text>
      </View>
      <View style={[styles.tick, on && styles.tickOn]}>{on ? <Ionicons name="checkmark" size={15} color={color.white} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  progressCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ring: { width: 60, height: 60, borderRadius: 30, borderWidth: 4, borderColor: color.sageSoft, alignItems: 'center', justifyContent: 'center' },
  ringN: { fontFamily: font.display, fontSize: 20, lineHeight: 22, color: color.ink },
  track: { height: 6, borderRadius: 3, backgroundColor: color.line, marginTop: 12, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: color.sage },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28, marginBottom: 12 },
  stepN: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.md },
  dot: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: '#3D7A55', borderColor: '#3D7A55' },
  question: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.card, borderRadius: radius.md, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#EFE7DC' },
  qInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.card, borderRadius: radius.pill, borderWidth: 1, borderColor: color.line, paddingLeft: 16, padding: 5 },
  input: { flex: 1, fontFamily: font.body, fontSize: 15, color: color.ink, paddingVertical: 8, outlineStyle: 'none' } as object,
  qAdd: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  paper: { backgroundColor: '#FFFEFB', borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: color.line, borderLeftWidth: 4, borderLeftColor: color.coral },
  paperHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  paperText: { fontFamily: font.body, fontSize: 14, lineHeight: 21, color: color.inkSoft },
});
