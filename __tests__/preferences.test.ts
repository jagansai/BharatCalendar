import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import {
  defaultPreferences,
  loadPreferences,
  savePreferences,
} from '../src/utils/preferences';

const originalOS = Platform.OS;
const originalWidgetPin = NativeModules.WidgetPin;

afterEach(async () => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  NativeModules.WidgetPin = originalWidgetPin;
  await AsyncStorage.clear();
});

test('uses defaults and persists choices outside Android', async () => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  expect(await loadPreferences()).toEqual(defaultPreferences);
  const selected = { language: 'en', widgetFontSize: 'large' } as const;
  await savePreferences(selected);
  expect(await loadPreferences()).toEqual(selected);
});

test('uses native widget preferences on Android', async () => {
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  const selected = { language: 'en', widgetFontSize: 'extraLarge' } as const;
  const getPreferences = jest.fn().mockResolvedValue(selected);
  const setPreferences = jest.fn().mockResolvedValue(undefined);
  NativeModules.WidgetPin = { getPreferences, setPreferences };

  expect(await loadPreferences()).toEqual(selected);
  await savePreferences(selected);
  expect(setPreferences).toHaveBeenCalledWith('en', 'extraLarge');
});

test('rejects invalid stored or unavailable native preferences', async () => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  await AsyncStorage.setItem('displayPreferences', '{"language":"en","widgetFontSize":"huge"}');
  await expect(loadPreferences()).rejects.toThrow('Invalid display preferences');

  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  NativeModules.WidgetPin = undefined;
  await expect(loadPreferences()).rejects.toThrow('Android widget settings are unavailable');
});
