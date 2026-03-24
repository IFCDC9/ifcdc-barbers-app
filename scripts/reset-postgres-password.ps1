# Reset PostgreSQL postgres user password to 'postgres' (run as Administrator)
# Use if you forgot your PostgreSQL password and need the app to connect.

$pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $pgService) {
    Write-Host "PostgreSQL service not found" -ForegroundColor Red
    exit 1
}

# Parse PathName - format: "C:\...\pg_ctl.exe" runservice -N "name" -D "C:\...\data"
$wmi = Get-WmiObject win32_service -Filter "name='$($pgService.Name)'"
$pathName = $wmi.PathName

# Extract data directory from -D "path"
$dataDir = $null
if ($pathName -match '-D\s+"([^"]+)"') {
    $dataDir = $Matches[1]
}

# Fallback: try standard PostgreSQL 18 path
if (-not $dataDir) {
    $dataDir = "C:\Program Files\PostgreSQL\18\data"
}
$pgPath = Split-Path $dataDir -Parent
$hbaPath = Join-Path $dataDir "pg_hba.conf"

if (-not (Test-Path $hbaPath)) {
    Write-Host "pg_hba.conf not found at $hbaPath" -ForegroundColor Red
    exit 1
}

Write-Host "Found PostgreSQL at $dataDir" -ForegroundColor Cyan
Write-Host "Stopping PostgreSQL..."
Stop-Service $pgService.Name -Force
Start-Sleep -Seconds 2

$hba = Get-Content $hbaPath -Raw
$hbaBackup = $hba -replace 'md5', 'trust' -replace 'scram-sha-256', 'trust'
Set-Content $hbaPath $hbaBackup -NoNewline

Write-Host "Starting PostgreSQL (trust auth)..."
Start-Service $pgService.Name
Start-Sleep -Seconds 3

$psql = Join-Path $pgPath "bin\psql.exe"
$env:PGPASSWORD = ""
& $psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"

Stop-Service $pgService.Name -Force
Start-Sleep -Seconds 2
Set-Content $hbaPath $hba -NoNewline
Start-Service $pgService.Name

Write-Host "Password reset to 'postgres'. You can now run npm run db:push" -ForegroundColor Green
