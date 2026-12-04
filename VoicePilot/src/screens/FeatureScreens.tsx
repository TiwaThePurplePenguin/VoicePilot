import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, PanResponder, Pressable, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Avatar, Button, Card, Field, Header, Row, Screen, s } from '../components/ui';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { messageOf } from '../api/client';
import type { RootStackParamList } from '../types';

type P<K extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, K>;
const moods = [
  ['Friendly', 'happy-outline'],
  ['Business', 'briefcase-outline'],
  ['Family', 'people-outline'],
  ['Emergency', 'warning-outline']
] as const;

export function MoodScreen({ navigation, route }: P<'Mood'>) {
  const { startCall } = useData();
  const [mood, setMood] = useState('Friendly');
  const [busy, setBusy] = useState(false);
  const name = route.params?.name ?? 'Royal Tiwa';
  return (
    <Screen>
      <Header title="Set the call mood" subtitle="Help the other person understand the context before answering." />
      <View style={{ gap: 12 }}>
        {moods.map(([label, icon]) => (
          <Pressable key={label} onPress={() => setMood(label)} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: mood === label ? colors.blue : colors.border, borderWidth: mood === label ? 2 : 1 }]}>
            <Ionicons name={icon} size={25} color={label === 'Emergency' ? colors.red : colors.blue} />
            <Text style={[s.h2, { flex: 1 }]}>{label}</Text>
            {mood === label && <Ionicons name="checkmark-circle" size={24} color={colors.green} />}
          </Pressable>
        ))}
      </View>
      <Card style={{ marginTop: 20, backgroundColor: colors.pale }}>
        <Text style={s.sub}>{name} is calling — <Text style={{ fontWeight: '800', color: colors.blue }}>{mood}</Text></Text>
      </Card>
      <View style={{ marginTop: 20 }}>
        <Button title={busy ? 'Starting call…' : 'Start call'} icon="call" disabled={busy} onPress={async () => {
          setBusy(true);
          try {
            const callId = await startCall(name, mood, route.params?.contactId);
            navigation.replace('Call', { name, mood, contactId: route.params?.contactId, callId });
          } catch (error) {
            Alert.alert('Could not start call', messageOf(error));
          } finally {
            setBusy(false);
          }
        }} />
      </View>
    </Screen>
  );
}

