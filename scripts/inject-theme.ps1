<#
.SYNOPSIS
    Antigravity Themer CDP Launcher (thin wrapper around node-themer-injector.mjs)
#>
[CmdletBinding()]
param (
    [string]$ThemePath,
    [switch]$Remove,
    [double]$LeftOpacity = -1,
    [double]$CenterOpacity = -1,
    [double]$RightOpacity = -1,
    [int]$AcrylicBlur = -1,
    [int]$WaitSeconds = 60
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

# Single-instance lock inside plugin directory
$lockDir = Join-Path $PSScriptRoot "..\.integration"
if (-not (Test-Path $lockDir)) { [void](New-Item -ItemType Directory -Path $lockDir -Force) }
$lockFile = Join-Path $lockDir "theme-inject.lock"
$logFile = Join-Path $lockDir "theme-inject.log"

if (Test-Path $lockFile) {
    $existingPid = Get-Content $lockFile -ErrorAction SilentlyContinue
    if ($existingPid -and ($existingPid -ne $PID.ToString()) -and (Get-Process -Id $existingPid -ErrorAction SilentlyContinue)) {
        Write-Host "[agy-themer] Another injector instance (PID: $existingPid) is already running. Skipping." -ForegroundColor Yellow
        exit 0
    }
}
[System.IO.File]::WriteAllText($lockFile, $PID.ToString())

function Write-Log([string]$msg, [string]$color = "Gray") {
    $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss.fff')] $msg"
    Write-Host $line -ForegroundColor $color
    Add-Content -Path $logFile -Value $line -Encoding UTF8 -ErrorAction SilentlyContinue
}

try {
    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    if (-not $nodeCmd) {
        Write-Log "[agy-themer] Node.js (>=20) is required on PATH." "Red"
        exit 1
    }

    $injector = Join-Path $PSScriptRoot "node-themer-injector.mjs"
    $argsList = @($injector)

    if ($Remove) {
        $argsList += "--remove"
    } else {
        $argsList += @("--apply", "--wait", "$WaitSeconds")
        if ($ThemePath) {
            $argsList += @("--theme", (Split-Path -Leaf $ThemePath))
        }
        if ($LeftOpacity -ge 0 -and $LeftOpacity -le 1) { $argsList += @("--left", "$LeftOpacity") }
        if ($CenterOpacity -ge 0 -and $CenterOpacity -le 1) { $argsList += @("--center", "$CenterOpacity") }
        if ($RightOpacity -ge 0 -and $RightOpacity -le 1) { $argsList += @("--right", "$RightOpacity") }
        if ($AcrylicBlur -ge 0 -and $AcrylicBlur -le 100) { $argsList += @("--blur", "$AcrylicBlur") }
    }

    & $nodeCmd.Source @argsList 2>&1 | ForEach-Object {
        $line = $_.ToString()
        Write-Log $line "Cyan"
    }

    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
finally {
    if (Test-Path $lockFile) {
        try { [System.IO.File]::Delete($lockFile) } catch {}
    }
}
