@echo off
rem Double-click or run "export.cmd --guild <id>". Sets up a private Python environment the first time.
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Setting up Python environment...
  py -3 -m venv .venv 2>nul || python -m venv .venv || (echo Python 3.10+ is required: https://www.python.org/downloads/ & pause & exit /b 1)
  ".venv\Scripts\python.exe" -m pip install -q -r requirements.txt || (pause & exit /b 1)
)
if not exist ".env" (
  echo No .env file yet. Copy .env.example to .env and paste your bot token in. See README.md.
  pause & exit /b 1
)
".venv\Scripts\python.exe" export.py %*
if "%~1"=="" pause
