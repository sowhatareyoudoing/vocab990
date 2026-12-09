@echo off
setlocal
pushd "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 is required.
  pause
  exit /b 1
)
echo WOR12D ALPHA07 - local internal review only.
echo Open http://127.0.0.1:18771/wor12d-alpha07-review/ in your Windows browser.
echo Close this window to stop the server.
node server.mjs
pause
