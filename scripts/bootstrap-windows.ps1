#!/usr/bin/env pwsh
# Bootstrap a fresh Windows machine for the Alumni 2iE project.
# Run from an elevated PowerShell:
#   Set-ExecutionPolicy -Scope Process Bypass
#   .\scripts\bootstrap-windows.ps1

$ErrorActionPreference = 'Stop'

function Write-Step($msg) {
  Write-Host ""
  Write-Host "==> $msg" -ForegroundColor Green
}

function Test-Cmd($name) {
  return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

# --- 1. Node.js LTS -----------------------------------------------------------
Write-Step "Checking Node.js"
if (Test-Cmd node) {
  $nodeVersion = node --version
  Write-Host "Node.js already installed: $nodeVersion"
} else {
  Write-Host "Node.js not found - installing LTS via MSI"
  $nodeInstaller = Join-Path $env:TEMP 'node-lts-x64.msi'
  $nodeUrl = 'https://nodejs.org/dist/v20.18.0/node-v20.18.0-x64.msi'
  Write-Host "Downloading $nodeUrl"
  Invoke-WebRequest -Uri $nodeUrl -OutFile $nodeInstaller
  Write-Host "Running installer (silent)..."
  Start-Process -FilePath 'msiexec.exe' -ArgumentList @('/i', $nodeInstaller, '/qn', '/norestart') -Wait
  Remove-Item $nodeInstaller -Force -ErrorAction SilentlyContinue

  # Refresh PATH for the current session
  $env:Path = [System.Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path','User')

  if (-not (Test-Cmd node)) {
    Write-Warning "Node was installed but is not on PATH for this shell. Close & reopen PowerShell, then re-run this script."
    exit 1
  }
  Write-Host ("Node.js installed: " + (node --version))
}

# --- 2. pnpm via Corepack -----------------------------------------------------
Write-Step "Enabling pnpm 9 via Corepack"
corepack enable
corepack prepare pnpm@9.12.0 --activate
Write-Host ("pnpm: " + (pnpm --version))

# --- 3. Docker Desktop (optional) ---------------------------------------------
Write-Step "Checking Docker Desktop"
if (Test-Cmd docker) {
  Write-Host ("Docker already installed: " + (docker --version))
} else {
  $answer = Read-Host "Docker not found. Install Docker Desktop now? (Y/n)"
  if ($answer -ne 'n' -and $answer -ne 'N') {
    $dockerInstaller = Join-Path $env:TEMP 'DockerDesktopInstaller.exe'
    $dockerUrl = 'https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe'
    Write-Host "Downloading Docker Desktop..."
    Invoke-WebRequest -Uri $dockerUrl -OutFile $dockerInstaller
    Write-Host "Running installer (this may take a few minutes)..."
    Start-Process -FilePath $dockerInstaller -ArgumentList 'install', '--quiet', '--accept-license' -Wait
    Remove-Item $dockerInstaller -Force -ErrorAction SilentlyContinue
    Write-Host "Docker Desktop installed. Launch it from the Start Menu and wait for it to finish initializing before running 'pnpm docker:up'."
  } else {
    Write-Host "Skipping Docker. You can install it later from https://www.docker.com/products/docker-desktop/"
  }
}

# --- 4. Done ------------------------------------------------------------------
Write-Step "Bootstrap complete"
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Close & reopen PowerShell so the new PATH is picked up."
Write-Host "  2. cd $PWD"
Write-Host "  3. pnpm install"
Write-Host "  4. Copy-Item .env.example .env"
Write-Host "  5. pnpm docker:up        # needs Docker Desktop running"
Write-Host "  6. pnpm db:migrate"
Write-Host "  7. pnpm db:seed"
Write-Host "  8. pnpm dev"
Write-Host ""
Write-Host "Then open http://localhost:3000  (admin: admin@alumni-2ie.org / ChangeMe!Now2026)"
