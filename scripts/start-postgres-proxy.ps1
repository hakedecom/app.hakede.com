$repoRoot = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $repoRoot '.local\logs'
$outLog = Join-Path $logDir 'postgres-proxy.out.log'
$errLog = Join-Path $logDir 'postgres-proxy.err.log'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$existing = Get-CimInstance Win32_Process |
  Where-Object {
    $_.Name -eq 'node.exe' -and $_.CommandLine -like '*scripts\\postgres-proxy.mjs*'
  }

if ($existing) {
  exit 0
}

$cmdPath = Join-Path $repoRoot 'scripts\start-postgres-proxy.cmd'

Start-Process `
  -FilePath $cmdPath `
  -WorkingDirectory $repoRoot `
  -WindowStyle Hidden `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog
