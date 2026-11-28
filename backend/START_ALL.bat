@echo off
echo ========================================
echo  BETSMART - TUM SERVISLERI BASLAT
echo ========================================
echo.
echo 1. Python API (Port 5000)
echo 2. Next.js Web (Port 3000)
echo 3. Birlesik Takip Sistemi (20 dakikada bir)
echo 4. GUI Launcher (Telegram bot + yonetim paneli)
echo.
echo Baslatiliyor...
echo.

REM Get local IP address
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set IP=%%a
    goto :found
)
:found
set IP=%IP:~1%

REM Start Python API in new window
start "BetSmart API" cmd /k "start_api.bat"

REM Wait 3 seconds
timeout /t 3 /nobreak > nul

REM Start Next.js Web in new window
start "BetSmart Web" cmd /k "start_web.bat"

REM Wait 2 seconds
timeout /t 2 /nobreak > nul

REM Start Unified Tracker (Odds + Match Details + Score Predictions)
start "BetSmart Tracking" cmd /k "python unified_tracker.py"

REM Wait 2 seconds
timeout /t 2 /nobreak > nul

REM Start GUI Launcher (includes Telegram Bot)
start "BetSmart GUI" cmd /k "python launcher.py"

echo.
echo Tum servisler baslatildi!
echo.
echo BILGISAYAR:
echo    API: http://localhost:5000
echo    Web: http://localhost:3000
echo    Tracking: Arka planda calisiyor (20dk)
echo    GUI: Telegram bot + yonetim paneli
echo.
echo MOBIL (Ayni WiFi'de):
echo    API: http://%IP%:5000
echo    Web: http://%IP%:3000
echo.
echo Telefonunuzdan bu adresi acin: http://%IP%:3000
echo.
echo Sistem her 20 dakikada bir otomatik guncellenecek.
echo Telegram bot /yeniveri komutuyla manuel cekebilirsiniz.
echo Pencereleri kapatarak durdurabilirsiniz.
echo.

pause
