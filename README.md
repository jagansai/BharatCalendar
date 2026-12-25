# Festival Index
This app helps users browse and find festivals offline. Main features include:
- A month calendar with color-highlighted festival days and selectable day details
- Festival search with upcoming occurrences shown first
- An upcoming-festivals list with days remaining
- Widget support for displaying thidhi, name of the year and today’s festival


# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

Clone the project and on windows / Linux, install powershell.  
Run a language-specific build with `npm run android:build:te`, `npm run android:build:hi`, or `npm run android:build:ta`.
The main screen provides a Telugu/English language selector and, on Android, a widget-only font size setting. Both settings persist and apply to all Android widgets. English calendar content is available for 25 December 2026 through 31 January 2027; dates without English translations fall back to Telugu.

### Run on an Android emulator (Windows)

Install the Android SDK, an Android Virtual Device (AVD), and the project dependencies first. Set `JAVA_HOME` to your JDK directory and `ANDROID_HOME` to the SDK directory. For example:

```powershell
$env:JAVA_HOME = 'D:\Program Files\Java\jdk-24.0.2'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
& "$env:ANDROID_HOME\emulator\emulator.exe" -list-avds
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Medium_Phone_API_36.0
```

Replace the AVD name if needed. Leave the emulator running, and in a second terminal at the repository root start Metro with `npm start`. In a third terminal, use the same environment variables and build the debug app:

```powershell
pwsh -NoProfile -File .\scripts\merge-festivals.ps1
Push-Location .\android
.\gradlew.bat :app:assembleDebug
Pop-Location
```

Once the emulator is booted and the build succeeds, choose its serial from `adb devices` and install and launch the app:

```powershell
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
& $adb devices
$serial = 'emulator-5554' # Replace with the emulator serial shown above.
& $adb -s $serial reverse tcp:8081 tcp:8081
& $adb -s $serial install -r .\android\app\build\outputs\apk\debug\app-debug.apk
& $adb -s $serial shell am start -n com.telugufestivalreminderclean/.MainActivity
```

Leave Metro running while using the debug app. `install -r` preserves existing app data; if installation fails because of signing differences, resolve that explicitly rather than uninstalling the app automatically.

### Adding Telugu calendar data

The `extract-telugu-calendar` skill guides image transcription and review. For a reviewed month JSON containing one entry per day, run:

```powershell
pwsh -NoProfile -File .\scripts\import-festival-month.ps1 -MonthFile <path-to-reviewed-json> -Year <year> -Month <month>
pwsh -NoProfile -File .\scripts\merge-festivals.ps1
```

The import script checks the month's dates and rejects overlaps rather than overwriting existing entries. It does not perform OCR; the image must first be transcribed and reviewed. Add a `.gitignore` exception when creating a new yearly file. The merged `assets/festivals.json` is generated and Git-ignored.

English translations are maintained in `assets/en_festivals<year>.json` with the same source fields and an ISO date in parentheses. The 2027 file also includes 25–31 December 2026. Match translations to the Telugu records by ISO date, preserve the festival order and count, and review names and tithis against the Telugu source. The merge script adds an `en` section to each translated Telugu record and rejects duplicate or unmatched dates. The Android build uses the same merge.

#### Android build with single-source JSON (widget sync)

`scripts/build-android.ps1` merges every `assets/te_festivals*.json` input into a single `assets/festivals.json`, copies that file into `android/app/src/main/assets/festivals.json`, and then runs Gradle so both the React Native bundle and the widget read the very same data.

```sh

## Planned enhancements

Note: these are design notes for future work — documented here so we can pick them up later.

1) Tokenize UI labels for localization

- Goal: make all visible labels (for example: the Telugu labels `తిథి`, `సం`, `పండుగలు`, `ఈ రోజు`, `రాబోయే పండుగలు`) configurable via a small i18n layer so the app can be extended to other languages easily.
- Proposal: replace hard-coded label strings with lookups (example keys):
	- `label.today` (e.g. `"ఈ రోజు:"`)
	- `label.thidi` (e.g. `"తిథి:"`)
	- `label.year` (e.g. `"సం:"`)
	- `label.festivals` (e.g. `"పండుగలు:"`)
	- `label.upcoming` (e.g. `"రాబోయే పండుగలు (2 రోజుల్లో):"`)
- Implementation note: add a small `locales/` folder (for example `locales/en-ZA.json`, `locales/te-IN.json`) and a tiny lookup helper; default to the current Telugu strings where keys are missing.

These two changes make the festival data and UI strings extensible without large structural changes. We can implement them incrementally:
- Step 1: implement the runtime loader that accepts a token and merges matching `assets/` files.
- Step 2: add a small i18n helper and replace hard-coded labels with keys.
- Step 3: update build scripts to copy the right assets for Android widget packaging.

We can pick these up after the current release is live.

Notes:
- The Gradle build also runs the copy step automatically via the `preBuild` hook.
- You can still use `npm run android` to install & run; for CI or manual builds prefer the script above.

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

## Widget screenshots

The following screenshots show how the home-screen widget appears on Android.

![Widget screenshot 1](assets/screenshot_1.jpg)

![Widget screenshot 2](assets/screenshot_2.jpg)
