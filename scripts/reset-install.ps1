# Full reset and install for IFCDC Barbers App
# Run from IFCDC-BARBERS-APP folder

$ErrorActionPreference = "Continue"
$root = $PSScriptRoot | Split-Path -Parent

Write-Host "`n=== IFCDC Barbers - Full Reset & Install ===" -ForegroundColor Cyan

# Stop Node processes
Write-Host "`n[1/5] Stopping Node processes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Write-Host "   Done." -ForegroundColor Green

# Clean Expo app
Write-Host "`n[2/5] Cleaning Expo app..." -ForegroundColor Yellow
$expo = Join-Path $root "expo-app"
Remove-Item -Recurse -Force (Join-Path $expo "node_modules") -ErrorAction SilentlyContinue
Remove-Item (Join-Path $expo "package-lock.json") -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force (Join-Path $expo ".expo") -ErrorAction SilentlyContinue
Write-Host "   Done." -ForegroundColor Green

# Install Expo app
Write-Host "`n[3/5] Installing Expo app dependencies..." -ForegroundColor Yellow
Set-Location $expo
npm install
Write-Host "   Done." -ForegroundColor Green

# Clean Backend
Write-Host "`n[4/5] Cleaning backend..." -ForegroundColor Yellow
Remove-Item -Recurse -Force (Join-Path $root "node_modules") -ErrorAction SilentlyContinue
Remove-Item (Join-Path $root "package-lock.json") -ErrorAction SilentlyContinue
Write-Host "   Done." -ForegroundColor Green

# Install Backend
Write-Host "`n[5/5] Installing backend dependencies..." -ForegroundColor Yellow
Set-Location $root
npm install
Write-Host "   Done." -ForegroundColor Green

Write-Host "`n=== Reset complete. ===" -ForegroundColor Cyan
Write-Host "Start backend:  npm run dev" -ForegroundColor White
Write-Host "Start app:      cd expo-app; npm run start:phone" -ForegroundColor White
Write-Host ""
