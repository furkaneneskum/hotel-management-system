@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8765
echo.
echo  ATA LIFE Guest House
echo  Sunucu: http://127.0.0.1:%PORT%/index.html
echo  Giris: admin / atalife
echo.
where node >nul 2>&1
if errorlevel 1 (
  start "" "%~dp0index.html"
  echo Node.js bulunamadi; tarayici dosya modunda acildi.
  echo Tam ozellikler icin Masaustu.bat kullanin.
  pause
  exit /b 0
)
start "" "http://127.0.0.1:%PORT%/index.html"
set PORT=%PORT%
node "%~dp0scripts\serve.mjs"
if errorlevel 1 (
  echo Sunucu acilamadi. Masaustu.bat ile deneyin.
  pause
)