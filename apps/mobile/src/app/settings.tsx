import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, IconBadge, Text } from '@/components/ui';
import { api, API_URL } from '@/lib/api';
import { useSession, useUserId } from '@/lib/session';
import { color, MAX_WIDTH } from '@/lib/theme';

export default function Settings() {
  const userId = useUserId();
  const { signOutAndDelete } = useSession();
  const insets = useSafeAreaInsets();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function exportData() {
    const data = await api.exportData(userId);
    const json = JSON.stringify(data, null, 2);
    try {
      await Share.share({ message: json, title: 'Carelog data export' });
    } catch {
      setMsg(`Export ready (${Math.round(json.length / 1024)} kB), but sharing isn't available here.`);
    }
  }

  async function remove() {
    setBusy(true);
    await signOutAndDelete();
  }

  return (
    <ScrollView style={{ backgroundColor: color.paper }} contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.head}>
        <Text variant="title" style={{ flex: 1 }}>Your data</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.close}>
          <Ionicons name="close" size={20} color={color.ink} />
        </Pressable>
      </View>

      <Card style={{ gap: 14 }}>
        <Item icon="shield-checkmark" tint="#3D7A55" bg={color.sageSoft} title="Synthetic data only" body="This prototype is for made-up data. Please don't enter real health information." />
        <Item icon="location" tint="#4A72A8" bg={color.skySoft} title="EU-hosted" body={`Your data is stored by the Carelog API (${API_URL}).`} />
        <Item icon="eye" tint="#7A5CC2" bg={color.lilacSoft} title="Nothing shared without you" body="Visit summaries leave the app only when you press Share." />
      </Card>

      <Text variant="label" style={{ marginTop: 26, marginBottom: 10 }}>Your rights</Text>
      <Button label="Export all my data" icon="download-outline" kind="secondary" onPress={exportData} />
      {msg ? <Text variant="small" style={{ marginTop: 8 }}>{msg}</Text> : null}
      <View style={{ height: 10 }} />
      {confirm ? (
        <Card style={{ borderColor: '#F4C3BD', backgroundColor: color.dangerSoft }}>
          <Text variant="heading" style={{ color: color.danger }}>Delete everything?</Text>
          <Text variant="small" style={{ color: '#5B1D17', marginVertical: 8 }}>
            Your chat history, medications, symptoms, appointments and summaries will be permanently deleted. This can’t be undone.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Cancel" kind="secondary" onPress={() => setConfirm(false)} style={{ flex: 1 }} />
            <Button label="Delete" kind="danger" icon="trash" onPress={remove} loading={busy} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Button label="Delete my account and data" icon="trash-outline" kind="danger" onPress={() => setConfirm(true)} />
      )}

      <Text variant="caption" style={{ textAlign: 'center', marginTop: 28 }}>
        Carelog 0.1 · A prototype, not a medical device.{'\n'}In an emergency, call 112. For advice, call 1177.
      </Text>
    </ScrollView>
  );
}

function Item({ icon, tint, bg, title, body }: { icon: 'shield-checkmark' | 'location' | 'eye'; tint: string; bg: string; title: string; body: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <IconBadge name={icon} tint={tint} bg={bg} size={38} />
      <View style={{ flex: 1 }}>
        <Text variant="heading" style={{ fontSize: 15 }}>{title}</Text>
        <Text variant="small">{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
});
