# Clears stale ADB state (e.g. phantom emulator-5562) before Expo Android.
$adb = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $adb)) {
  Write-Host "adb not found at $adb" -ForegroundColor Red
  exit 1
}
Write-Host "Restarting ADB and disconnecting stale emulators..." -ForegroundColor Cyan
& $adb kill-server
Start-Sleep -Seconds 2
& $adb start-server | Out-Null
# Remove ghost device that blocks Expo (port 5562 refused)
& $adb disconnect emulator-5562 2>$null
Write-Host "Devices:" -ForegroundColor Cyan
& $adb devices -l
