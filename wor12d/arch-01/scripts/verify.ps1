# Run from any directory: powershell -NoProfile -File .\scripts\verify.ps1
# Requires Git and supported Node/npm. Installs only project dependencies and test browsers.
[CmdletBinding()]
param([switch]$SkipBrowsers)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Invoke-Checked([string]$Exe, [string[]]$ArgsList) {
    & $Exe @ArgsList
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed (exit $LASTEXITCODE)" }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install supported Node.js first.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'npm.cmd not found.' }
Invoke-Checked node @('--version')
Invoke-Checked npm.cmd @('--version')
if (-not (Test-Path package-lock.json)) {
    Invoke-Checked npm.cmd @('install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund')
}
Invoke-Checked npm.cmd @('ci','--ignore-scripts','--no-audit','--no-fund')
Invoke-Checked npm.cmd @('test')
Invoke-Checked npm.cmd @('run','build')
$auditExit=0
& npm.cmd audit --audit-level=high
$auditExit=$LASTEXITCODE
if (-not $SkipBrowsers) {
    Invoke-Checked npx.cmd @('--no-install','playwright','install','chromium','webkit')
    $server=Start-Process -FilePath 'node' -ArgumentList @('node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort') -PassThru -NoNewWindow
    try {
        $ready=$false
        for($i=0;$i -lt 60;$i++){
            if($server.HasExited){throw 'Vite server exited.'}
            try { if((Invoke-WebRequest 'http://127.0.0.1:5173' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200){$ready=$true;break} } catch {}
            Start-Sleep -Seconds 1
        }
        if(-not $ready){throw 'Vite startup timeout.'}
        Invoke-Checked npm.cmd @('run','test:browser')
    } finally { if(-not $server.HasExited){Stop-Process -Id $server.Id -Force} }
} else { Write-Host 'Browser tests: NOT RUN (explicit skip)' }
if($auditExit -ne 0){throw "npm audit failed (exit $auditExit); review output."}
Write-Host 'Completed requested verification. Real iPhone and native iOS are NOT RUN.'
