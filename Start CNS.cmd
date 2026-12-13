@echo off
setlocal
cd /d "%~dp0"
set "runtime=node.exe"
if exist "C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe" set "runtime=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if /i "%~1"=="--check" (
  "%runtime%" --version
  exit /b
)
curl.exe --silent --fail --max-time 2 http://127.0.0.1:4187/arena/plans.mjs | findstr /c:"export const plans" >nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:4187/"
  exit /b
)
echo Open http://127.0.0.1:4187/ in your browser and keep this window open.
"%runtime%" serve.mjs
pause
