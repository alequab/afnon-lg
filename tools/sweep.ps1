# Renders screens of the launcher at 1920x1080 in headless Edge, across languages, looks, dates and times of day,
# into ..\.tmp\sweep\ with an index.html contact sheet. The web counterpart of Afnon's pc-tests\render.ps1: one clock
# time hides most collisions, so sweep before calling a UI change done (DESIGN.md, "TV checks").
#
#   .\tools\sweep.ps1                                    # the day in detail: 3 looks x ar/arw/en x 2 dates x 8 times
#   .\tools\sweep.ps1 -Looks 0 -Langs en -Times 12:00
#   .\tools\sweep.ps1 -Screen day -Night                 # Today's prayers, night mode
#
# Langs: ar (Arabic, Eastern digits), arw (Arabic, Western digits), en. Times are the city's wall clock at -Zone
# (Cairo is +02:00 in winter, +03:00 in summer). Uses tools\serve.js on port 8720, started here if it isn't running.
param(
  [ValidateSet('daytimes', 'day', 'home', 'settings', 'apps')][string]$Screen = 'daytimes',
  [string[]]$Langs = @('ar', 'arw', 'en'),
  [int[]]$Looks = @(0, 1, 2),
  [string[]]$Dates = @('2026-12-21', '2027-06-21'),
  [string[]]$Times = @('04:30', '05:50', '09:00', '11:50', '14:00', '16:50', '19:00', '23:30'),
  [string]$Zone = '+02:00',
  [switch]$Night,
  [string]$Out = (Join-Path $PSScriptRoot '..\..\.tmp\sweep')
)
$ErrorActionPreference = 'Stop'

$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Neither Edge nor Chrome was found.' }

$Out = [IO.Path]::GetFullPath($Out)
$profileDir = Join-Path (Split-Path $Out) 'sweep-profile'
if (Test-Path $Out) { Remove-Item -Recurse -Force $Out }
if (Test-Path $profileDir) { Remove-Item -Recurse -Force $profileDir }
New-Item -ItemType Directory -Force $Out | Out-Null

$server = $null
$listening = Get-NetTCPConnection -LocalPort 8720 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  $server = Start-Process node -ArgumentList "`"$PSScriptRoot\serve.js`"" -PassThru -WindowStyle Hidden
  Start-Sleep -Milliseconds 800
}

if ($Screen -ne 'daytimes') { $Looks = @(0) }
$shots = @()
try {
  foreach ($lang in $Langs) {
    $locale = if ($lang -eq 'en') { 'en' } else { 'ar' }
    $digits = if ($lang -eq 'ar') { 'eastern' } else { 'western' }
    foreach ($look in $Looks) {
      foreach ($date in $Dates) {
        foreach ($time in $Times) {
          $at = [Uri]::EscapeDataString("${date}T${time}:00$Zone")
          $open = if ($Screen -eq 'home') { '' } else { "&open=$Screen" }
          $nightBit = if ($Night) { 1 } else { 0 }
          $url = "http://localhost:8720/?cityclock=1&locale=$locale&digits=$digits&look=$look&set=night:$nightBit&at=$at$open"
          $name = '{0}-{1}-look{2}-{3}-{4}.png' -f $Screen, $lang, $look, $date, ($time -replace ':', '')
          $file = Join-Path $Out $name
          # Edge reports "bytes written" on stderr, which Windows PowerShell would take as an error.
          $ErrorActionPreference = 'Continue'
          & $edge --headless=new --disable-gpu --hide-scrollbars --window-size=1920,1080 "--user-data-dir=$profileDir" `
            --virtual-time-budget=5000 "--screenshot=$file" $url 2>&1 | Out-Null
          $ErrorActionPreference = 'Stop'
          if (Test-Path $file) { $shots += $name } else { Write-Warning "no picture: $name" }
        }
      }
    }
  }
} finally {
  if ($server) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
  if (Test-Path $profileDir) { Remove-Item -Recurse -Force $profileDir -ErrorAction SilentlyContinue }
}

$cells = ($shots | ForEach-Object { "<figure><img src=`"$_`" loading=`"lazy`"><figcaption>$_</figcaption></figure>" }) -join "`n"
@"
<!doctype html><meta charset="utf-8"><title>sweep: $Screen</title>
<style>body{background:#222;color:#ccc;font:13px sans-serif;margin:12px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
figure{margin:0}img{width:100%;display:block;cursor:zoom-in}figcaption{padding:3px 0}</style>
<main>$cells</main>
<script>document.querySelectorAll('img').forEach(function(i){i.onclick=function(){open(i.src)}})</script>
"@ | Set-Content -Encoding utf8 (Join-Path $Out 'index.html')
Write-Host "$($shots.Count) pictures in $Out (index.html is the sheet)"
