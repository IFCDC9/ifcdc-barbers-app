# Run npx expo run:android - fixes emulator-5562 by resetting ADB first
$sdk = "C:\Users\ifcdc\AppData\Local\Android\Sdk"
$env:ANDROID_HOME = $sdk
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:GRADLE_USER_HOME = "C:\Users\ifcdc\.gradle"  # Avoid OneDrive sync conflicts
$env:Path = "$sdk\platform-tools;$sdk\emulator;$env:JAVA_HOME\bin;" + $env:Path

& "$sdk\platform-tools\adb.exe" kill-server 2>$null
Start-Sleep -Seconds 2
& "$sdk\platform-tools\adb.exe" start-server | Out-Null
Start-Sleep -Seconds 2
& "$sdk\platform-tools\adb.exe" disconnect emulator-5562 2>$null

Set-Location $PSScriptRoot
npx expo run:android --port 8083
