import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Expo Go reports the computer that serves the JavaScript bundle. Reusing that
// host lets a physical phone reach the API without hard-coding a LAN address.
const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
const developmentHost = metroHost || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');
const fallbackUrl = `http://${developmentHost}:4000`;

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || fallbackUrl).replace(/\/$/, '');

let token: string | null = null;

export function setApiToken(value: string | null) {
  token = value;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        ...(options.auth !== false && token ? { authorization: `Bearer ${token}` } : {})
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) {
      throw new ApiError(data?.error ?? `Request failed (${response.status}).`, response.status);
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`VoicePilot API timed out at ${API_URL}. Start the database server and check EXPO_PUBLIC_API_URL.`);
    }
    throw new Error(`Cannot reach VoicePilot API at ${API_URL}. Start VoicePilot-DB with npm start.`);
  } finally {
    clearTimeout(timeout);
  }
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';
