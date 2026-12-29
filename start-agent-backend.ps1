param(
  [int]$Port = 8787,
  [string]$BindHost = "127.0.0.1",
  [switch]$SkipInstall,
  [switch]$Reload
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = [System.IO.Path]::GetFullPath($PSScriptRoot)
$BackendDir = Join-Path $RootDir "agent-backend"
$VenvDir = Join-Path $BackendDir ".venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
$ReqFile = Join-Path $BackendDir "requirements.txt"
$EnvExample = Join-Path $BackendDir ".env.example"
$EnvFile = Join-Path $BackendDir ".env"

if (-not (Test-Path $BackendDir)) {
  Write-Host "[ERROR] Не найдена папка agent-backend: $BackendDir" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "=== CRM Laconio — Antigravity AI Studio Backend ===" -ForegroundColor Cyan

# 0. Refresh PATH from Machine + User Registry so freshly installed Python/uv works immediately
$MachinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
$UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($MachinePath -or $UserPath) {
  $env:Path = "$UserPath;$MachinePath"
}

# 1. Detect uv or real Python 3 (skipping Microsoft Store WindowsApps stubs)
$UvCmd = Get-Command uv -ErrorAction SilentlyContinue
$PythonCmd = $null
$PythonArgs = @()

if ($null -eq $UvCmd) {
  $PyLauncher = Get-Command py -ErrorAction SilentlyContinue
  if ($null -ne $PyLauncher) {
    $verTest = & $PyLauncher.Source -3 --version 2>&1
    if ($LASTEXITCODE -eq 0) {
      $PythonCmd = $PyLauncher.Source
      $PythonArgs = @("-3")
    }
  }
  if ($null -eq $PythonCmd) {
    foreach ($candidate in @("python", "python3")) {
      $matches = Get-Command $candidate -All -ErrorAction SilentlyContinue | Where-Object {
        $_.Source -and ($_.Source -notmatch '\\Microsoft\\WindowsApps\\')
      }
      if ($matches) {
        $PythonCmd = ($matches | Select-Object -First 1).Source
        break
      }
    }
  }
  if ($null -eq $PythonCmd) {
    $dirPatterns = @(
      "$env:LOCALAPPDATA\Python\pythoncore-*\python.exe",
      "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe",
      "C:\Python*\python.exe",
      "C:\Program Files\Python*\python.exe"
    )
    foreach ($pat in $dirPatterns) {
      $hit = Get-Item $pat -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
      if ($hit) {
        $PythonCmd = $hit.FullName
        break
      }
    }
  }
}

if (($null -eq $UvCmd) -and ($null -eq $PythonCmd)) {
  Write-Host "[ERROR] Python 3 или uv не найдены в PATH." -ForegroundColor Red
  Write-Host "Установите Python 3.11+ (https://www.python.org/downloads/) или uv (https://docs.astral.sh/uv/) и перезапустите скрипт." -ForegroundColor Yellow
  exit 1
}

# 2. Ensure virtual environment
if (-not (Test-Path $VenvPython)) {
  Write-Host "[1/4] Создаю виртуальное окружение в agent-backend\.venv ..." -ForegroundColor Gray
  if ($null -ne $UvCmd) {
    & $UvCmd.Source venv $VenvDir
  } else {
    & $PythonCmd @PythonArgs -m venv $VenvDir
  }
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $VenvPython)) {
    Write-Host "[ERROR] Не удалось создать виртуальное окружение." -ForegroundColor Red
    exit 1
  }
} else {
  Write-Host "[1/4] Виртуальное окружение найдено: agent-backend\.venv" -ForegroundColor Gray
}

