@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   Сборка установщика Slide-Mind
echo ============================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не найден. Установите его с https://nodejs.org и запустите снова.
  pause
  exit /b 1
)
if not exist node_modules\rcedit (
  echo Устанавливаю зависимости, это один раз...
  call npm.cmd install
  if errorlevel 1 ( echo Ошибка установки. & pause & exit /b 1 )
)
if not exist node_modules\electron\dist\electron.exe (
  echo Не найден Electron в node_modules. Скопируйте папку node_modules из рабочей версии сюда.
  pause
  exit /b 1
)
set CSC_IDENTITY_AUTO_DISCOVERY=false
echo Собираю... (сжатие установщика занимает основное время)
echo Начало: %time%
call npm.cmd run dist
if errorlevel 1 ( echo Сборка не удалась. Пришлите мне текст ошибки. & pause & exit /b 1 )
echo Конец: %time%
echo.
echo Готово! Установщик: %cd%\dist\Slide-Mind.exe
echo Он ставит программу за пару секунд (без прав администратора) и создаёт ярлык на рабочем столе.
echo Установленная программа запускается быстро.
explorer dist
pause
