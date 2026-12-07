<#
.SYNOPSIS
    Mount or sync agy-themer into Antigravity's local plugins directory.
#>
[CmdletBinding()]
param(
    [ValidateSet("Install", "Uninstall", "Status")]
    [string]$Action = "Install"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path $PSScriptRoot).Path
$PluginsDir = Join-Path $env:USERPROFILE ".gemini\config\plugins"
$TargetPath = Join-Path $PluginsDir "agy-themer"

function Sync-PluginFiles([string]$Source, [string]$Dest) {
    if (-not (Test-Path $Dest)) {
        New-Item -ItemType Directory -Path $Dest -Force | Out-Null
    }
    $excludeDirs = @(".git", ".integration", "node_modules")
    Get-ChildItem -Path $Source -Force | Where-Object { $excludeDirs -notcontains $_.Name } | ForEach-Object {
        $destItem = Join-Path $Dest $_.Name
        if ($_.PSIsContainer) {
            Copy-Item -Path $_.FullName -Destination $Dest -Recurse -Force
        } else {
            Copy-Item -Path $_.FullName -Destination $destItem -Force
        }
    }
    # Clean deprecated legacy files if present
    @(
        "scripts\theme-runtime.js",
        "themes\cutout_test.png",
        "themes\antigravity-acrylic-dark-backup.css"
    ) | ForEach-Object {
        $obsolete = Join-Path $Dest $_
        if (Test-Path $obsolete) { Remove-Item -Path $obsolete -Force -ErrorAction SilentlyContinue }
    }
}

if ($Action -eq "Status") {
    if (-not (Test-Path $TargetPath)) {
        Write-Host "[agy-themer] Not installed at: $TargetPath" -ForegroundColor Yellow
        exit 0
    }
    $item = Get-Item $TargetPath -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        Write-Host "[agy-themer] Linked (Junction): $TargetPath -> $($item.Target)" -ForegroundColor Green
    } else {
        Write-Host "[agy-themer] Installed as standalone directory: $TargetPath" -ForegroundColor Cyan
    }
    exit 0
}

if ($Action -eq "Uninstall") {
    if (-not (Test-Path $TargetPath)) {
        Write-Host "[agy-themer] Nothing to remove at: $TargetPath" -ForegroundColor Yellow
        exit 0
    }
    $item = Get-Item $TargetPath -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        cmd /c rmdir "`"$TargetPath`""
        Write-Host "[agy-themer] Junction removed: $TargetPath" -ForegroundColor Green
    } else {
        Write-Warning "Target is a standalone directory (not a junction). Remove manually if intended: $TargetPath"
    }
    exit 0
}

if (-not (Test-Path $PluginsDir)) {
    New-Item -ItemType Directory -Path $PluginsDir -Force | Out-Null
}

if (Test-Path $TargetPath) {
    $item = Get-Item $TargetPath -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        $existingTarget = ($item.Target | Select-Object -First 1)
        if ($existingTarget -eq $RepoRoot) {
            Write-Host "[agy-themer] Already linked: $TargetPath -> $RepoRoot" -ForegroundColor Green
            exit 0
        }
        cmd /c rmdir "`"$TargetPath`""
    } else {
        # Antigravity sidecar holds a handle on sidecars/panel while running; sync files in place if locked
        try {
            $probe = "${TargetPath}.probe"
            [IO.Directory]::Move($TargetPath, $probe)
            [IO.Directory]::Move($probe, $TargetPath)
            $backupPath = "${TargetPath}.bak." + (Get-Date -Format "yyyyMMddHHmmss")
            Move-Item -Path $TargetPath -Destination $backupPath -Force
            Write-Host "[agy-themer] Backed up existing directory to: $backupPath" -ForegroundColor Yellow
        } catch {
            Sync-PluginFiles -Source $RepoRoot -Dest $TargetPath
            Write-Host "[agy-themer] Target directory is currently in use by Antigravity sidecar; synced files in place at: $TargetPath" -ForegroundColor Cyan
            Write-Host "[agy-themer] Re-run Install-Plugin.ps1 while Antigravity is closed to switch to a live Junction." -ForegroundColor DarkGray
            exit 0
        }
    }
}

New-Item -ItemType Junction -Path $TargetPath -Target $RepoRoot | Out-Null
Write-Host "[agy-themer] Mounted successfully: $TargetPath -> $RepoRoot" -ForegroundColor Green
