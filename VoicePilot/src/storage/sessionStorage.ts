import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

async function canUseSecureStore() {
  if (Platform.OS === 'web') return false;

  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function getSessionValue(key: string) {
  if (await canUseSecureStore()) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      // A stale Expo Go/native module can expose SecureStore without supporting
      // the JavaScript package's methods. Keep login usable with the fallback.
    }
  }

  return AsyncStorage.getItem(key);
}

export async function setSessionValue(key: string, value: string) {
  if (await canUseSecureStore()) {
    try {
      await SecureStore.setItemAsync(key, value);
      await AsyncStorage.removeItem(key);
      return;
    } catch {
      // Fall through to the cross-platform store.
    }
  }

  await AsyncStorage.setItem(key, value);
}

export async function deleteSessionValue(key: string) {
  await AsyncStorage.removeItem(key);

  if (await canUseSecureStore()) {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // The fallback was cleared, so logout can still complete safely.
    }
  }
}
