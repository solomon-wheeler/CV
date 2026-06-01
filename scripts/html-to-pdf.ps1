param(
  [string]$InputHtml = "solomon_wheeler_cv.html",
  [string]$OutputPdf = "Solomon Wheeler CV.pdf"
)

$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$InputPath = Resolve-Path (Join-Path $RepoRoot $InputHtml)
$OutputPath = Join-Path $RepoRoot $OutputPdf

$BrowserCandidates = @(
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)

$Browsers = $BrowserCandidates | Where-Object { Test-Path $_ }
if (-not $Browsers) {
  throw "Could not find Microsoft Edge or Google Chrome. Install one of them, then rerun this script."
}

$FileUri = ([System.Uri]$InputPath.Path).AbsoluteUri

$LastError = $null
foreach ($Browser in $Browsers) {
  $UserDataDir = Join-Path $env:TEMP ("cv-pdf-export-" + [System.Guid]::NewGuid().ToString("N"))
  $TempPdf = Join-Path $env:TEMP ("cv-pdf-export-" + [System.Guid]::NewGuid().ToString("N") + ".pdf")
  $BrowserArgs = @(
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--allow-file-access-from-files",
    "--user-data-dir=$UserDataDir",
    "--no-pdf-header-footer",
    "--print-to-pdf=$TempPdf",
    $FileUri
  )

  try {
    $Process = Start-Process -FilePath $Browser -ArgumentList $BrowserArgs -Wait -PassThru -WindowStyle Hidden
    if ($Process.ExitCode -eq 0 -and (Test-Path $TempPdf)) {
      Move-Item -LiteralPath $TempPdf -Destination $OutputPath -Force
      Write-Host "PDF written to $OutputPath"
      exit 0
    }

    $LastError = "$Browser exited with code $($Process.ExitCode)."
  } finally {
    if (Test-Path $TempPdf) {
      Remove-Item -LiteralPath $TempPdf -Force
    }
    if (Test-Path $UserDataDir) {
      Remove-Item -LiteralPath $UserDataDir -Recurse -Force
    }
  }
}

throw "PDF export failed. Last attempt: $LastError"
