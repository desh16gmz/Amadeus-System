@echo off
:: ============================================================
:: AMADEUS Expo Install Script — Windows
:: Installs Node.js (via winget), pnpm, Expo CLI
:: Run as Administrator for best results
:: ============================================================
echo.
echo  =============================================
echo    AMADEUS -- El Psy Kongroo
echo    Expo Setup Script (Windows)
echo  =============================================
echo.

:: --- Check Node.js ---
where node >nul 2>&1
if %ERRORLEVEL% == 0 (
    for /f "tokens=*" %%v in ('node -v') do echo [OK] Node.js %%v found
    goto :check_pnpm
)

echo [INSTALL] Node.js not found. Installing via winget...
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] winget install failed. Please install Node.js manually from https://nodejs.org
    echo         Then re-run this script.
    pause
    exit /b 1
)
echo [OK] Node.js installed. Please RESTART this terminal and re-run the script.
pause
exit /b 0

:check_pnpm
:: --- Check pnpm ---
where pnpm >nul 2>&1
if %ERRORLEVEL% == 0 (
    for /f "tokens=*" %%v in ('pnpm -v') do echo [OK] pnpm %%v found
    goto :install_expo
)
echo [INSTALL] Installing pnpm...
npm install -g pnpm@latest
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install pnpm.
    pause
    exit /b 1
)

:install_expo
:: --- Expo CLI ---
where expo >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [INSTALL] Installing Expo CLI...
    pnpm add -g expo-cli @expo/cli
)

:: --- Install workspace deps ---
echo [INSTALL] Installing workspace dependencies...
pnpm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] pnpm install failed.
    pause
    exit /b 1
)

:: --- EAS CLI ---
where eas >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [INSTALL] Installing EAS CLI (optional, for APK builds)...
    pnpm add -g eas-cli
)

echo.
echo  =============================================
echo    Setup complete!
echo  =============================================
echo.
echo  Run the Expo app:
echo    pnpm --filter @workspace/amadeus run dev
echo.
echo  Or navigate to the app folder:
echo    cd artifacts\amadeus
echo    npx expo start
echo.
echo  Scan the QR code with Expo Go on your phone.
echo.
echo  El Psy Kongroo.
echo.
pause
