<#
.SYNOPSIS
    Toggle Sidecar Aux Pane Enablement for agy-themer
#>
[CmdletBinding()]
param (
    [switch]$Enable,
    [switch]$Disable,
    [switch]$Status
)

$pluginDir = Split-Path -Parent $PSScriptRoot
$panelDir = Join-Path $pluginDir "sidecars\panel"
$jsonPath = Join-Path $panelDir "sidecar.json"
$disabledPath = Join-Path $panelDir "sidecar.json.disabled"
$configPath = Join-Path $pluginDir "themes\theme-config.json"

function Update-Config([bool]$state) {
    if (Test-Path $configPath) {
        try {
            $cfg = Get-Content $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
            $cfg.sidecarEnabled = $state
            $cfg | ConvertTo-Json -Depth 5 | Set-Content -Path $configPath -Encoding UTF8
        } catch { }
    }
}

if ($Status -or (-not $Enable -and -not $Disable)) {
    $isEnabled = Test-Path $jsonPath
    Write-Host "Sidecar Aux Pane Status: $(if ($isEnabled) { 'Enabled (开启)' } else { 'Disabled (已关闭)' })"
    exit 0
}

if ($Disable) {
    if (Test-Path $jsonPath) {
        Rename-Item -Path $jsonPath -NewName "sidecar.json.disabled" -Force
    }
    Update-Config $false
    Write-Host "[OK] 侧边栏常驻控制中心已关闭。重启后不会自动挂载侧边栏，您仍可在对话中随时输入 /theme 调参。" -ForegroundColor Yellow
}
elseif ($Enable) {
    if (Test-Path $disabledPath) {
        Rename-Item -Path $disabledPath -NewName "sidecar.json" -Force
    }
    Update-Config $true
    Write-Host "[OK] 侧边栏常驻控制中心已开启。点击 [美化控制中心](sidecar://agy-themer/panel/) 即可在侧边栏展开。" -ForegroundColor Green
}
