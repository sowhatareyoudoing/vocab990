param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path $PSScriptRoot
$app = Join-Path $root 'wor12d/alpha07-review-candidate-01'
$zip = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $zip) { throw "Destination exists: $zip" }
if (git -C $root status --porcelain) { throw 'Commit the candidate before packaging.' }
$temp = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
$package = New-Item -ItemType Directory -Path (Join-Path $temp 'package')
git -C $root archive -o "$temp/source.zip" c5e13290c025097d68c01f1aff37ba4757b3cd16 wor12d/design
Expand-Archive "$temp/source.zip" "$temp/source"
$design = "$temp/source/wor12d/design/alpha06-voxel-prototype"
node "$design/refine-build-v3.mjs"
Push-Location $app
try {
  node ../arch-01/node_modules/vite/bin/vite.js build
  Copy-Item dist "$package/dist" -Recurse
  $manifest = "$package/dist/manifest.webmanifest"
  if (Test-Path $manifest) { Remove-Item -LiteralPath $manifest }
  $model = "$package/dist/models/candidate-research-l1-v3.glb"
  Copy-Item "$design/out/refine-v3/research-l1-v3.glb" $model
  if ((Get-FileHash $model).Hash -ne 'daa4cb23bcb2d3fcd965e704aa29cc04df022b153b3ddfae709bcf606bf5af2e') { throw 'V3 digest' }
  Copy-Item "$design/out/refine-v3/source-v3.json" "$package/dist/V3-source.json"
  Copy-Item THIRD-PARTY-NOTICES.txt "$package/dist/"
  Copy-Item start-server.mjs,launch-review.ps1,server.mjs,README.md,THIRD-PARTY-NOTICES.txt,START-WOR12D.cmd $package
  Copy-Item "$root/WOR12D.md" $package
  git rev-parse HEAD | Set-Content "$package/COMMIT.txt" -Encoding ascii
  Copy-Item "$package/COMMIT.txt" "$package/dist/build.txt"
  $runtime = New-Item -ItemType Directory -Path "$package/runtime"
  $node = (Get-Command node.exe).Source
  if ((& $node -p "process.version + '/' + process.arch") -ne 'v22.16.0/x64') { throw 'Windows Node 22.16.0 x64 required' }
  Copy-Item $node "$runtime/node.exe"
  Copy-Item NODE-LICENSE.txt "$runtime/LICENSE.txt"
  $sums = foreach ($file in (Get-ChildItem $package -File -Recurse | Sort-Object FullName)) {
    (Get-FileHash $file).Hash.ToLower() + '  ' + [IO.Path]::GetRelativePath($package.FullName,$file.FullName).Replace('\','/')
  }
  $sums | Set-Content "$package/SHA256SUMS.txt" -Encoding ascii
  Compress-Archive "$package/*" $zip
} finally { Pop-Location }