export function CallScreen({ navigation, route }: P<'Call'>) {
  const { endCall, addReaction, emergencyAction } = useData();
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [joined, setJoined] = useState(false);
  const [reaction, setReaction] = useState('');
  const [sos, setSos] = useState(false);
  const [ending, setEnding] = useState(false);
  const callId = route.params?.callId;

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(() => setReaction(''), 1200);
    return () => clearTimeout(timer);
  }, [reaction]);

  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const control = (icon: string, label: string, onPress: () => void, active = false) => (
    <Pressable onPress={onPress} style={{ alignItems: 'center', gap: 7, width: 82 }}>
      <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: active ? colors.blue2 : '#254871', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={24} color="white" />
      </View>
      <Text style={{ color: '#D6E2F0', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );

  const completeCall = async () => {
    if (!callId) {
      navigation.replace('Summary');
      return;
    }
    setEnding(true);
    try {
      await endCall(callId, seconds);
      navigation.replace('Summary');
    } catch (error) {
      Alert.alert('Could not end call', messageOf(error));
    } finally {
      setEnding(false);
    }
  };

  const recordEmergency = async (type: 'SHARE_LOCATION' | 'NOTIFY_CONTACTS' | 'CONTINUE_CALL', message: string) => {
    try {
      if (callId) await emergencyAction(callId, type);
      Alert.alert('MVP emergency action', message);
      if (type === 'CONTINUE_CALL') setSos(false);
    } catch (error) {
      Alert.alert('Could not record action', messageOf(error));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.blue, padding: 22, paddingTop: 70, alignItems: 'center' }}>
      <Text style={{ color: '#BFD0E5' }}>{route.params?.mood ?? 'Friendly'} call</Text>
      <Avatar initials={(route.params?.name ?? 'Royal Tiwa').split(' ').map((value) => value[0]).join('').slice(0, 2)} size={104} />
      <Text style={{ fontSize: 28, fontWeight: '800', color: 'white', marginTop: 18 }}>{route.params?.name ?? 'Royal Tiwa'}</Text>
      <Text style={{ color: '#BFD0E5', fontSize: 17, marginTop: 7 }}>{time} · database call active</Text>
      {joined && <View style={{ marginTop: 12, backgroundColor: '#254871', padding: 10, borderRadius: 20 }}><Text style={{ color: 'white' }}>David Chen joined the room</Text></View>}
      {reaction && <Text style={{ position: 'absolute', top: 210, fontSize: 46 }}>{reaction}</Text>}
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        {control(muted ? 'mic-off' : 'mic', muted ? 'Unmute' : 'Mute', () => setMuted(!muted), muted)}
        {control('volume-high', speaker ? 'Speaker on' : 'Speaker', () => setSpeaker(!speaker), speaker)}
        {control('person-add', 'Add person', () => setJoined(true), joined)}
        {control('sparkles', 'AI summary', () => Alert.alert('End the call first', 'VoicePilot creates the MVP summary when the call ends.'))}
        {control('easel', 'Whiteboard', () => navigation.navigate('Whiteboard'))}
        {control('warning', 'SOS', () => setSos(true))}
      </View>
      <View style={{ flexDirection: 'row', gap: 14, marginVertical: 26 }}>
        {['👍', '😂', '👏', '❤️'].map((emoji) => (
          <Pressable key={emoji} onPress={() => {
            setReaction(emoji);
            if (callId) void addReaction(callId, emoji).catch(() => undefined);
          }} style={{ backgroundColor: '#254871', padding: 10, borderRadius: 20 }}>
            <Text style={{ fontSize: 22 }}>{emoji}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable disabled={ending} onPress={() => Alert.alert(
        'End call?',
        'The call and an MVP summary will be saved to VoicePilot-DB.',
        [{ text: 'Cancel' }, { text: 'End call', style: 'destructive', onPress: () => void completeCall() }]
      )} style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: colors.red, opacity: ending ? 0.6 : 1, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="call" size={29} color="white" style={{ transform: [{ rotate: '135deg' }] }} />
      </Pressable>
      <Modal visible={sos} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: 'white', padding: 24, borderTopLeftRadius: 25, borderTopRightRadius: 25, gap: 10 }}>
            <Text style={s.h1}>Emergency mode</Text>
            <Text style={s.sub}>MVP only — VoicePilot will not contact emergency services.</Text>
            <Row icon="location" title="Share live location" onPress={() => void recordEmergency('SHARE_LOCATION', 'Mock location-share action recorded.')} />
            <Row icon="notifications" title="Notify emergency contacts" onPress={() => void recordEmergency('NOTIFY_CONTACTS', 'Mock contact notification recorded.')} />
            <Button title="Continue call" onPress={() => void recordEmergency('CONTINUE_CALL', 'The call continues.')} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function SummaryScreen({ navigation }: P<'Summary'>) {
  const { user } = useAuth();
  const { summary, loading } = useData();
  if (loading && !summary) return <Screen><Text style={s.sub}>Loading summary…</Text></Screen>;
  if (!summary) return <Screen><Header title="AI call summary" /><Text style={s.sub}>End a call to create a summary.</Text></Screen>;
  const other = summary.call.participants.find((participant) => participant.userId !== user?.id)?.displayName ?? 'contact';
  return (
    <Screen>
      <Header title="AI call summary" subtitle={`${Math.max(1, Math.round(summary.call.durationSeconds / 60))} minute call with ${other}`} />
      <Card><Text style={s.h2}>Overview</Text><Text style={[s.sub, { marginTop: 8 }]}>{summary.overview ?? 'No overview available.'}</Text></Card>
      <Text style={[s.h2, { marginTop: 20 }]}>Action items</Text>
      {summary.actionItems.length ? summary.actionItems.map((item) => <Row key={item.id} icon="checkmark-circle-outline" title={item.text} />) : <Text style={s.sub}>No action items were captured.</Text>}
      <Text style={[s.h2, { marginTop: 16 }]}>Meeting notes</Text>
      <Card style={{ marginTop: 10 }}><Text style={s.sub}>{summary.meetingNotes ?? 'No meeting notes available.'}</Text></Card>
      <Row icon="language" title="Translation" subtitle="English → French placeholder" onPress={() => navigation.navigate('Translation')} />
      <Button title="View call insights" variant="secondary" onPress={() => navigation.navigate('Insights')} />
    </Screen>
  );
}

export function InsightsScreen() {
  const { summary } = useData();
  const insight = summary?.call.insight;
  const rows = [
    ['Talk balance', insight?.userTalkPercent == null ? 'Not analyzed' : `You ${insight.userTalkPercent}% · Other ${insight.otherTalkPercent}%`],
    ['Sentiment', insight?.sentiment ?? 'Not analyzed'],
    ['Key topic', insight?.keyTopic ?? 'Not analyzed'],
    ['Pace', insight?.wordsPerMinute ? `${insight.wordsPerMinute} words per minute` : 'Not analyzed']
  ];
  return <Screen><Header title="Call insights" subtitle="Conversation intelligence for your latest call" />{rows.map(([label, value]) => <Card key={label} style={{ marginBottom: 12 }}><Text style={s.small}>{label}</Text><Text style={[s.h2, { marginTop: 5 }]}>{value}</Text></Card>)}</Screen>;
}

const tomorrow = () => {
  const value = new Date(Date.now() + 86_400_000);
  return value.toISOString().slice(0, 10);
};

export function ScheduleScreen({ navigation }: P<'Schedule'>) {
  const { scheduleCall } = useData();
  const [name, setName] = useState('David Chen');
  const [date, setDate] = useState(tomorrow());
  const [time, setTime] = useState('15:00');
  const [reminder, setReminder] = useState(true);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const scheduledFor = new Date(`${date}T${time}:00`);
    if (Number.isNaN(scheduledFor.getTime())) {
      Alert.alert('Invalid date', 'Use YYYY-MM-DD and a 24-hour time.');
      return;
    }
    setBusy(true);
    try {
      await scheduleCall({ contactName: name, scheduledFor: scheduledFor.toISOString(), reminder, mood: 'FRIENDLY' });
      Alert.alert('Call scheduled', `${name} · ${scheduledFor.toLocaleString()}`, [{ text: 'Done', onPress: () => navigation.goBack() }]);
    } catch (error) {
      Alert.alert('Could not schedule call', messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen>
      <Header title="Schedule a call" subtitle="Saved directly to VoicePilot-DB." />
      <View style={{ gap: 14 }}>
        <Field label="Contact name" value={name} onChangeText={setName} />
        <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        <Field label="Time (24-hour)" value={time} onChangeText={setTime} />
        <Row icon="notifications-outline" title="Reminder" right={<Switch value={reminder} onValueChange={setReminder} />} />
        <Button title={busy ? 'Saving…' : 'Confirm scheduled call'} onPress={save} disabled={busy} />
      </View>
    </Screen>
  );
}

export function VoiceStatusScreen() {
  const { voiceStatus, saveVoiceStatus } = useData();
  const [recording, setRecording] = useState(false);
  const [saved, setSaved] = useState(voiceStatus?.transcript ?? 'Busy until 5 PM.');
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <Header title="Voice status" subtitle="The transcript is stored in VoicePilot-DB." />
      <Card style={{ alignItems: 'center', padding: 28 }}>
        <Pressable onPress={() => setRecording(!recording)} style={{ width: 86, height: 86, borderRadius: 43, backgroundColor: recording ? colors.red : colors.blue, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={recording ? 'stop' : 'mic'} size={34} color="white" />
        </Pressable>
        <Text style={[s.h2, { marginTop: 14 }]}>{recording ? 'Recording… 00:05' : 'Tap to record'}</Text>
        <Text style={s.sub}>Audio recording remains mocked; transcript saving is real.</Text>
      </Card>
      <Field label="Status transcript" value={saved} onChangeText={setSaved} />
      <Button title={busy ? 'Saving…' : 'Save voice status'} disabled={busy} onPress={async () => {
        setBusy(true);
        try {
          await saveVoiceStatus(saved);
          Alert.alert('Status saved', `“${saved}”`);
        } catch (error) {
          Alert.alert('Could not save status', messageOf(error));
        } finally {
          setBusy(false);
        }
      }} />
    </Screen>
  );
}

export function WalkieTalkieScreen() {
  const [talking, setTalking] = useState(false);
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={s.h1}>Design Team</Text>
        <Text style={[s.sub, { marginBottom: 40 }]}>Walkie-talkie mode</Text>
        <Pressable onPressIn={() => setTalking(true)} onPressOut={() => setTalking(false)} style={{ width: 190, height: 190, borderRadius: 95, backgroundColor: talking ? colors.green : colors.blue, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="mic" size={52} color="white" />
          <Text style={{ color: 'white', fontWeight: '800', marginTop: 10 }}>{talking ? 'Talking…' : 'HOLD TO TALK'}</Text>
        </Pressable>
        <Text style={[s.sub, { marginTop: 28 }]}>{talking ? 'Release to listen' : 'Hold to talk'}</Text>
      </View>
    </Screen>
  );
}

export function TranslationScreen() {
  return (
    <Screen>
      <Header title="Live voice translation" subtitle="Translation provider integration placeholder" />
      <Card>
        <Row icon="language" title="English" subtitle="Spoken language" />
        <View style={{ alignItems: 'center' }}><Ionicons name="swap-vertical" size={24} color={colors.blue} /></View>
        <Row icon="language" title="French" subtitle="Translated language" />
      </Card>
      <Card style={{ marginTop: 18 }}>
        <Text style={s.small}>Live transcript</Text>
        <Text style={[s.h2, { marginTop: 10 }]}>“Let’s meet Friday at three.”</Text>
        <Text style={[s.h2, { marginTop: 14, color: colors.blue }]}>« Retrouvons-nous vendredi à trois heures. »</Text>
      </Card>
    </Screen>
  );
}

export function FiltersScreen() {
  const { filterEvents, settings } = useData();
  return (
    <Screen>
      <Header title="Smart call filters" subtitle="Preferences and warnings loaded from VoicePilot-DB" />
      <Card style={{ marginBottom: 12 }}><Row icon="ban" title="Spam detection" subtitle={settings?.spamDetectionEnabled ? 'Enabled' : 'Disabled'} /></Card>
      {filterEvents.map((event) => (
        <Card key={event.id} style={{ marginBottom: 12, borderColor: event.type === 'SCAM' ? colors.amber : colors.border }}>
          <Row icon="warning" title={`${event.type} · ${event.decision}`} subtitle={event.warningText ?? event.callerNumber} />
        </Card>
      ))}
      {!filterEvents.length && <Card><Row icon="person-circle" title="No recent warnings" subtitle="Unknown caller screening is ready." /></Card>}
    </Screen>
  );
}

export function WhiteboardScreen() {
  const [marks, setMarks] = useState<{ x: number; y: number }[]>([]);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (event) => setMarks((current) => [...current, { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY }])
  })).current;
  return (
    <Screen scroll={false}>
      <View style={{ padding: 20, flex: 1 }}>
        <Header title="Shared whiteboard" subtitle="Draw ideas while you talk" />
        <View {...pan.panHandlers} style={{ flex: 1, backgroundColor: 'white', borderRadius: 18, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
          {marks.map((mark, index) => <View key={index} style={{ position: 'absolute', left: mark.x - 3, top: mark.y - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.blue }} />)}
        </View>
        <View style={{ marginTop: 12 }}><Button title="Clear board" variant="secondary" onPress={() => setMarks([])} /></View>
      </View>
    </Screen>
  );
}

export function BusinessCardScreen() {
  const { user } = useAuth();
  const name = user?.fullName ?? 'VoicePilot User';
  return (
    <Screen>
      <Header title="Voice business card" subtitle="What callers see before connecting" />
      <Card style={{ backgroundColor: colors.blue, padding: 25 }}>
        <Avatar initials={name.split(' ').map((part) => part[0]).join('').slice(0, 2)} size={72} color={colors.green} />
        <Text style={{ fontSize: 25, fontWeight: '800', color: 'white', marginTop: 16 }}>{name}</Text>
        <Text style={{ color: '#C5D5E8', marginTop: 5 }}>{user?.phone}</Text>
        <View style={{ backgroundColor: '#244872', borderRadius: 14, padding: 14, marginTop: 20 }}>
          <Text style={{ color: 'white' }}>🎙️ “{user?.voiceIntroText ?? 'Hi! Thanks for calling. I’m currently available.'}”</Text>
        </View>
        <Text style={{ color: '#8FE0BA', fontWeight: '700', marginTop: 16 }}>● {user?.availability.toLowerCase() ?? 'available'}</Text>
      </Card>
    </Screen>
  );
}
