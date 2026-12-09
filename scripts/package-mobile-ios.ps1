param([Parameter(Mandatory)][string]$WindowsPackage,[Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path $PSScriptRoot
$package = (Resolve-Path $WindowsPackage).Path
$zip = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $zip) { throw "Destination exists: $zip" }
$head = (git -C $root rev-parse HEAD).Trim()
if ((Get-Content "$package/COMMIT.txt" -Raw).Trim() -ne $head) { throw 'Package commit mismatch' }
foreach ($line in Get-Content "$package/SHA256SUMS.txt") {
  $hash,$name = $line -split '  ',2
  if ($name -match '^dist/' -and (Get-FileHash -LiteralPath (Join-Path $package $name)).Hash -ne $hash) { throw $name }
}
$temp = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
Push-Location $temp
try {
  Copy-Item "$root/wor12d/alpha-01c/package.json","$root/wor12d/alpha-01c/package-lock.json" .
  npm.cmd ci --ignore-scripts --no-audit --no-fund
  $dist = New-Item -ItemType Directory dist
  Copy-Item "$package/dist/assets","$package/dist/models" $dist -Recurse
  Copy-Item "$package/dist/THIRD-PARTY-NOTICES.txt","$package/dist/V3-source.json" $dist
  $html = (Get-Content "$package/dist/manual.html" -Raw).Replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src ''self''; script-src ''self''; style-src ''self'' ''unsafe-inline''; img-src ''self'' blob: data:; connect-src ''self'' blob:; object-src ''none''; base-uri ''none''">')
  if (!$html.Contains('Content-Security-Policy')) { throw 'missing iOS content policy' }
  [IO.File]::WriteAllText("$dist/index.html",$html)
  '{"appId":"com.gongbuowl.wor12d.mobilereview","appName":"WOR12D Review","webDir":"dist","server":{"hostname":"review.wor12d.invalid","iosScheme":"capacitor"},"ios":{"contentInset":"automatic"}}' | Set-Content -Encoding ascii capacitor.config.json
  node node_modules/@capacitor/cli/bin/capacitor add ios --packagemanager SPM
  if (!(Test-Path ios/App/App.xcodeproj/project.pbxproj)) { throw 'Xcode project missing' }
  Copy-Item "$package/COMMIT.txt","$root/WOR12D.md" .
  # Preserve local Swift package sources referenced by the generated project.
  $stage = New-Item -ItemType Directory candidate
  Copy-Item ios,capacitor.config.json,COMMIT.txt,WOR12D.md $stage -Recurse
  $deps = New-Item -ItemType Directory "$stage/node_modules/@capacitor" -Force
  Copy-Item node_modules/@capacitor/ios $deps -Recurse
  Compress-Archive "$stage/*" $zip
} finally { Pop-Location }
