# Downloads Saheeh International's English translation of the Quran into app\quran\, for the dim screen's verses in
# English and Indonesian. It comes from https://tanzil.net/trans/, whose terms allow it "for non-commercial purposes
# only", so it is not committed to this repo. Without it the verses show in Arabic only.
#   powershell -ExecutionPolicy Bypass -File tools\fetch-translation.ps1
$ErrorActionPreference = 'Stop'
$dir = Join-Path (Split-Path $PSScriptRoot -Parent) 'app\quran'
$dest = Join-Path $dir 'en.sahih.txt'
if (Test-Path $dest) { "The translation is in $dest"; return }
$part = "$dest.part"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
# Every ayah on its own line (surah|ayah|text), as quran-simple.txt has them, or it would show beside the wrong verse.
function Get-Places($file) {
  [IO.File]::ReadAllLines($file) | Where-Object { $_ -match '^\d+\|\d+\|.' } | ForEach-Object { ($_ -split '\|')[0..1] -join '|' }
}
try {
  Invoke-WebRequest 'https://tanzil.net/trans/en.sahih' -OutFile $part -UseBasicParsing
  $have = @(Get-Places $part)
  if ($have.Count -ne 6236 -or ($have -join ',') -ne (@(Get-Places (Join-Path $dir 'quran-simple.txt')) -join ',')) {
    throw 'tanzil.net sent something other than the 6236 verses; nothing saved.'
  }
  Move-Item $part $dest
} finally {
  # A download cut short must not stay in app\, where a release would pack it.
  if (Test-Path $part) { Remove-Item $part }
}
"The translation is in $dest"
