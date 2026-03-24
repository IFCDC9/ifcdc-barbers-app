# Android + Expo Setup Script for Windows
# Run: .\android-setup.ps1

$ErrorActionPreference = "Stop"
$sdk = "C:\Users\ifcdc\AppData\Local\Android\Sdk"
$jbr = "C:\Program Files\Android\Android Studio\jbr"

# 1. Set environment variables (User-level, persists)
[Environment]::SetEnvironmentVariable("ANDROID_HOME", $sdk, "User")
[Environment]::SetEnvironmentVariable("ANDROID_SDK_ROOT", $sdk, "User")
[Environment]::SetEnvironmentVariable("JAVA_HOME", $jbr, "User")

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$addPaths = @("$sdk\platform-tools", "$sdk\emulator", "$sdk\tools", "$sdk\tools\bin", "$jbr\bin")
foreach ($p in $addPaths) {
    if (Test-Path $p) {
        if ($userPath -notlike "*$p*") { $userPath = "$userPath;$p" }
    }
}
[Environment]::SetEnvironmentVariable("Path", $userPath, "User")

# Current session
$env:ANDROID_HOME = $sdk
$env:JAVA_HOME = $jbr
$env:Path = "$sdk\platform-tools;$sdk\emulator;$jbr\bin;" + $env:Path

Write-Host "Environment configured" -ForegroundColor Green

# 2. Reset ADB (clears stale emulator references)
& "$sdk\platform-tools\adb.exe" kill-server 2>$null
Start-Sleep -Seconds 2
& "$sdk\platform-tools\adb.exe" start-server | Out-Null

Write-Host "ADB reset" -ForegroundColor Green
Write-Host "`nTo run the app:" -ForegroundColor Cyan
Write-Host "1. Start emulator: emulator -avd Medium_Phone_API_36.1"
Write-Host "2. Wait for boot (~60s), then: npx expo run:android"
Write-Host "`nOr run both: .\run-android.ps1" -ForegroundColor Yellow
