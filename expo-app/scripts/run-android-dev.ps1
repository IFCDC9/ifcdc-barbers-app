# Run app on connected Android device - use short path to avoid 260 char limit
# Requires: USB debugging enabled, device authorized
$ErrorActionPreference = "Stop"
$expoAppDir = Split-Path -Parent $PSScriptRoot
$projectRoot = Split-Path -Parent $expoAppDir

# Ensure X: drive for short path (avoids Windows path length limit)
if (-not (Test-Path "X:\expo-app" 2>$null)) {
    subst X: $projectRoot
}

# Set device if multiple connected
$devices = adb devices | Select-String "device$" | Where-Object { $_ -notmatch "emulator" }
if (($devices | Measure-Object).Count -gt 1) {
    $serial = ($devices[0] -split "\s+")[1]
    $env:ANDROID_SERIAL = $serial
}

# Reverse port for Metro
adb reverse tcp:8081 tcp:8081 2>$null

# Build and run
Set-Location "X:\expo-app"
npx expo run:android --port 8081
