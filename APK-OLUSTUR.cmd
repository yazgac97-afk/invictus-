@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title INVICTUS - Android APK olustur
cd /d "%~dp0"

echo.
echo  INVICTUS - Android APK olusturucu
echo  ---------------------------------
echo  Gerekenler: Node.js 20+ ve Android Studio (SDK + dahili Java ile).
echo.

where node >nul 2>&1 || (echo  [HATA] Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurun. & goto :fail)

rem --- Java: Android Studio'nun dahili JBR'i ---
if not defined JAVA_HOME (
  for %%D in ("%ProgramFiles%\Android\Android Studio\jbr" "%ProgramFiles%\Android\Android Studio\jre" "%LOCALAPPDATA%\Programs\Android Studio\jbr") do (
    if exist "%%~D\bin\java.exe" if not defined JAVA_HOME set "JAVA_HOME=%%~D"
  )
)
if not defined JAVA_HOME (echo  [HATA] Java bulunamadi. Android Studio'yu kurun ya da JAVA_HOME ayarlayin. & goto :fail)
echo  Java   : %JAVA_HOME%

rem --- Android SDK ---
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME (echo  [HATA] Android SDK bulunamadi. Android Studio'yu bir kez acip SDK kurulumunu tamamlayin. & goto :fail)
echo  SDK    : %ANDROID_HOME%
> "android\local.properties" echo sdk.dir=%ANDROID_HOME:\=\\%

echo.
echo  [1/4] Bagimliliklar kuruluyor (npm ci)...
call npm ci || goto :fail
echo  [2/4] Uygulama derleniyor (vite build)...
call npm run build || goto :fail
echo  [3/4] Android projesine aktariliyor (cap sync)...
call npx cap sync android || goto :fail
echo  [4/4] APK derleniyor ve imzalaniyor (gradle assembleRelease)...
pushd android
call gradlew.bat assembleRelease --no-daemon || (popd & goto :fail)
popd

for /f "tokens=2 delims=:, " %%V in ('findstr /c:"\"version\"" package.json') do set "VER=%%~V"
set "OUT=INVICTUS-%VER%.apk"
copy /y "android\app\build\outputs\apk\release\app-release.apk" "%OUT%" >nul || goto :fail
echo.
echo  TAMAM: %CD%\%OUT%
echo  Telefona kopyalayip acin (Ayarlar ^> "Bilinmeyen uygulamalari yukle" izni gerekir).
echo.
pause
exit /b 0

:fail
echo.
echo  Islem tamamlanamadi. Yukaridaki hata mesajina bakin.
pause
exit /b 1
