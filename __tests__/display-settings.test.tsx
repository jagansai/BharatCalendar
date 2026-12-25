import React from 'react';
import { Platform, Pressable, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import notifee from '@notifee/react-native';
import App from '../App';
import * as preferences from '../src/utils/preferences';
import * as festivalUtils from '../src/utils/festivals';

jest.mock('../src/components/FestivalCalendar', () => () => null);
jest.mock('../src/components/WidgetView', () => () => null);
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('festival-reminder'),
    requestPermission: jest.fn().mockResolvedValue(true),
    cancelAllNotifications: jest.fn().mockResolvedValue(undefined),
    createTriggerNotification: jest.fn().mockResolvedValue(undefined),
  },
  AndroidImportance: { HIGH: 4 },
  AndroidColor: { PURPLE: 0 },
  TriggerType: { TIMESTAMP: 0 },
}));
jest.mock('../src/utils/preferences', () => ({
  defaultPreferences: { language: 'te', widgetFontSize: 'normal' },
  loadPreferences: jest.fn(),
  savePreferences: jest.fn(),
}));

const load = jest.mocked(preferences.loadPreferences);
const save = jest.mocked(preferences.savePreferences);

beforeEach(() => {
  load.mockResolvedValue({ language: 'te', widgetFontSize: 'normal' });
  save.mockResolvedValue();
  jest.mocked(notifee.createTriggerNotification).mockClear();
});

test('changes the interface language and reschedules notifications', async () => {
  let screen: TestRenderer.ReactTestRenderer;
  await act(async () => {
    screen = TestRenderer.create(<App />);
  });
  const english = screen!.root.findAllByType(Pressable).find(button =>
    button.findAllByType(Text).some(text => text.props.children === 'English'),
  );
  expect(english).toBeDefined();
  await act(async () => {
    english!.props.onPress();
  });
  expect(save).toHaveBeenCalledWith({ language: 'en', widgetFontSize: 'normal' });
  expect(screen!.root.findAllByType(Text).some(text => text.props.children === 'Festival Index')).toBe(true);
  expect(jest.mocked(notifee.createTriggerNotification)).toHaveBeenLastCalledWith(
    expect.objectContaining({ title: 'Festival Index' }),
    expect.anything(),
  );
  await act(async () => screen!.unmount());
});

test('restores a saved language and explains the Telugu content fallback', async () => {
  load.mockResolvedValue({ language: 'en', widgetFontSize: 'large' });
  let screen: TestRenderer.ReactTestRenderer;
  await act(async () => {
    screen = TestRenderer.create(<App />);
  });
  const texts = screen!.root.findAllByType(Text).map(text => text.props.children);
  expect(texts).toContain('Festival Index');
  expect(texts).toContain('Some dates without English translations are shown in Telugu.');
  expect(jest.mocked(notifee.createTriggerNotification)).toHaveBeenLastCalledWith(
    expect.objectContaining({ title: 'Festival Index' }),
    expect.anything(),
  );
  await act(async () => screen!.unmount());
});

test('switches notification festival names along with the language', async () => {
  const date = jest.spyOn(festivalUtils, 'isoDateFromDate').mockReturnValue('2027-01-15');
  let screen: TestRenderer.ReactTestRenderer;
  try {
    await act(async () => {
      screen = TestRenderer.create(<App />);
    });
    expect(jest.mocked(notifee.createTriggerNotification)).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: expect.stringContaining('మకర సంక్రాంతి') }),
      expect.anything(),
    );
    const english = screen!.root.findAllByType(Pressable).find(button =>
      button.findAllByType(Text).some(text => text.props.children === 'English'),
    );
    await act(async () => {
      english!.props.onPress();
    });
    expect(jest.mocked(notifee.createTriggerNotification)).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: expect.stringContaining('Makara Sankranti') }),
      expect.anything(),
    );
    await act(async () => screen!.unmount());
  } finally {
    date.mockRestore();
  }
});

test('does not switch language when saving fails', async () => {
  save.mockRejectedValue(new Error('save failed'));
  let screen: TestRenderer.ReactTestRenderer;
  await act(async () => {
    screen = TestRenderer.create(<App />);
  });
  const english = screen!.root.findAllByType(Pressable).find(button =>
    button.findAllByType(Text).some(text => text.props.children === 'English'),
  );
  await act(async () => {
    english!.props.onPress();
  });
  expect(screen!.root.findAllByType(Text).some(text => text.props.children === 'పండుగల సూచిక')).toBe(true);
  expect(screen!.root.findAllByType(Text).some(text =>
    text.props.children === 'సెట్టింగ్‌లను సేవ్ చేయడం లేదా లోడ్ చేయడం సాధ్యపడలేదు.',
  )).toBe(true);
  await act(async () => screen!.unmount());
});

test('saves a widget-only font size on Android', async () => {
  const originalOS = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  let screen: TestRenderer.ReactTestRenderer;
  try {
    await act(async () => {
      screen = TestRenderer.create(<App />);
    });
    const large = screen!.root.findAllByType(Pressable).find(button =>
      button.findAllByType(Text).some(text => text.props.children === 'ఇంకా పెద్ద'),
    );
    expect(large).toBeDefined();
    await act(async () => {
      large!.props.onPress();
    });
    expect(save).toHaveBeenCalledWith({ language: 'te', widgetFontSize: 'extraLarge' });
    expect(large!.props.accessibilityState.selected).toBe(true);
    await act(async () => screen!.unmount());
  } finally {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  }
});
