import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import FestivalCalendar from '../src/components/FestivalCalendar';
import { LanguageConfig } from '../src/languages/types';
import * as festivalUtils from '../src/utils/festivals';

const language: LanguageConfig = require('../src/languages/en.json');

const days: festivalUtils.FestivalDay[] = [
  {
    date: '14 January, 2027 (2027-01-14)',
    isoDate: '2027-01-14',
    Thidi: 'Today tithi',
    year: 'Year',
    festivals: [],
    category: 'festival',
  },
  {
    date: '15 January, 2027 (2027-01-15)',
    isoDate: '2027-01-15',
    Thidi: 'Festival tithi',
    year: 'Year',
    festivals: ['Makara Sankranti'],
    category: 'festival',
  },
  {
    date: '16 January, 2027 (2027-01-16)',
    isoDate: '2027-01-16',
    Thidi: 'Next tithi',
    year: 'Year',
    festivals: [],
    category: 'festival',
  },
];

test.each([false, true])(
  'visibly marks selected dates and retains today and festival markers (dark mode: %s)',
  async isDarkMode => {
    const today = jest.spyOn(festivalUtils, 'getTodayIsoDate').mockReturnValue('2027-01-14');
    let screen: TestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        screen = TestRenderer.create(
          <FestivalCalendar
            festivalDays={days}
            isDarkMode={isDarkMode}
            language={language}
          />,
        );
      });

      const cell = (label: string) =>
        screen!.root.findAllByType(Pressable).find(
          button => button.props.accessibilityLabel === label,
        )!;
      const todayCell = cell('2027-01-14');
      const festivalCell = cell('Makara Sankranti');
      const ordinaryCell = cell('2027-01-16');
      const todayBorder = StyleSheet.flatten(todayCell.props.style).borderColor;
      const festivalBackground = StyleSheet.flatten(festivalCell.props.style).backgroundColor;
      const ordinaryBackground = StyleSheet.flatten(ordinaryCell.props.style).backgroundColor;

      expect(todayCell.props.accessibilityState.selected).toBe(true);
      await act(async () => festivalCell.props.onPress());
      expect(todayCell.props.accessibilityState.selected).toBe(false);
      expect(festivalCell.props.accessibilityState.selected).toBe(true);
      expect(StyleSheet.flatten(festivalCell.props.style)).toEqual(
        expect.objectContaining({ borderWidth: 2 }),
      );
      expect(StyleSheet.flatten(festivalCell.props.style).backgroundColor).not.toBe(festivalBackground);
      expect(StyleSheet.flatten(festivalCell.props.style).borderColor).not.toBe(todayBorder);
      expect(StyleSheet.flatten(todayCell.props.style).borderColor).toBe(todayBorder);
      expect(festivalCell.findAllByType(View).some(view => {
        const style = StyleSheet.flatten(view.props.style);
        return style?.width === 5 && style?.height === 5;
      })).toBe(true);
      expect(screen!.root.findAllByType(Text).some(
        text => Array.isArray(text.props.children) && text.props.children.includes('Festival tithi'),
      )).toBe(true);

      await act(async () => ordinaryCell.props.onPress());
      expect(ordinaryCell.props.accessibilityState.selected).toBe(true);
      expect(festivalCell.props.accessibilityState.selected).toBe(false);
      expect(StyleSheet.flatten(ordinaryCell.props.style).backgroundColor).not.toBe(ordinaryBackground);
      expect(StyleSheet.flatten(festivalCell.props.style).backgroundColor).toBe(festivalBackground);

      await act(async () => cell(language.goToToday).props.onPress());
      expect(todayCell.props.accessibilityState.selected).toBe(true);
      expect(ordinaryCell.props.accessibilityState.selected).toBe(false);
      expect(StyleSheet.flatten(todayCell.props.style).borderColor).toBe(todayBorder);
      await act(async () => screen!.unmount());
    } finally {
      today.mockRestore();
    }
  },
);
