import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

export type AppLanguage = 'te' | 'en';
export type WidgetFontSize = 'normal' | 'large' | 'extraLarge';
export type Preferences = {
  language: AppLanguage;
  widgetFontSize: WidgetFontSize;
};

const storageKey = 'displayPreferences';
export const defaultPreferences: Preferences = {
  language: 'te',
  widgetFontSize: 'normal',
};

type WidgetSettingsModule = {
  getPreferences(): Promise<Preferences>;
  setPreferences(language: AppLanguage, fontSize: WidgetFontSize): Promise<void>;
};

function isPreferences(value: unknown): value is Preferences {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.language === 'te' || candidate.language === 'en') &&
    (candidate.widgetFontSize === 'normal' ||
      candidate.widgetFontSize === 'large' ||
      candidate.widgetFontSize === 'extraLarge')
  );
}

function widgetSettings(): WidgetSettingsModule {
  const module: WidgetSettingsModule | undefined = NativeModules.WidgetPin;
  if (!module?.getPreferences || !module.setPreferences) {
    throw new Error('Android widget settings are unavailable.');
  }
  return module;
}

export async function loadPreferences(): Promise<Preferences> {
  let value: unknown;
  if (Platform.OS === 'android') {
    value = await widgetSettings().getPreferences();
  } else {
    const stored = await AsyncStorage.getItem(storageKey);
    if (stored === null) return defaultPreferences;
    value = JSON.parse(stored);
  }
  if (!isPreferences(value)) throw new Error('Invalid display preferences.');
  return value;
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  if (!isPreferences(preferences)) throw new Error('Invalid display preferences.');
  if (Platform.OS === 'android') {
    await widgetSettings().setPreferences(preferences.language, preferences.widgetFontSize);
  } else {
    await AsyncStorage.setItem(storageKey, JSON.stringify(preferences));
  }
}
