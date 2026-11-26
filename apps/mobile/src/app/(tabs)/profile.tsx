import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen, SectionHeader } from '@/components/Screen';
import { Card, Empty, IconBadge, SourceTag, Text, tap } from '@/components/ui';
import { api } from '@/lib/api';
import { dayMonth, daysUntil, relativeDay } from '@/lib/format';
import { useProfile } from '@/lib/useProfile';
import { color, font, gradient, radius } from '@/lib/theme';

type Kind = 'medications' | 'symptoms' | 'appointments';

export default function MyHealth() {
  const { userId, profile, loading, error, reload, setProfile } = useProfile();

  async function remove(kind: Kind, id: string) {
    await api.remove(userId, kind, id);
    setProfile((p) => (p ? { ...p, [kind]: (p[kind] as { id: string }[]).filter((x) => x.id !== id) } : p));
  }

  const next = profile?.appointments[0];
  const add = (kind: Kind) => router.push({ pathname: '/add', params: { kind } });

  return (
    <Screen
      eyebrow="What Carelog knows"
      title="My health"
      action={{ icon: 'settings-outline', label: 'Settings', onPress: () => router.push('/settings') }}
      refreshing={loading}
      onRefresh={reload}
    >
      {error ? <Text variant="small" style={{ color: color.danger }}>{error}</Text> : null}

      <View style={styles.stats}>
        <Stat icon="medical" n={profile?.medications.length} label="Medications" tint={color.ink} bg={color.sageSoft} />
        <Stat icon="pulse" n={profile?.symptoms.length} label="Symptoms" tint="#7A5CC2" bg={color.lilacSoft} />
        <Stat icon="calendar" n={profile?.appointments.length} label="Upcoming" tint="#4A72A8" bg={color.skySoft} />
      </View>

      {next ? (
        <Pressable onPress={() => router.push('/visit')} accessibilityRole="button" accessibilityLabel="Prepare for next visit">
          <LinearGradient colors={gradient.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.next}>
            <View style={styles.nextBlob} />
            <View style={styles.dateTile}>
              <Text style={styles.dateMonth}>{dayMonth(next.startsAt).month}</Text>
              <Text style={styles.dateDay}>{dayMonth(next.startsAt).day}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextEyebrow}>{daysUntil(next.startsAt)} · {dayMonth(next.startsAt).time}</Text>
              <Text style={styles.nextTitle}>{next.title}</Text>
              {next.clinic ? <Text style={styles.nextClinic}>{next.clinic}</Text> : null}
            </View>
            <View style={styles.nextCta}>
              <Ionicons name="arrow-forward" size={18} color={color.ink} />
            </View>
          </LinearGradient>
        </Pressable>
      ) : null}

      <SectionHeader title="Medications" onAdd={() => add('medications')} />
      <Card style={styles.list}>
        {profile?.medications.length ? (
          profile.medications.map((m, i) => (
            <Row
              key={m.id}
              first={i === 0}
              icon={<IconBadge name="medical" tint={color.ink} bg={color.sageSoft} size={38} />}
              title={m.name}
              subtitle={[m.dose, m.schedule].filter(Boolean).join(' · ') || 'Dose not recorded'}
              source={m.source}
              onRemove={() => remove('medications', m.id)}
            />
          ))
        ) : (
          <Empty icon="medical-outline" title="No medications yet" body='Try telling the chat "I take levothyroxine 50 µg every morning".' />
        )}
      </Card>

      <SectionHeader title="Symptoms" onAdd={() => add('symptoms')} />
      <Card style={styles.list}>
        {profile?.symptoms.length ? (
          profile.symptoms.map((s, i) => (
            <Row
              key={s.id}
              first={i === 0}
              icon={<IconBadge name="pulse" tint="#7A5CC2" bg={color.lilacSoft} size={38} />}
              title={s.description}
              subtitle={relativeDay(s.notedOn)}
              extra={s.severity ? <Severity value={s.severity} /> : null}
              source={s.source}
              onRemove={() => remove('symptoms', s.id)}
            />
          ))
        ) : (
          <Empty icon="pulse-outline" title="No symptoms logged" body="Describe how you feel in the chat, and I'll keep a log." />
        )}
      </Card>

      <SectionHeader title="Appointments" onAdd={() => add('appointments')} />
      <Card style={styles.list}>
        {profile?.appointments.length ? (
          profile.appointments.map((a, i) => (
            <Row
              key={a.id}
              first={i === 0}
              icon={
                <View style={styles.miniDate}>
                  <Text style={styles.miniMonth}>{dayMonth(a.startsAt).month}</Text>
                  <Text style={styles.miniDay}>{dayMonth(a.startsAt).day}</Text>
                </View>
              }
              title={a.title}
              subtitle={[a.clinic, dayMonth(a.startsAt).time].filter(Boolean).join(' · ')}
              source={a.source}
              onRemove={() => remove('appointments', a.id)}
            />
          ))
        ) : (
          <Empty icon="calendar-outline" title="No upcoming visits" body="Add one, and I'll help you prepare for it." />
        )}
      </Card>
    </Screen>
  );
}

