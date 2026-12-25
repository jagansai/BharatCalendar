import { useEffect, useMemo, useRef, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  Platform,
  PermissionsAndroid,
  ScrollView,
  Pressable,
} from 'react-native';
import { NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {
  TimestampTrigger,
  TriggerType,
  AndroidImportance,
  AndroidColor,
} from '@notifee/react-native';
import FestivalCalendar from './src/components/FestivalCalendar';
import WidgetView from './src/components/WidgetView';
import { LanguageConfig } from './src/languages/types';
import {
  AppLanguage,
  defaultPreferences,
  loadPreferences,
  Preferences,
  savePreferences,
  WidgetFontSize,
} from './src/utils/preferences';
import {
  FestivalDay,
  isoDateFromDate,
  parseFestivalDay,
} from './src/utils/festivals';

function getTodayAndNextTwoDates(): string[] {
  const today = new Date();
  return [
    isoDateFromDate(today),
    isoDateFromDate(
      new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
    ),
    isoDateFromDate(
      new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2),
    ),
  ];
}

const festivalData: unknown[] = require('./assets/festivals.json');

const languages: Record<AppLanguage, LanguageConfig> = {
  te: require('./src/languages/te.json'),
  en: require('./src/languages/en.json'),
};

// Helper to create channel and schedule notification for 6 AM
async function setupNotifee(todayFestivals: string[], language: LanguageConfig) {
  // Create channel (Android)
  await notifee.createChannel({
    id: 'festival-reminder',
    name: language.notificationChannelName,
    importance: AndroidImportance.HIGH,
    lights: true,
    vibration: true,
    badge: true,
    sound: 'default',
    description: language.notificationChannelDescription,
    lightColor: AndroidColor.PURPLE,
  });

  // Request permission (Android 13+)
  await notifee.requestPermission();

  // Cancel all previous triggers
  await notifee.cancelAllNotifications();

  // Schedule notification for 6AM
  const now = new Date();
  let sixAM = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    6,
    0,
    0,
    0,
  );
  if (now > sixAM) {
    sixAM.setDate(sixAM.getDate() + 1);
  }
  const message =
    todayFestivals.length > 0
      ? `${language.notificationToday}: ${todayFestivals.join(', ')}`
      : language.notificationNoFestivals;
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: sixAM.getTime(),
    repeatFrequency: 1, // DAILY
    alarmManager: true,
  };
  await notifee.createTriggerNotification(
    {
      title: language.notificationTitle,
      body: message,
      android: {
        channelId: 'festival-reminder',
        smallIcon: 'ic_launcher',
        color: '#512da8',
        pressAction: { id: 'default' },
      },
    },
    trigger,
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 18,
    marginTop: 12,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  errorText: { color: '#b91c1c', marginBottom: 12, textAlign: 'center' },
  settings: { marginBottom: 16 },
  settingLabel: { fontWeight: '600', marginBottom: 6 },
  settingOptions: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  settingOption: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 6, padding: 8, marginRight: 8, marginBottom: 4 },
  settingSelected: { borderColor: '#b45309', backgroundColor: '#ffedd5' },
  textLight: { color: '#1d2433' },
  textDark: { color: '#f8fafc' },
  fallbackText: { marginBottom: 12 },
});

