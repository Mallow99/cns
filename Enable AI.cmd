@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $key=Read-Host 'Paste your OpenAI API key here (hidden)' -AsSecureString; if (!$key.Length){exit 1}; $value=[Net.NetworkCredential]::new('', $key).Password.Trim(); if($value -notmatch '^sk-[a-zA-Z0-9_-]+$'){throw 'Invalid key format'}; [IO.File]::WriteAllText((Join-Path $PWD '.env.local'), 'OPENAI_API_KEY='+$value); Write-Host 'Saved to .env.local. Try Ask AI now.'"
pause