# 3. Install dependencies
if (-not $SkipInstall) {
  Write-Host "[2/4] Устанавливаю зависимости из agent-backend\requirements.txt ..." -ForegroundColor Gray
  if ($null -ne $UvCmd) {
    & $UvCmd.Source pip install --python $VenvPython -r $ReqFile
  } else {
    & $VenvPython -m pip install --upgrade pip
    & $VenvPython -m pip install -r $ReqFile
  }
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Ошибка установки зависимостей requirements.txt." -ForegroundColor Red
    exit 1
  }

  # Best-effort install of google-antigravity SDK (non-fatal if index doesn't provide it yet)
  Write-Host "[2/4] Проверяю наличие google-antigravity SDK ..." -ForegroundColor Gray
  & $VenvPython -c "import google.antigravity" 2>$null
  if ($LASTEXITCODE -ne 0) {
    if ($null -ne $UvCmd) {
      & $UvCmd.Source pip install --python $VenvPython google-antigravity 2>$null
    } else {
      & $VenvPython -m pip install google-antigravity 2>$null
    }
    if ($LASTEXITCODE -eq 0) {
      Write-Host "      google-antigravity SDK установлен успешно." -ForegroundColor Green
    } else {
      Write-Host "      google-antigravity недоступен в текущем PyPI — будет использован google-genai fallback." -ForegroundColor Yellow
    }
  } else {
    Write-Host "      google-antigravity SDK готов к работе." -ForegroundColor Green
  }
} else {
  Write-Host "[2/4] Пропуск установки зависимостей (-SkipInstall)." -ForegroundColor Gray
}

# 4. Ensure .env file and GEMINI_API_KEY
if (-not (Test-Path $EnvFile)) {
  if (Test-Path $EnvExample) {
    Copy-Item $EnvExample $EnvFile
    Write-Host "[3/4] Создан agent-backend\.env из .env.example." -ForegroundColor Green
  } else {
    Set-Content -Path $EnvFile -Value "GEMINI_API_KEY=" -Encoding UTF8
  }
} else {
  Write-Host "[3/4] Конфигурация найдена: agent-backend\.env" -ForegroundColor Gray
}

$ConfiguredKey = $env:GEMINI_API_KEY
if ([string]::IsNullOrWhiteSpace($ConfiguredKey) -and (Test-Path $EnvFile)) {
  $envLines = Get-Content $EnvFile -Encoding UTF8
  foreach ($line in $envLines) {
    if ($line -match '^\s*GEMINI_API_KEY\s*=\s*(.+)\s*$') {
      $val = $Matches[1].Trim().Trim('"').Trim("'")
      if (-not [string]::IsNullOrWhiteSpace($val)) {
        $ConfiguredKey = $val
      }
      break
    }
  }
}

if ([string]::IsNullOrWhiteSpace($ConfiguredKey)) {
  Write-Host ""
  Write-Host "GEMINI_API_KEY не задан." -ForegroundColor Yellow
  Write-Host "Получить ключ можно в Google AI Studio: https://aistudio.google.com/app/api-keys" -ForegroundColor Cyan
  Write-Host "(Можно оставить пустым и ввести ключ позже в настройках ИИ внутри CRM.)" -ForegroundColor Gray
  $enteredKey = Read-Host "Введите GEMINI_API_KEY (или нажмите Enter чтобы пропустить)"
  if (-not [string]::IsNullOrWhiteSpace($enteredKey)) {
    $enteredKey = $enteredKey.Trim()
    $env:GEMINI_API_KEY = $enteredKey
    $content = Get-Content $EnvFile -Raw -Encoding UTF8
    if ($content -match '(?m)^\s*GEMINI_API_KEY\s*=.*$') {
      $content = [regex]::Replace($content, '(?m)^\s*GEMINI_API_KEY\s*=.*$', "GEMINI_API_KEY=$enteredKey")
    } else {
      $content = $content.TrimEnd() + "`r`nGEMINI_API_KEY=$enteredKey`r`n"
    }
    Set-Content -Path $EnvFile -Value $content -Encoding UTF8
    Write-Host "Ключ сохранён в agent-backend\.env." -ForegroundColor Green
  }
}

# 5. Launch Uvicorn
Write-Host ""
Write-Host "[4/4] Запускаю Antigravity AI Backend на http://$($BindHost):$Port ..." -ForegroundColor Cyan
Write-Host "      Health check: http://$($BindHost):$Port/api/ai/health" -ForegroundColor Gray
Write-Host "      Нажмите Ctrl+C для остановки." -ForegroundColor Gray
Write-Host ""

$env:HOST = $BindHost
$env:PORT = "$Port"
if ([string]::IsNullOrWhiteSpace($env:AGENT_MODE)) {
  $env:AGENT_MODE = "local"
}

$UvicornArgs = @("-m", "uvicorn", "server:app", "--host", $BindHost, "--port", "$Port")
if ($Reload) {
  $UvicornArgs += "--reload"
}

Push-Location $BackendDir
try {
  & $VenvPython @UvicornArgs
} finally {
  Pop-Location
}
