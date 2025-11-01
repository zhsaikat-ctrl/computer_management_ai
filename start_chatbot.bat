@echo off
title 🤖 Computer Management AI Chatbot Launcher
color 0A

set "LOG_DIR=%~dp0logs"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
set "LOG_FILE=%LOG_DIR%\start_log_%date:~10,4%-%date:~4,2%-%date:~7,2%_%time:~0,2%-%time:~3,2%.txt"

cls
echo #######################################################
echo #     🤖  COMPUTER MANAGEMENT AI CHATBOT STARTER       #
echo #######################################################
echo Launch Time: %date% %time%
echo Logs: %LOG_FILE%
echo ======================================================
echo.

echo 👉 Checking if Ollama server is running...
tasklist /FI "IMAGENAME eq ollama.exe" | find /I "ollama.exe" >nul
if %errorlevel%==1 (
    echo ⚙️ Ollama সার্ভার চালু করা হচ্ছে...
    start cmd /k "ollama serve"
    timeout /t 5 >nul
) else (
    echo ✅ Ollama সার্ভার ইতিমধ্যেই চলছে।
)
echo.

cd "C:\Users\DAE Sylhet\computer_management_ai"
echo 🚀 Backend এবং Frontend চালু হচ্ছে...
start cmd /k "npm start >> \"%LOG_FILE%\" 2>&1"

timeout /t 10 >nul
start http://localhost:3000

echo #######################################################
echo #   ✅ CHATBOT ONLINE! VISIT → http://localhost:3000   #
echo #######################################################
pause