const App = () => {
  const isDarkMode = useColorScheme() === 'dark';
  const [error, setError] = useState<string | null>(null);
  const [showWidgetHint, setShowWidgetHint] = useState(false);
  const [canPin, setCanPin] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const notificationQueue = useRef<Promise<void>>(Promise.resolve());
  const language = languages[preferences.language];
  const allFestivalDays = useMemo(
    () => festivalData
      .map(day => parseFestivalDay(day, preferences.language))
      .filter((day): day is FestivalDay => day !== null),
    [preferences.language],
  );
  const settingTextStyle = isDarkMode ? styles.textDark : styles.textLight;
  const fontOptions: Array<[WidgetFontSize, string]> = [
    ['normal', language.fontNormal],
    ['large', language.fontLarge],
    ['extraLarge', language.fontExtraLarge],
  ];

  useEffect(() => {
    async function setup() {
      try {
        const saved = await loadPreferences();
        setPreferences(saved);
        setPreferencesLoaded(true);
      } catch {
        setError(languages.te.settingsError);
      }
      // Widget hint logic
      try {
        const dismissed = await AsyncStorage.getItem('widgetHintDismissed');
        let supported = false;
        if (
          Platform.OS === 'android' &&
          (NativeModules as any).WidgetPin?.isPinSupported
        ) {
          supported = await (NativeModules as any).WidgetPin.isPinSupported();
        }
        setCanPin(supported);
        setShowWidgetHint(!dismissed && supported);
      } catch {}
    }
    setup();
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    notificationQueue.current = notificationQueue.current
      .then(async () => {
        if (Platform.OS === 'android' && Platform.Version >= 33) {
          await PermissionsAndroid.request(
            'android.permission.POST_NOTIFICATIONS',
            {
              title: language.notificationPermissionTitle,
              message: language.notificationPermissionMessage,
              buttonPositive: 'Allow',
              buttonNegative: 'Deny',
            },
          );
        }
        const today = allFestivalDays.find(
          day => getTodayAndNextTwoDates()[0] === day.isoDate,
        );
        await setupNotifee(today?.festivals ?? [], language);
      })
      .catch(() => setError('Failed to schedule festival notifications.'));
  }, [allFestivalDays, language, preferencesLoaded]);

  const updatePreferences = async (next: Preferences) => {
    if (savingPreferences) return;
    setSavingPreferences(true);
    try {
      await savePreferences(next);
      setPreferences(next);
      setError(null);
    } catch {
      setError(language.settingsError);
    } finally {
      setSavingPreferences(false);
    }
  };

  const option = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !preferencesLoaded || savingPreferences }}
      disabled={!preferencesLoaded || savingPreferences}
      onPress={onPress}
      style={[styles.settingOption, selected && styles.settingSelected]}
    >
      <Text style={selected ? styles.textLight : settingTextStyle}>{label}</Text>
    </Pressable>
  );

  // Compute next-2-days entries that actually have festivals
  const wantedDates = getTodayAndNextTwoDates();
  const festivalDays = allFestivalDays.filter(day => day.isoDate === wantedDates[0]);
  const nextTwoDaysWithFestivals = allFestivalDays.filter(
    day =>
      wantedDates.slice(1).includes(day.isoDate) && day.festivals.length > 0,
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#111827' : '#f5f7fb' },
      ]}
    >
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          style={[styles.header, { color: isDarkMode ? '#f8fafc' : '#1d2433' }]}
        >
          {language.appTitle}
        </Text>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <View style={styles.settings}>
          <Text style={[styles.settingLabel, settingTextStyle]}>{language.language}</Text>
          <View style={styles.settingOptions}>
            {(['te', 'en'] as const).map(code =>
              option(code === 'te' ? 'తెలుగు' : 'English', preferences.language === code, () =>
                updatePreferences({ ...preferences, language: code }),
              ),
            )}
          </View>
          {Platform.OS === 'android' && (
            <>
              <Text style={[styles.settingLabel, settingTextStyle]}>{language.widgetFontSize}</Text>
              <View style={styles.settingOptions}>
                {fontOptions.map(([size, label]) =>
                  option(label, preferences.widgetFontSize === size, () =>
                    updatePreferences({ ...preferences, widgetFontSize: size }),
                  ),
                )}
              </View>
            </>
          )}
        </View>
        {language.englishDataFallback ? (
          <Text style={[styles.fallbackText, settingTextStyle]}>
            {language.englishDataFallback}
          </Text>
        ) : null}
        <FestivalCalendar
          festivalDays={allFestivalDays}
          isDarkMode={isDarkMode}
          language={language}
        />
        <WidgetView
          language={language}
          festivalDays={festivalDays}
          nextTwoDaysWithFestivals={nextTwoDaysWithFestivals}
          isDarkMode={isDarkMode}
          showWidgetHint={showWidgetHint}
          canPin={canPin}
          onRequestPin={async () => {
            try {
              await (NativeModules as any).WidgetPin.requestPin();
              await AsyncStorage.setItem('widgetHintDismissed', '1');
              setShowWidgetHint(false);
            } catch {}
          }}
          onDismissHint={async () => {
            await AsyncStorage.setItem('widgetHintDismissed', '1');
            setShowWidgetHint(false);
          }}
        />
      </ScrollView>
    </View>
  );
};

export default App;
