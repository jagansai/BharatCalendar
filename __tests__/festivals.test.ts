import {
  dateFromIso,
  differenceInCalendarDays,
  extractIsoDate,
  FestivalDay,
  normalizeSearchText,
  parseFestivalDay,
  searchFestivalDays,
  sortFestivalDays,
} from '../src/utils/festivals';

describe('festival data helpers', () => {
  test('extracts embedded and standalone ISO dates', () => {
    expect(extractIsoDate('10 ఆగస్టు, 2025 (2025-08-10)')).toBe('2025-08-10');
    expect(extractIsoDate('2026-06-01')).toBe('2026-06-01');
    expect(extractIsoDate('తేదీ లేదు')).toBeNull();
  });

  test('normalizes a raw festival record', () => {
    expect(
      parseFestivalDay({
        date: '2 అక్టోబర్, 2026 (2026-10-02)',
        Thidi: 'ఆశ్వయుజ శుద్ధ దశమి',
        year: 'శ్రీ పరాభవ నామ సంవత్సరం',
        festivals: ['దసరా', '', 42],
      }),
    ).toEqual({
      date: '2 అక్టోబర్, 2026 (2026-10-02)',
      isoDate: '2026-10-02',
      Thidi: 'ఆశ్వయుజ శుద్ధ దశమి',
      year: 'శ్రీ పరాభవ నామ సంవత్సరం',
      festivals: ['దసరా'],
      category: 'festival',
    });
  });

  test('normalizes supported categories and defaults unknown values to festivals', () => {
    expect(
      parseFestivalDay({
        date: '2 అక్టోబర్, 2026 (2026-10-02)',
        category: 'National day',
      }),
    ).toEqual(expect.objectContaining({ category: 'nationalDay' }));
    expect(
      parseFestivalDay({
        date: '21 ఆగష్టు, 2026 (2026-08-21)',
        category: 'Vratam/observance',
      }),
    ).toEqual(expect.objectContaining({ category: 'vratam' }));
    expect(
      parseFestivalDay({
        date: '1 సెప్టెంబర్, 2026 (2026-09-01)',
        category: 'not-a-category',
      }),
    ).toEqual(expect.objectContaining({ category: 'festival' }));
  });

  test('selects English content without changing dates or categories', () => {
    const raw = {
      date: '15 జనవరి, 2027 (2027-01-15)',
      Thidi: 'పుష్య శుక్ల అష్టమి',
      year: 'శ్రీ పరాభవ నామ సంవత్సరం',
      festivals: ['మకర సంక్రాంతి'],
      category: 'regionalHoliday',
      en: {
        Thidi: 'Pushya Sukla Ashtami',
        year: 'Sri Parabhava Nama Samvatsaram',
        festivals: ['Makara Sankranti'],
      },
    };
    const telugu = parseFestivalDay(raw, 'te');
    const english = parseFestivalDay(raw, 'en');
    expect(telugu?.festivals).toEqual(['మకర సంక్రాంతి']);
    expect(english).toEqual(expect.objectContaining({
      isoDate: '2027-01-15',
      category: 'regionalHoliday',
      Thidi: 'Pushya Sukla Ashtami',
      year: 'Sri Parabhava Nama Samvatsaram',
      festivals: ['Makara Sankranti'],
    }));
    expect(searchFestivalDays([english!], 'makara', '2027-01-01')).toEqual([english]);
    expect(searchFestivalDays([telugu!], 'మకర', '2027-01-01')).toEqual([telugu]);
  });

  test('falls back to Telugu if an English translation is missing or incomplete', () => {
    const raw = {
      date: '1 జనవరి, 2027 (2027-01-01)',
      Thidi: 'నవమి',
      year: 'పరాభవ',
      festivals: ['నూతన సంవత్సరం'],
    };
    expect(parseFestivalDay(raw, 'en')).toEqual(parseFestivalDay(raw, 'te'));
    expect(parseFestivalDay({ ...raw, en: { Thidi: 'Navami', year: 'Parabhava', festivals: [] } }, 'en'))
      .toEqual(parseFestivalDay(raw, 'te'));
  });

  test('English source covers the requested dates and preserves festival counts', () => {
    const english: Array<{ date: string; festivals: string[] }> = require('../assets/en_festivals2027.json');
    const telugu2026: Array<{ date: string; festivals: string[] }> = require('../assets/te_festivals2026.json');
    const telugu2027: Array<{ date: string; festivals: string[] }> = require('../assets/te_festivals2027.json');
    const telugu = new Map([...telugu2026, ...telugu2027].map(day => [extractIsoDate(day.date), day]));
    const expectedDates = [
      ...Array.from({ length: 7 }, (_, index) => `2026-12-${25 + index}`),
      ...Array.from({ length: 31 }, (_, index) => `2027-01-${String(index + 1).padStart(2, '0')}`),
    ];
    expect(english.map(day => extractIsoDate(day.date))).toEqual(expectedDates);
    for (const day of english) {
      expect(day.festivals).toHaveLength(telugu.get(extractIsoDate(day.date))!.festivals.length);
    }
  });

  test('sorts dates chronologically without mutating the input', () => {
    const days = [
      parseFestivalDay({ date: '2 జనవరి, 2026 (2026-01-02)' }),
      parseFestivalDay({ date: '1 జనవరి, 2026 (2026-01-01)' }),
    ].filter((day): day is FestivalDay => day !== null);

    expect(sortFestivalDays(days).map(day => day.isoDate)).toEqual([
      '2026-01-01',
      '2026-01-02',
    ]);
    expect(days[0]?.isoDate).toBe('2026-01-02');
  });

  test('supports Telugu search normalization and calendar-day differences', () => {
    expect(normalizeSearchText('  దీపావళి  ')).toBe('దీపావళి');
    expect(differenceInCalendarDays('2026-09-27', '2026-10-02')).toBe(5);
    expect(differenceInCalendarDays('2026-10-02', '2026-09-27')).toBe(-5);
    expect(dateFromIso('2026-02-30')).toBeNull();
  });

  test('searches only current and upcoming festival matches', () => {
    const days = [
      parseFestivalDay({
        date: '20 అక్టోబర్, 2025 (2025-10-20)',
        festivals: ['దీపావళి'],
      }),
      parseFestivalDay({
        date: '8 నవంబర్, 2026 (2026-11-08)',
        festivals: ['దీపావళి'],
      }),
    ].filter((day): day is FestivalDay => day !== null);

    expect(searchFestivalDays(days, 'దీపావళి', '2026-09-27')).toEqual([
      expect.objectContaining({ isoDate: '2026-11-08' }),
    ]);
  });
});
