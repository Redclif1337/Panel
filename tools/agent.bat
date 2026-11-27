@echo off
title TABLO agent
cd /d "%~dp0"

echo ============================================
echo   TABLO agent - start
echo   Folder: %CD%
echo ============================================
echo.

set PYRUN=
py -3 --version >nul 2>&1
if not errorlevel 1 set PYRUN=py -3

if "%PYRUN%"=="" (
    python --version >nul 2>&1
    if not errorlevel 1 set PYRUN=python
)

if "%PYRUN%"=="" (
    echo [ERROR] Python not found.
    pause
    exit /b 1
)

echo [OK] Python found: %PYRUN%
echo Starting agent...
echo.
%PYRUN% "%~dp0..\py\agent.py"

echo.
echo ============================================
echo   Agent stopped.
echo ============================================
pause
