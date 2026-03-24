# Run Expo app on Android emulator
# Fixes stale emulator-5562 issue by resetting ADB first

$sdk = "C:\Users\ifcdc\AppData\Local\Android\Sdk"
$env:ANDROID_HOME = $sdk
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_SERIAL = "emulator-5554"  # Force single device, avoid phantom emulator-5562
$env:Path = "$sdk\platform-tools;$sdk\emulator;$env:JAVA_HOME\bin;" + $env:Path

# Reset ADB and disconnect phantom emulator-5562
Write-Host "Resetting ADB..." -ForegroundColor Cyan
& "$sdk\platform-tools\adb.exe" kill-server 2>$null
Start-Sleep -Seconds 2
& "$sdk\platform-tools\adb.exe" start-server | Out-Null
Start-Sleep -Seconds 2
& "$sdk\platform-tools\adb.exe" disconnect emulator-5562 2>$null
Start-Sleep -Seconds 1

# Check if emulator is running
$devices = & "$sdk\platform-tools\adb.exe" devices
if ($devices -notmatch "emulator-\d+\s+device") {
    Write-Host "Starting emulator..." -ForegroundColor Cyan
    Start-Process "$sdk\emulator\emulator.exe" -ArgumentList "-avd", "Medium_Phone_API_36.1" -WindowStyle Normal
    Write-Host "Waiting 60s for emulator to boot..." -ForegroundColor Yellow
    Start-Sleep -Seconds 60
}

Write-Host "Running Expo..." -ForegroundColor Cyan
npx expo run:android
