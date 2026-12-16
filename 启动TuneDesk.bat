@echo off
setlocal
cd /d "%~dp0"

set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON_BIN=%~dp0node_modules\electron\dist\electron.exe"
set "MAIN_ENTRY=%~dp0dist\main.js"

if not exist "%ELECTRON_BIN%" (
  echo [TuneDesk] Electron runtime not found. Please install dependencies first.
  pause
  exit /b 1
)

if not exist "%MAIN_ENTRY%" (
  echo [TuneDesk] First run: building dist...
  call npm run build
  if errorlevel 1 (
    echo [TuneDesk] Build failed. Check errors above.
    pause
    exit /b 1
  )
)

set "NODE_ENV=production"
if exist "%~dp0TuneDesk.lnk" (
  explorer.exe "%~dp0TuneDesk.lnk"
) else (
  start "" /D "%APP_DIR%" "%ELECTRON_BIN%" . -dt
)
endlocal
exit /b 0