function Stat({ icon, n, label, tint, bg }: { icon: 'medical' | 'pulse' | 'calendar'; n?: number; label: string; tint: string; bg: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={tint} />
      <Text style={[styles.statN, { color: tint }]}>{n ?? '–'}</Text>
      <Text variant="caption" style={{ color: tint, opacity: 0.8 }}>{label}</Text>
    </View>
  );
}

function Severity({ value }: { value: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3, marginTop: 6 }} accessibilityLabel={`Severity ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={[styles.sev, { backgroundColor: i <= value ? (value >= 4 ? color.coral : color.lilac) : color.line }]} />
      ))}
    </View>
  );
}

function Row({
  icon,
  title,
  subtitle,
  extra,
  source,
  onRemove,
  first,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  extra?: ReactNode;
  source: 'chat' | 'manual';
  onRemove: () => Promise<void>;
  first?: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <View style={[styles.row, !first && styles.rowBorder]}>
      {icon}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading" style={{ fontSize: 15.5 }}>{title}</Text>
        <Text variant="small">{subtitle}</Text>
        {extra}
        <View style={{ marginTop: 6 }}>
          <SourceTag source={source} />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={confirm ? `Confirm removing ${title}` : `Remove ${title}`}
        onPress={() => {
          tap();
          if (confirm) void onRemove();
          else {
            setConfirm(true);
            setTimeout(() => setConfirm(false), 3000);
          }
        }}
        style={[styles.trash, confirm && { backgroundColor: color.dangerSoft, width: 'auto', paddingHorizontal: 12 }]}
      >
        {confirm ? (
          <Text style={{ color: color.danger, fontFamily: font.semibold, fontSize: 12.5 }}>Remove</Text>
        ) : (
          <Ionicons name="trash-outline" size={17} color={color.muted} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: radius.lg, padding: 14, gap: 2 },
  statN: { fontFamily: font.display, fontSize: 28, lineHeight: 34, marginTop: 6 },
  next: { marginTop: 16, borderRadius: radius.lg, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' },
  nextBlob: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,214,199,0.10)', right: -40, bottom: -60 },
  dateTile: { width: 56, height: 60, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  dateMonth: { color: '#FFC9B8', fontFamily: font.bold, fontSize: 11, letterSpacing: 1 },
  dateDay: { color: color.white, fontFamily: font.display, fontSize: 24, lineHeight: 28 },
  nextEyebrow: { color: 'rgba(255,255,255,0.7)', fontFamily: font.medium, fontSize: 12.5 },
  nextTitle: { color: color.white, fontFamily: font.semibold, fontSize: 16.5, marginTop: 2 },
  nextClinic: { color: 'rgba(255,255,255,0.8)', fontSize: 13.5 },
  nextCta: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFE3D9', alignItems: 'center', justifyContent: 'center' },
  list: { paddingVertical: 4, paddingHorizontal: 14 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 13 },
  rowBorder: { borderTopWidth: 1, borderTopColor: '#F0E9DF' },
  trash: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sev: { width: 16, height: 5, borderRadius: 3 },
  miniDate: { width: 38, height: 40, borderRadius: 12, backgroundColor: color.skySoft, alignItems: 'center', justifyContent: 'center' },
  miniMonth: { fontFamily: font.bold, fontSize: 9, color: '#4A72A8', letterSpacing: 0.8 },
  miniDay: { fontFamily: font.semibold, fontSize: 15, color: '#2F5584', lineHeight: 18 },
});
