import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { Avatar, Button, Card, Header, Row, Screen, s } from '../components/ui';
import { colors } from '../theme';
import type { TabParamList } from '../types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { messageOf } from '../api/client';

type P<K extends keyof TabParamList> = BottomTabScreenProps<TabParamList, K>;
const initials = (name: string) => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
const formatDate = (value: string) => new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const formatDuration = (seconds: number) => seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : 'No duration';

function Status({ loading, error, onRetry }: { loading: boolean; error: string; onRetry: () => void }) {
  if (loading) return <Text style={s.sub}>Loading VoicePilot-DB…</Text>;
  if (error) return (
    <Card style={{ borderColor: colors.red, marginBottom: 16 }}>
      <Text style={s.error}>{error}</Text>
      <View style={{ marginTop: 10 }}><Button title="Try again" variant="secondary" onPress={onRetry} /></View>
    </Card>
  );
  return null;
}

export function HomeScreen({ navigation }: P<'Home'>) {
  const { user } = useAuth();
  const { contacts, scheduled, loading, error, refresh } = useData();
  const favorites = contacts.filter((contact) => contact.isFavorite);
  return (
    <Screen>
      <Header title={`Hi, ${user?.fullName.split(' ')[0] ?? 'Pilot'} 👋`} subtitle="Your dashboard is connected to VoicePilot-DB." />
      <Status loading={loading} error={error} onRetry={refresh} />
      <Card style={{ backgroundColor: colors.blue, borderWidth: 0 }}>
        <Text style={{ color: '#BBD0EA' }}>Voice command</Text>
        <Text style={{ color: 'white', fontSize: 20, fontWeight: '700', marginVertical: 10 }}>“Call Mom”</Text>
        <Text style={{ color: '#BBD0EA' }}>Voice recognition remains an MVP placeholder</Text>
        <Pressable style={{ position: 'absolute', right: 18, top: 22, width: 54, height: 54, borderRadius: 27, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="mic" size={25} color="white" />
        </Pressable>
      </Card>
      <Text style={[s.h2, { marginTop: 24, marginBottom: 8 }]}>Favorites</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {favorites.map((contact) => (
          <Pressable key={contact.id} onPress={() => navigation.getParent()?.navigate('Mood', { name: contact.fullName, contactId: contact.id })} style={{ alignItems: 'center', gap: 6 }}>
            <Avatar initials={initials(contact.fullName)} color={contact.color ?? colors.blue2} />
            <Text style={s.small}>{contact.fullName}</Text>
          </Pressable>
        ))}
        {!loading && !favorites.length && <Text style={s.sub}>No favorite contacts yet.</Text>}
      </View>
      <Text style={[s.h2, { marginTop: 24 }]}>Scheduled calls</Text>
      {scheduled.slice(0, 4).map((item) => <Row key={item.id} icon="calendar-outline" title={item.contactName} subtitle={`${formatDate(item.scheduledFor)} · ${item.mood.toLowerCase()}`} />)}
      {!loading && !scheduled.length && <Text style={s.sub}>No calls scheduled.</Text>}
      <Text style={[s.h2, { marginTop: 14 }]}>Tools</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {[
          ['Schedule', 'calendar', 'Schedule'],
          ['Voice status', 'radio', 'VoiceStatus'],
          ['Walkie-talkie', 'mic', 'WalkieTalkie'],
          ['Call filters', 'shield-checkmark', 'Filters']
        ].map(([title, icon, route]) => (
          <Pressable key={title} onPress={() => navigation.getParent()?.navigate(route as never)} style={{ width: '48%', backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border }}>
            <Ionicons name={`${icon}-outline` as keyof typeof Ionicons.glyphMap} size={23} color={colors.blue} />
            <Text style={[s.rowTitle, { marginTop: 10 }]}>{title}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

export function CallsScreen({ navigation }: P<'Calls'>) {
  const { user } = useAuth();
  const { calls, loading, error, refresh } = useData();
  return (
    <Screen>
      <Header title="Calls" subtitle="Database-backed call history" />
      <Status loading={loading} error={error} onRetry={refresh} />
      {calls.map((call) => {
        const other = call.participants.find((participant) => participant.userId !== user?.id);
        return (
          <Row
            key={call.id}
            icon={call.status === 'MISSED' ? 'call-outline' : 'arrow-up-outline'}
            title={other?.displayName ?? 'Voice call'}
            subtitle={`${formatDate(call.createdAt)} · ${formatDuration(call.durationSeconds)} · ${call.status.toLowerCase()}`}
            onPress={() => navigation.getParent()?.navigate('Mood', { name: other?.displayName })}
            right={<Ionicons name="call" size={20} color={colors.green} />}
          />
        );
      })}
      {!loading && !calls.length && <Text style={s.sub}>No calls yet.</Text>}
    </Screen>
  );
}

export function ContactsScreen({ navigation }: P<'Contacts'>) {
  const { contacts, loading, error, refresh } = useData();
  const [query, setQuery] = useState('');
  const list = contacts.filter((contact) => contact.fullName.toLowerCase().includes(query.toLowerCase()));
  return (
    <Screen>
      <Header title="Contacts" subtitle={`${contacts.length} people · ${contacts.filter((contact) => contact.isFavorite).length} favorites`} />
      <Status loading={loading} error={error} onRetry={refresh} />
      <TextInput style={s.input} placeholder="Search contacts" value={query} onChangeText={setQuery} />
      <View style={{ marginTop: 14 }}>
        {list.map((contact) => (
          <View key={contact.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
            <Avatar initials={initials(contact.fullName)} color={contact.color ?? colors.blue2} />
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>{contact.fullName} {contact.isFavorite ? '★' : ''}</Text>
              <Text style={s.small}>{contact.phone}</Text>
            </View>
            <Pressable onPress={() => navigation.getParent()?.navigate('Mood', { name: contact.fullName, contactId: contact.id })}>
              <Ionicons name="call" size={23} color={colors.green} />
            </Pressable>
          </View>
        ))}
      </View>
    </Screen>
  );
}

export function MemoriesScreen() {
  const { user } = useAuth();
  const { memories, loading, error, refresh } = useData();
  const [query, setQuery] = useState('');
  const list = useMemo(
    () => memories.filter((memory) =>
      `${memory.title} ${memory.topic ?? ''} ${memory.summaryText ?? ''}`.toLowerCase().includes(query.toLowerCase())
    ),
    [memories, query]
  );
  return (
    <Screen>
      <Header title="Call memories" subtitle="Saved calls, summaries, and voice bookmarks" />
      <Status loading={loading} error={error} onRetry={refresh} />
      <TextInput style={s.input} placeholder="Search by topic or note" value={query} onChangeText={setQuery} />
      <View style={{ gap: 12, marginTop: 16 }}>
        {list.map((memory) => {
          const person = memory.call.participants.find((participant) => participant.userId !== user?.id)?.displayName ?? 'Contact';
          const bookmark = memory.bookmarks[0];
          return (
            <Card key={memory.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <Text style={[s.h2, { flex: 1 }]}>{memory.title}</Text>
                <Text style={s.small}>{new Date(memory.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[s.small, { color: colors.blue, marginVertical: 7 }]}>{person} · {memory.topic ?? 'General'} {memory.isFavorite ? '· ★ Favorite' : ''}</Text>
              <Text style={s.sub}>{memory.summaryText ?? 'No summary saved.'}</Text>
              {bookmark && <Text style={[s.small, { marginTop: 9 }]}>🔖 {bookmark.label ?? 'Voice bookmark'} at {Math.floor(bookmark.offsetSeconds / 60)}:{String(bookmark.offsetSeconds % 60).padStart(2, '0')}</Text>}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

export function ProfileScreen({ navigation }: P<'Profile'>) {
  const { user, logout } = useAuth();
  const { settings, updateSettings } = useData();
  const noise = settings?.backgroundNoiseRemoval ?? true;
  return (
    <Screen>
      <Header title="Profile & settings" subtitle="Stored in VoicePilot-DB" />
      <Card>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar initials={initials(user?.fullName ?? 'VP')} size={72} />
          <Text style={s.h2}>{user?.fullName}</Text>
          <Text style={s.sub}>{user?.email} · {user?.phone}</Text>
        </View>
      </Card>
      <Text style={[s.h2, { marginTop: 20 }]}>Calling</Text>
      <Row
        icon="sparkles-outline"
        title="Background noise removal"
        subtitle="Preference is saved to the database"
        right={<Switch value={noise} onValueChange={(value) => {
          void updateSettings({ backgroundNoiseRemoval: value }).catch((error) => Alert.alert('Could not save setting', messageOf(error)));
        }} trackColor={{ true: colors.green }} />}
      />
      <Row icon="language-outline" title="Live voice translation" subtitle="English ↔ French" onPress={() => navigation.getParent()?.navigate('Translation')} />
      <Row icon="card-outline" title="Voice business card" onPress={() => navigation.getParent()?.navigate('BusinessCard')} />
      <Card style={{ marginTop: 16, backgroundColor: colors.pale }}>
        <Text style={s.h2}>AI Phone Number coming soon</Text>
        <Text style={[s.sub, { marginVertical: 7 }]}>+1 613-555-1234 · AI Assistant Included</Text>
        <Text style={s.small}>Try: “Call Mom” · “Schedule a call with David tomorrow” · “Summarize the meeting”</Text>
      </Card>
      <View style={{ marginTop: 22 }}>
        <Button title="Log out" variant="danger" onPress={async () => {
          await logout();
          navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        }} />
      </View>
    </Screen>
  );
}
