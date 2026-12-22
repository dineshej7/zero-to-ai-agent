@echo off
REM Starts the course website on this computer and opens it in your browser.
REM Keep this window open while you study. Close it (or press Ctrl+C) to stop.
cd /d "%~dp0site"
echo.
echo   Zero to AI Agent is running at  http://127.0.0.1:8040
echo   Keep this window open while you study. Close it to stop.
echo.
start "" "http://127.0.0.1:8040/"
where uv >nul 2>nul && (uv run --no-project python -m http.server 8040 --bind 127.0.0.1) || (python -m http.server 8040 --bind 127.0.0.1)
