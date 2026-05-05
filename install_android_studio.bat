@echo off
:: ============================================================
:: AMADEUS Kotlin Install Script — Windows
:: Sets up JDK 17, Android Studio, and builds the APK
:: Run as Administrator
:: ============================================================
echo.
echo  =============================================
echo    AMADEUS Kotlin Setup (Windows)
echo    JDK 17 + Android Studio + Gradle Build
echo  =============================================
echo.

:: --- Check Java 17+ ---
java -version 2>&1 | findstr /C:"17" /C:"18" /C:"19" /C:"20" /C:"21" >nul
if %ERRORLEVEL% == 0 (
    echo [OK] JDK 17+ detected
    goto :check_android_studio
)

echo [INSTALL] JDK 17 not found. Installing via winget...
winget install -e --id EclipseAdoptium.Temurin.17.JDK --accept-source-agreements --accept-package-agreements
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed. Download JDK 17 manually from:
    echo         https://adoptium.net/temurin/releases/?version=17
    pause
    exit /b 1
)
echo [OK] JDK 17 installed. Please RESTART this terminal and re-run.
pause
exit /b 0

:check_android_studio
:: --- Android Studio ---
if exist "%LOCALAPPDATA%\Programs\Android Studio\bin\studio64.exe" (
    echo [OK] Android Studio found
    goto :set_env
)
if exist "C:\Program Files\Android\Android Studio\bin\studio64.exe" (
    echo [OK] Android Studio found
    goto :set_env
)
echo [INSTALL] Android Studio not found. Installing via winget...
winget install -e --id Google.AndroidStudio --accept-source-agreements --accept-package-agreements
if %ERRORLEVEL% NEQ 0 (
    echo [WARN] winget install failed. Download from:
    echo        https://developer.android.com/studio
    echo        Install manually, then re-run this script.
    pause
)

:set_env
:: --- Set ANDROID_HOME ---
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%" (
    set "ANDROID_HOME=%APPDATA%\Android\Sdk"
)
echo [ENV] ANDROID_HOME=%ANDROID_HOME%
setx ANDROID_HOME "%ANDROID_HOME%" >nul
setx PATH "%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools" >nul

:: --- Build APK ---
if exist "amadeus-kotlin" (
    echo [BUILD] Building debug APK...
    cd amadeus-kotlin
    call gradlew.bat assembleDebug
    if %ERRORLEVEL% == 0 (
        echo [OK] APK built at: amadeus-kotlin\app\build\outputs\apk\debug\app-debug.apk
        echo.
        echo Install on your device via ADB:
        echo   adb install app\build\outputs\apk\debug\app-debug.apk
    ) else (
        echo [ERROR] Build failed. Open Android Studio and build manually.
        echo  1. File -^> Open -^> Select amadeus-kotlin folder
        echo  2. Wait for Gradle sync
        echo  3. Build -^> Make Project
    )
    cd ..
) else (
    echo [WARN] amadeus-kotlin\ not found. Unzip amadeus-kotlin.zip first.
)

echo.
echo  =============================================
echo    Setup complete!
echo  =============================================
echo.
echo  Open Android Studio and import amadeus-kotlin\
echo  Or use the generated APK directly.
echo.
echo  El Psy Kongroo.
echo.
pause
