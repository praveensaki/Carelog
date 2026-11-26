import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bubble, TypingDots } from '@/components/chat';
import { Chip, Text, tap } from '@/components/ui';
import { api, type Message } from '@/lib/api';
import { greeting } from '@/lib/format';
import { useSession, useUserId } from '@/lib/session';
import { color, font, gradient, MAX_WIDTH, radius } from '@/lib/theme';

const SUGGESTIONS = [
  { icon: 'medical' as const, text: 'I take metformin 500 mg twice a day' },
  { icon: 'thermometer' as const, text: 'I have had a headache since this morning' },
  { icon: 'calendar' as const, text: 'Help me prepare for my check-up' },
];

export default function Chat() {
  const userId = useUserId();
  const { user } = useSession();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<Message>>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<'llm' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.history(userId).then(setMessages).catch((e) => setError(e.message));
  }, [userId]);

  const scrollToEnd = () => setTimeout(() => list.current?.scrollToEnd({ animated: true }), 60);

  const send = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t || sending) return;
      tap();
      setDraft('');
      setError(null);
      const optimistic: Message = { id: `tmp-${Date.now()}`, role: 'user', content: t, escalation: null, createdAt: new Date().toISOString() };
      setMessages((m) => [...m, optimistic]);
      setSending(true);
      scrollToEnd();
      try {
        const r = await api.send(userId, t);
        setMode(r.mode);
        setMessages((m) => [...m, r.reply]);
        if (r.profileUpdated) setSaved((s) => new Set(s).add(r.reply.id));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setSending(false);
        scrollToEnd();
      }
    },
    [sending, userId],
  );

  const name = user?.displayName;

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={gradient.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerBlob} />
        <View style={styles.headerInner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>{greeting()}{name ? `, ${name}` : ''}</Text>
            <Text variant="title" style={{ color: color.white }}>How are you feeling?</Text>
          </View>
          {mode === 'demo' ? (
            <View style={styles.mode}>
              <Text style={styles.modeText}>Demo mode</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => <Bubble message={item} savedToProfile={saved.has(item.id)} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="sparkles" size={26} color={color.coral} />
              </View>
              <Text variant="title" style={{ textAlign: 'center' }}>Tell me what’s going on</Text>
              <Text variant="small" style={{ textAlign: 'center', marginTop: 6, maxWidth: 300 }}>
                I’ll remember your medications, symptoms and appointments, and help you prepare for your next visit.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((s) => (
                  <Chip key={s.text} icon={s.icon} label={s.text} onPress={() => send(s.text)} />
                ))}
              </View>
            </View>
          }
          ListFooterComponent={
            <>
              {sending ? <TypingDots /> : null}
              {error ? <Text variant="small" style={styles.error}>{error}</Text> : null}
            </>
          }
        />

        <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, 12) + 74 }]}>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message Carelog…"
              placeholderTextColor={color.muted}
              style={styles.input}
              multiline
              numberOfLines={1}
              maxLength={2000}
              onSubmitEditing={() => send(draft)}
              blurOnSubmit={Platform.OS === 'web'}
              accessibilityLabel="Message"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              onPress={() => send(draft)}
              disabled={!draft.trim() || sending}
              style={({ pressed }) => [styles.send, (!draft.trim() || sending) && { backgroundColor: color.line }, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="arrow-up" size={20} color={color.white} />
            </Pressable>
          </View>
          <Text variant="caption" style={{ textAlign: 'center', marginTop: 8, fontSize: 11 }}>
            Carelog doesn’t give medical advice. In an emergency, call 112.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, overflow: 'hidden' },
  headerBlob: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,214,199,0.10)', top: -70, right: -40 },
  headerInner: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  hello: { color: 'rgba(255,255,255,0.75)', fontFamily: font.medium, fontSize: 14, marginBottom: 2 },
  mode: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  modeText: { color: color.white, fontFamily: font.semibold, fontSize: 11.5 },
  list: { padding: 18, paddingTop: 22, flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  empty: { alignItems: 'center', paddingTop: 28 },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, backgroundColor: color.coralSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  suggestions: { gap: 9, marginTop: 22, alignItems: 'center' },
  error: { color: color.danger, textAlign: 'center', marginVertical: 8 },
  composerWrap: { paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: color.card,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: color.line,
    paddingLeft: 18,
    padding: 6,
  },
  input: { flex: 1, fontFamily: font.body, fontSize: 15.5, color: color.ink, maxHeight: 120, paddingVertical: 10, outlineStyle: 'none' } as object,
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.coral, alignItems: 'center', justifyContent: 'center' },
});
