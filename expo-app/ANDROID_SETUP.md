# Android Development Setup for Expo

## What Was Configured

### 1. Android Studio & SDK
- **Android Studio**: Installed at `C:\Program Files\Android\Android Studio`
- **SDK**: `C:\Users\ifcdc\AppData\Local\Android\Sdk`
- **Components**: platform-tools, emulator, build-tools, platforms, system-images

### 2. Environment Variables (User-level, persistent)
| Variable | Value |
|----------|-------|
| ANDROID_HOME | C:\Users\ifcdc\AppData\Local\Android\Sdk |
| ANDROID_SDK_ROOT | C:\Users\ifcdc\AppData\Local\Android\Sdk |
| JAVA_HOME | C:\Program Files\Android\Android Studio\jbr |
| Path | + platform-tools, emulator, tools, jbr\bin |

### 3. AVD (Android Virtual Device)
- **Name**: Medium_Phone_API_36.1
- **Note**: This AVD spawns a phantom emulator-5562 that causes Expo to fail. See workaround below.

### 4. Project
- Ran `npx expo prebuild --platform android` to generate `android/` folder

---

## Commands to Start Emulator

```powershell
# Option 1: Direct command
C:\Users\ifcdc\AppData\Local\Android\Sdk\emulator\emulator.exe -avd Medium_Phone_API_36.1

# Option 2: If PATH is set
emulator -avd Medium_Phone_API_36.1

# Option 3: Via Android Studio
# Open Android Studio → Device Manager → Play button on the AVD
```

---

## Command to Run App on Emulator

**Known issue**: The emulator creates a phantom `emulator-5562` entry that breaks `npx expo run:android`. 

### Workaround A: Use Expo Go (recommended)
```powershell
# 1. Start emulator
emulator -avd Medium_Phone_API_36.1

# 2. Wait ~60s for boot, then start Expo
cd C:\Users\ifcdc\OneDrive\Desktop\IFCDC-BARBERS-APP\IFCDC-BARBERS-APP\expo-app
npx expo start
# Press 'a' in the terminal to open on Android emulator
```

### Workaround B: Disconnect phantom, then run
```powershell
cd C:\Users\ifcdc\OneDrive\Desktop\IFCDC-BARBERS-APP\IFCDC-BARBERS-APP\expo-app
adb kill-server
adb start-server
adb disconnect emulator-5562
# Immediately run (before 5562 reappears):
npx expo run:android
```

### Workaround C: Run via Android Studio
1. Open Android Studio
2. File → Open → select `expo-app/android` folder
3. Wait for Gradle sync
4. Run → Run 'app' (or green Play button)
5. Select the running emulator

---

## Scripts Created

- **android-setup.ps1** – Configures ANDROID_HOME, JAVA_HOME, PATH
- **run-android.ps1** – Attempts full run (emulator + expo run:android)

---

## Fixing the emulator-5562 Issue (Permanent)

The phantom emulator may be caused by:
1. **BlueStacks or other Android emulators** – Close them
2. **Corrupt AVD** – Create a new AVD in Android Studio:
   - Device Manager → Create Device → Pixel 6 → Next
   - Download a system image (API 34) → Next → Finish
   - Use the new AVD instead of Medium_Phone_API_36.1
3. **Expo bug** – Monitor https://github.com/expo/expo/issues for fixes
