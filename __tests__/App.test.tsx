/**
 * @format
 */

import language from '../src/languages/selected';

test('has the localized labels required by the main calendar', () => {
  expect(language.appTitle).toBe('పండుగల సూచిక');
  expect(language.calendar).toBe('పండుగల క్యాలెండర్');
  expect(language.searchPlaceholder).toContain('దీపావళి');
  expect(language.upcomingFestivals).toBe('రాబోయే పండుగలు');
});

test('English has the same localization keys as Telugu', () => {
  const english = require('../src/languages/en.json');
  const telugu = require('../src/languages/te.json');
  expect(Object.keys(english).sort()).toEqual(Object.keys(telugu).sort());
  expect(english.months).toHaveLength(12);
  expect(english.weekdays).toHaveLength(7);
});
