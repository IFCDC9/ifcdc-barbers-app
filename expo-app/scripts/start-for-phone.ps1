# Start Expo for phone - use with Expo Go app
# 1. Install "Expo Go" from Play Store on your phone
# 2. Ensure phone and PC are on same WiFi
# 3. Run this script, then scan the QR code with Expo Go
# 4. Start backend in another terminal: cd IFCDC-BARBERS-APP && npm run dev

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $PSScriptRoot
$projectRoot = Split-Path -Parent $scriptDir

# Get LAN IP for display
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | 
  Where-Object { $_.IPAddress -match '^192\.168\.' -and $_.InterfaceAlias -notmatch 'Loopback' } | 
  Select-Object -First 1).IPAddress
if (-not $lanIp) { $lanIp = "your-PC-IP" }

Write-Host "`n=== IFCDC Barbers App - Phone Setup ===" -ForegroundColor Cyan
Write-Host "1. Install 'Expo Go' from Play Store (if not installed)"
Write-Host "2. Connect phone and PC to the SAME WiFi"
Write-Host "3. Backend must be running: cd IFCDC-BARBERS-APP && npm run dev"
Write-Host "4. Scan the QR code below with Expo Go`n" -ForegroundColor Yellow

Set-Location $scriptDir

# Use port 8081, prefer tunnel if LAN fails
$useTunnel = $env:EXPO_USE_TUNNEL -eq "1"
if ($useTunnel) {
  npx expo start --tunnel
} else {
  npx expo start --port 8081
}
