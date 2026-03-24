# Deterministic Expo Android run:
# - auto-select free Metro port (no interactive prompt)
# - wait for emulator-5554 to be online
# - disconnect ghost emulator-5562 to avoid Expo device probing delays

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$adb = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
if (-not (Test-Path $adb)) {
  Write-Host "adb not found: $adb" -ForegroundColor Red
  exit 1
}

# Ensure Java is available for Gradle.
if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\\java.exe"))) {
  $javaCmd = Get-Command java -ErrorAction SilentlyContinue
  if ($javaCmd -and $javaCmd.Source) {
    $javaBinDir = Split-Path -Parent $javaCmd.Source
    $env:JAVA_HOME = Split-Path -Parent $javaBinDir
  } else {
    $fallbackJava = "C:\Program Files\Android\Android Studio\jbr"
    if (Test-Path (Join-Path $fallbackJava "bin\\java.exe")) {
      $env:JAVA_HOME = $fallbackJava
    }
  }
}

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\\java.exe"))) {
  Write-Host "JAVA_HOME is not configured and java.exe could not be located." -ForegroundColor Red
  exit 1
}

if ($env:Path -notlike "*$($env:JAVA_HOME)\\bin*") {
  $env:Path = "$($env:JAVA_HOME)\bin;$($env:Path)"
}

# Force emulator-friendly ABI to avoid path-length failures on Windows.
$env:EXPO_ANDROID_ARCHITECTURES = 'x86_64'

& $adb kill-server | Out-Null
Start-Sleep -Seconds 2
& $adb start-server | Out-Null

# Remove ghost devices (best-effort)
try { & $adb disconnect emulator-5562 2>$null | Out-Null } catch { }
try { & $adb -s emulator-5562 emu kill | Out-Null } catch { }

Write-Host "Waiting for emulator-5554..." -ForegroundColor Cyan
$maxWaitSec = 90
$elapsed = 0
while ($elapsed -lt $maxWaitSec) {
  try {
    $state = (& $adb -s emulator-5554 get-state 2>&1 | Select-Object -First 1).ToString().Trim()
  } catch {
    $state = ""
  }
  if ($state -eq 'device') { break }
  Start-Sleep -Seconds 2
  $elapsed += 2
}

try {
  $state = (& $adb -s emulator-5554 get-state 2>&1 | Select-Object -First 1).ToString().Trim()
} catch {
  $state = ""
}
if ($state -ne 'device') {
  Write-Host "emulator-5554 not online (state: $state). Run emulator first." -ForegroundColor Red
  exit 1
}

function Test-PortFree([int]$port) {
  try {
    # Detect listeners on both IPv4 + IPv6.
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conn) { return $false }
    return $true
  } catch {
    return $false
  }
}

$primaryPort = $null
if ($env:EXPO_ANDROID_PORT) {
  try { $primaryPort = [int]$env:EXPO_ANDROID_PORT } catch { $primaryPort = $null }
}

$ports = @(
  $primaryPort,
  8081,
  8090,
  8091,
  8092,
  8093,
  8094,
  8095
) | Where-Object { $_ -ne $null -and $_ -gt 0 } | Select-Object -Unique

$selectedPort = $null
foreach ($p in $ports) {
  if (Test-PortFree $p) { $selectedPort = $p; break }
}

if (-not $selectedPort) {
  Write-Host "Could not find a free port for Metro." -ForegroundColor Red
  exit 1
}

Write-Host "Using Metro port: $selectedPort" -ForegroundColor Green

# Ensure adb reverse is set for the active emulator only.
try {
  & $adb -s emulator-5554 reverse "tcp:$selectedPort" "tcp:$selectedPort" | Out-Null
} catch {
  # Expo will retry; don't fail hard here.
}

Push-Location $projectRoot
try {
  # Avoid interactive port prompts by choosing a free port.
  $runRoot = $projectRoot
  if ($projectRoot.Length -gt 70) {
    $shortRoot = "C:\ifcdcapp\expo-app"
    $shortLinkParent = "C:\ifcdcapp"
    $shortLinkTarget = Split-Path -Parent $projectRoot
    if (-not (Test-Path $shortLinkParent)) {
      New-Item -ItemType Junction -Path $shortLinkParent -Target $shortLinkTarget | Out-Null
    }
    if (Test-Path $shortRoot) {
      $runRoot = $shortRoot
    }
  }
  Push-Location $runRoot
  try {
    npx expo run:android --port $selectedPort
  } finally {
    Pop-Location
  }
} finally {
  Pop-Location
}

