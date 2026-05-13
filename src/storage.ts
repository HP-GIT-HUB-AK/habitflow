import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from './types';

const KEY = '@habitflow_v3';

const EMPTY: AppState = {
  habits: [],
  completions: [],
  challenges: [],
  onboardingComplete: false,
};

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { ...EMPTY, ...JSON.parse(raw) };
  } catch {}
  return EMPTY;
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}
