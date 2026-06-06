@echo off
title AMADEUS Web — Local Launch
echo ================================================
echo   AMADEUS Web — Starting local dev server
echo   El Psy Kongroo.
echo ================================================

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found. Download from https://nodejs.org
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if %errorlevel% neq 0 (
    echo pnpm not found, installing...
    npm install -g pnpm
)

echo Installing dependencies...
cd /d "%~dp0"
pnpm install

echo Starting AMADEUS Web on http://localhost:5173 ...
cd artifacts\amadeus-web
set PORT=5173
set BASE_PATH=/
pnpm run dev

pause
