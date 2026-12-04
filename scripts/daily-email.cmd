@echo off
setlocal
cd /d "C:\Users\ka4li\My_Projects\daily-brief"

REM Lock file to prevent duplicate concurrent runs
set LOCKFILE="C:\Users\ka4li\My_Projects\daily-brief\daily-email.lock"
if exist %LOCKFILE% (
    echo [%DATE% %TIME%] Lock file exists - another instance running, exiting >> "C:\Users\ka4li\My_Projects\daily-brief\daily-email.log"
    exit /b 0
)
echo %DATE% %TIME% > %LOCKFILE%

echo [%DATE% %TIME%] Starting daily email task >> "C:\Users\ka4li\My_Projects\daily-brief\daily-email.log"
"C:\Program Files\nodejs\node.exe" src/daily.js --email >> "C:\Users\ka4li\My_Projects\daily-brief\daily-email.log" 2>&1
set EXITCODE=%ERRORLEVEL%
echo [%DATE% %TIME%] Exit code: %EXITCODE% >> "C:\Users\ka4li\My_Projects\daily-brief\daily-email.log"

REM Clean up lock file
del %LOCKFILE% 2>nul
exit /b %EXITCODE%