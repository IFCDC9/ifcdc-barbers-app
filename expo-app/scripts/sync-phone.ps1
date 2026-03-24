# Sync phone for IFCDC Barbers App
# Run this before opening the app on your phone

$ErrorActionPreference = "Continue"
$scriptDir = Split-Path -Parent $PSScriptRoot
$expoAppDir = $scriptDir

Write-Host "`n=== IFCDC Barbers - Phone Sync ===" -ForegroundColor Cyan

# 1. Check ADB devices
Write-Host "`n[1/4] Checking devices..." -ForegroundColor Yellow
$devices = adb devices 2>$null
$phoneMatch = $devices | Select-String "R5GL1201XRP\s+(device|unauthorized)"
$hasDevice = $devices -match "R5GL1201XRP"
$isUnauthorized = $devices -match "unauthorized"

if ($isUnauthorized) {
  Write-Host "   Phone found but UNAUTHORIZED." -ForegroundColor Red
  Write-Host "   -> On your Samsung: unlock the phone and tap 'Allow' on the USB debugging prompt." -ForegroundColor White
  Write-Host "   -> Then run this script again." -ForegroundColor White
  Write-Host ""
} elseif ($hasDevice -and ($devices -match "R5GL1201XRP\s+device")) {
  Write-Host "   Phone connected and authorized." -ForegroundColor Green
  adb -s R5GL1201XRP reverse tcp:8081 tcp:8081 2>$null
  adb -s R5GL1201XRP reverse tcp:5000 tcp:5000 2>$null
  Write-Host "   Port forwarding set (8081=Metro, 5000=API)." -ForegroundColor Green
} else {
  Write-Host "   No Samsung phone detected. Connect via USB and enable USB debugging." -ForegroundColor Yellow
  Write-Host "   Or use same WiFi + Expo Go QR code (no USB needed)." -ForegroundColor Yellow
}

# 2. Ensure Expo Go is installed
Write-Host "`n[2/4] App setup:" -ForegroundColor Yellow
Write-Host "   Install 'Expo Go' from Play Store if not installed." -ForegroundColor White
Write-Host "   The IFCDC app runs inside Expo Go (no separate APK)." -ForegroundColor White

# 3. Dependencies
Write-Host "`n[3/4] Dependencies..." -ForegroundColor Yellow
Set-Location $expoAppDir
npm install 2>$null | Out-Null
Write-Host "   Expo app: up to date." -ForegroundColor Green

$parent = Split-Path -Parent $expoAppDir
Set-Location $parent
npm install 2>$null | Out-Null
Write-Host "   Backend: up to date." -ForegroundColor Green

# 4. Summary
Write-Host "`n[4/4] Next steps:" -ForegroundColor Yellow
Write-Host "   1. Start backend:  cd IFCDC-BARBERS-APP; npm run dev" -ForegroundColor White
Write-Host "   2. Start app:      cd expo-app; npm run start:phone" -ForegroundColor White
Write-Host "   3. Scan QR code with Expo Go on your phone (same WiFi)" -ForegroundColor White
Write-Host ""
