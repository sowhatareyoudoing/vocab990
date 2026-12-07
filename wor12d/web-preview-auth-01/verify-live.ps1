# Run only on your own dedicated Worker, after verifying Workers Free and deploying dummy files.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
$paths = Get-Content -Raw (Join-Path $PSScriptRoot 'inventory.json') | ConvertFrom-Json
$origin = 'https://wor12d-preview.yoosj07.workers.dev'
$base = '/wor12d-web-preview-02/'
$marker = 'WOR12D-AUTH-DUMMY-ONLY-01'
$secret = Read-Host 'Worker password (never sent to chat)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
if ($plain -cnotmatch '^[A-Za-z0-9_-]{43,128}$') { throw 'Password format invalid' }
$correct = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('owner:'+$plain))
$wrongPassword = 'B'*43
if ($plain -ceq $wrongPassword) { $wrongPassword = 'C'*43 }
$wrong = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes('owner:'+$wrongPassword))
$plain = $null
$handler = New-Object System.Net.Http.HttpClientHandler
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$client = New-Object System.Net.Http.HttpClient($handler)
$client.Timeout = [TimeSpan]::FromSeconds(20)
$count = 0
function Probe($path,$method,$token,$expected,$expectedMarker) {
  $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::new($method),[uri]($origin+$path))
  if ($token) { $request.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Basic',$token) }
  try {
    $response = $client.SendAsync($request).GetAwaiter().GetResult()
    try {
      $status = [int]$response.StatusCode
      $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
      if ($status -ne $expected -or ($method -eq 'HEAD' -and $body.Length -ne 0) -or ($expectedMarker -and $method -eq 'GET' -and !$body.Contains($marker)) -or (!$expectedMarker -and $body.Contains($marker))) { throw "FAIL $method $path status=$status expected=$expected" }
      if ($expectedMarker -and $method -eq 'GET') {
        $rel = ($path.Split('?')[0]).Substring($base.Length)
        if (!$rel) { $rel = 'index.html' }
        $local = [IO.File]::ReadAllText((Join-Path (Join-Path $PSScriptRoot 'public/wor12d-web-preview-02') $rel),[Text.Encoding]::UTF8)
        if ($body -cne $local) { throw "FAIL sentinel mismatch: $method $path" }
      }
      if (!$response.Headers.CacheControl -or !$response.Headers.CacheControl.NoStore) { throw "FAIL missing no-store: $method $path" }
      if ($expected -eq 401 -and !($response.Headers.WwwAuthenticate | Where-Object {$_.Scheme -eq 'Basic'})) { throw "FAIL challenge: $method $path" }
      $script:count++
    } finally { $response.Dispose() }
  } finally { $request.Dispose() }
}
try {
 foreach ($p in @($paths | ForEach-Object {$base+$_})+@($base)) { foreach ($q in @('','?probe=1')) { foreach ($m in @('GET','HEAD')) { Probe ($p+$q) $m $null 401 $false; Probe ($p+$q) $m $wrong 401 $false; Probe ($p+$q) $m $correct 200 $true } } }
 Probe '/' 'GET' $null 401 $false; Probe '/' 'GET' $wrong 401 $false; Probe '/' 'GET' $correct 302 $false
 Probe '/worker.mjs' 'GET' $correct 404 $false
 Write-Output "LIVE_DUMMY_PRIMARY_PASS $count responses; aliases/settings and iPhone still require manual verification."
} finally { $client.Dispose(); $handler.Dispose(); $correct=$null; $wrong=$null; $secret.Dispose() }
