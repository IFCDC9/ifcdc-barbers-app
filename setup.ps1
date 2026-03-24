# IFCDC Barbers App - Windows Setup Script
# Run: .\setup.ps1

Write-Host "IFCDC Barbers App - Setup" -ForegroundColor Cyan

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    if (Test-Path "IFCDC-BARBERS-APP\package.json") {
        Set-Location "IFCDC-BARBERS-APP"
        Write-Host "Changed to project directory" -ForegroundColor Yellow
    } else {
        Write-Host "Error: package.json not found. Run from project root." -ForegroundColor Red
        exit 1
    }
}

# Create .env if missing
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example" -ForegroundColor Green
}

# Start PostgreSQL if Docker available
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Write-Host "Starting PostgreSQL via Docker..." -ForegroundColor Cyan
    docker compose up -d 2>$null
    if ($LASTEXITCODE -ne 0) {
        docker-compose up -d 2>$null
    }
    if ($LASTEXITCODE -eq 0) {
        Write-Host "PostgreSQL started. Waiting 3s for init..." -ForegroundColor Green
        Start-Sleep -Seconds 3
    }
} else {
    Write-Host "Docker not found. Install PostgreSQL locally or use a cloud DB (Neon, Supabase)." -ForegroundColor Yellow
}

# Install dependencies
Write-Host "Installing npm dependencies..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { exit 1 }

# Push database schema
Write-Host "Creating database schema..." -ForegroundColor Cyan
npm run db:push 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Note: db:push failed - ensure PostgreSQL is running (docker-compose up -d)" -ForegroundColor Yellow
}

Write-Host "`nSetup complete. Run: npm run dev" -ForegroundColor Green
