param([string]$Blender = "")
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $Blender) { $cmd=Get-Command blender -ErrorAction SilentlyContinue; if ($cmd) {$Blender=$cmd.Source} else {$Blender=(Get-ChildItem 'C:\Program Files\Blender Foundation' -Filter blender.exe -Recurse -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1).FullName} }
if (-not $Blender -or -not (Test-Path $Blender)) {throw 'Blender not found; specify -Blender with installed blender.exe path.'}
& $Blender --version; if ($LASTEXITCODE) {throw 'Blender version failed'}
& $Blender -b --python-exit-code 1 --python ../build_assets.py; if ($LASTEXITCODE) {throw 'DESIGN-01 baseline failed'}
& $Blender -b --python-exit-code 1 --python build_blender.py; if ($LASTEXITCODE) {throw 'DESIGN-02 Blender failed'}
npm.cmd install --no-audit --no-fund; if ($LASTEXITCODE) {throw 'npm install failed'}
npx.cmd playwright install chromium; if ($LASTEXITCODE) {throw 'Playwright install failed'}
node verify.mjs glb; if ($LASTEXITCODE) {throw 'Direct GLB check failed'}
node verify.mjs blender-output; if ($LASTEXITCODE) {throw 'Blender GLB check failed'}
