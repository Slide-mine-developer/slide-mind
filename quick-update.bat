@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   Быстрое обновление Slide-Mind
echo   (без установщика, только изменённые файлы)
echo ============================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не найден. Установите его с https://nodejs.org и запустите снова.
  pause
  exit /b 1
)
node build\quick-update.js
if errorlevel 1 ( pause & exit /b 1 )
"%SystemRoot%\System32\timeout.exe" /t 3 >nul 2>nul
