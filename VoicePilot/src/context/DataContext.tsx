import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, messageOf } from '../api/client';
import { useAuth } from './AuthContext';
import type {
  CallMemory, CallRecord, CallSummary, Contact, FilterEvent,
  ScheduledCall, UserSettings, VoiceStatus
} from '../types';

type DataValue = {
  contacts: Contact[];
  calls: CallRecord[];
  memories: CallMemory[];
  scheduled: ScheduledCall[];
  summary: CallSummary | null;
  settings: UserSettings | null;
  voiceStatus: VoiceStatus | null;
  filterEvents: FilterEvent[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  startCall: (name: string, mood: string, contactId?: string) => Promise<string>;
  endCall: (callId: string, durationSeconds: number) => Promise<void>;
  addReaction: (callId: string, emoji: string) => Promise<void>;
  scheduleCall: (input: { contactName: string; scheduledFor: string; reminder: boolean; mood?: string }) => Promise<void>;
  saveVoiceStatus: (transcript: string) => Promise<void>;
  updateSettings: (input: Partial<UserSettings>) => Promise<void>;
  emergencyAction: (callId: string, type: 'SHARE_LOCATION' | 'NOTIFY_CONTACTS' | 'CONTINUE_CALL') => Promise<void>;
};

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [memories, setMemories] = useState<CallMemory[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledCall[]>([]);
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [filterEvents, setFilterEvents] = useState<FilterEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const clear = () => {
    setContacts([]); setCalls([]); setMemories([]); setScheduled([]);
    setSummary(null); setSettings(null); setVoiceStatus(null); setFilterEvents([]);
  };

  const refresh = useCallback(async () => {
    if (!user?.verified) {
      clear();
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [contactData, callData, memoryData, scheduleData, summaryData, meData, statusData, filterData] =
        await Promise.all([
          api<{ contacts: Contact[] }>('/api/contacts'),
          api<{ calls: CallRecord[] }>('/api/calls'),
          api<{ memories: CallMemory[] }>('/api/memories'),
          api<{ scheduled: ScheduledCall[] }>('/api/scheduled-calls'),
          api<{ summary: CallSummary | null }>('/api/summaries/latest'),
          api<{ settings: UserSettings | null }>('/api/me'),
          api<{ voiceStatus: VoiceStatus | null }>('/api/voice-status'),
          api<{ events: FilterEvent[] }>('/api/filters')
        ]);
      setContacts(contactData.contacts);
      setCalls(callData.calls);
      setMemories(memoryData.memories);
      setScheduled(scheduleData.scheduled);
      setSummary(summaryData.summary);
      setSettings(meData.settings);
      setVoiceStatus(statusData.voiceStatus);
      setFilterEvents(filterData.events);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.verified]);

  useEffect(() => { void refresh(); }, [refresh]);

  const startCall = async (name: string, mood: string, contactId?: string) => {
    const response = await api<{ call: CallRecord }>('/api/calls', {
      method: 'POST',
      body: { contactName: name, contactId, mood: mood.toUpperCase() }
    });
    setCalls((current) => [response.call, ...current]);
    return response.call.id;
  };

  const endCall = async (callId: string, durationSeconds: number) => {
    await api(`/api/calls/${callId}/end`, { method: 'PATCH', body: { durationSeconds } });
    await refresh();
  };

  const addReaction = async (callId: string, emoji: string) => {
    await api(`/api/calls/${callId}/reactions`, { method: 'POST', body: { emoji } });
  };

  const scheduleCall = async (input: { contactName: string; scheduledFor: string; reminder: boolean; mood?: string }) => {
    await api('/api/scheduled-calls', { method: 'POST', body: input });
    await refresh();
  };

  const saveVoiceStatus = async (transcript: string) => {
    const response = await api<{ voiceStatus: VoiceStatus }>('/api/voice-status', {
      method: 'POST', body: { transcript }
    });
    setVoiceStatus(response.voiceStatus);
  };

  const updateSettings = async (input: Partial<UserSettings>) => {
    const response = await api<{ settings: UserSettings }>('/api/settings', {
      method: 'PATCH', body: input
    });
    setSettings(response.settings);
  };

  const emergencyAction = async (
    callId: string,
    type: 'SHARE_LOCATION' | 'NOTIFY_CONTACTS' | 'CONTINUE_CALL'
  ) => {
    await api(`/api/calls/${callId}/emergency`, { method: 'POST', body: { type } });
  };

  return (
    <DataContext.Provider value={{
      contacts, calls, memories, scheduled, summary, settings, voiceStatus,
      filterEvents, loading, error, refresh, startCall, endCall, addReaction,
      scheduleCall, saveVoiceStatus, updateSettings, emergencyAction
    }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => {
  const value = useContext(DataContext);
  if (!value) throw new Error('DataProvider missing');
  return value;
};
