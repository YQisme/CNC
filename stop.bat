@echo off
setlocal DisableDelayedExpansion
set "CNC_PROJECT_DIR=%~dp0"

rem Match the Vite entry point for this checkout, including Yarn's shim path.
powershell.exe -NoProfile -Command "$ErrorActionPreference = 'Stop'; $root = [regex]::Escape($env:CNC_PROJECT_DIR); $separator = '[\\/]+'; $pattern = '(?:^|[\s\x22])' + $root + 'node_modules' + $separator + '(?:\.bin' + $separator + '\.\.' + $separator + ')?vite' + $separator + 'bin' + $separator + 'vite\.js(?:$|[\s\x22])'; $servers = @(Get-CimInstance Win32_Process -Filter 'Name = ''node.exe''' | Where-Object { $_.CommandLine -match $pattern }); if ($servers.Count -eq 0) { Write-Host 'CNC dev server is not running.'; exit 0 }; foreach ($server in $servers) { Stop-Process -Id $server.ProcessId }; Write-Host 'CNC dev server stopped.'"
exit /b %errorlevel%
