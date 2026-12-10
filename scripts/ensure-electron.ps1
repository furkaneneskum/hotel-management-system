$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $root 'node_modules\electron\dist\electron.exe'
$pathTxt = Join-Path $root 'node_modules\electron\path.txt'
function Write-ElectronPathFile {
  if (-not (Test-Path $exe)) { return }
  Set-Content -Path $pathTxt -Value 'electron.exe' -NoNewline -Encoding ascii
}
if (Test-Path $exe) {
  Write-ElectronPathFile
  exit 0
}

$install = Join-Path $root 'node_modules\electron\install.js'
if (Test-Path $install) {
  & node $install | Out-Null
}
if (Test-Path $exe) { exit 0 }

$zip = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'electron\Cache') -Recurse -Filter 'electron-v*-win32-x64.zip' -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1
if (-not $zip) { exit 1 }

$dist = Join-Path $root 'node_modules\electron\dist'
New-Item -ItemType Directory -Force -Path $dist | Out-Null
Expand-Archive -Path $zip.FullName -DestinationPath $dist -Force
if (Test-Path $exe) {
  Write-ElectronPathFile
  exit 0
}
exit 1