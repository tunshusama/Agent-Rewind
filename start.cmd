@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set PYTHONUTF8=1
where py >nul 2>nul
if errorlevel 1 (
  python -B launch.py
) else (
  py -3 -B launch.py
)
if errorlevel 1 pause
