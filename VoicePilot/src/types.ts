export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
  VerifyEmail: undefined;
  PhoneOtp: undefined;
  Main: undefined;
  Mood: { name?: string; contactId?: string } | undefined;
  Call: { name?: string; contactId?: string; callId?: string; mood?: string } | undefined;
  Schedule: undefined;
  Summary: undefined;
  Insights: undefined;
  VoiceStatus: undefined;
  WalkieTalkie: undefined;
  Whiteboard: undefined;
  Translation: undefined;
  Filters: undefined;
  BusinessCard: undefined;
};

export type TabParamList = {
  Home: undefined;
  Calls: undefined;
  Contacts: undefined;
  Memories: undefined;
  Profile: undefined;
};

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  verified: boolean;
  availability: string;
  voiceIntroText: string | null;
};

export type Contact = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  color: string | null;
  isFavorite: boolean;
  isEmergency: boolean;
};

export type CallParticipant = {
  id: string;
  userId: string | null;
  contactId: string | null;
  displayName: string;
};

export type CallRecord = {
  id: string;
  mood: string;
  status: string;
  startedAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
  createdAt: string;
  participants: CallParticipant[];
};

export type ScheduledCall = {
  id: string;
  contactName: string;
  scheduledFor: string;
  reminder: boolean;
  mood: string;
  status: string;
};

export type CallMemory = {
  id: string;
  title: string;
  topic: string | null;
  summaryText: string | null;
  isFavorite: boolean;
  createdAt: string;
  bookmarks: { id: string; offsetSeconds: number; label: string | null }[];
  call: { participants: CallParticipant[] };
};

export type CallSummary = {
  id: string;
  overview: string | null;
  meetingNotes: string | null;
  translationText: string | null;
  actionItems: { id: string; text: string; completed: boolean }[];
  importantDates: { id: string; label: string; occursAt: string }[];
  call: {
    durationSeconds: number;
    participants: CallParticipant[];
    insight: {
      userTalkPercent: number | null;
      otherTalkPercent: number | null;
      sentiment: string | null;
      keyTopic: string | null;
      wordsPerMinute: number | null;
    } | null;
  };
};

export type UserSettings = {
  backgroundNoiseRemoval: boolean;
  spamDetectionEnabled: boolean;
  scamWarningsEnabled: boolean;
  unknownCallerScreening: boolean;
};

export type VoiceStatus = {
  id: string;
  transcript: string;
  active: boolean;
  durationSeconds: number;
};

export type FilterEvent = {
  id: string;
  callerNumber: string;
  callerName: string | null;
  type: string;
  confidence: number | null;
  warningText: string | null;
  decision: string;
  createdAt: string;
};
