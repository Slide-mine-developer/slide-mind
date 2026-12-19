@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   Быстрая тестовая сборка Slide-Mind
echo   (без установщика, для проверки перед релизом)
echo ============================================
if not exist node_modules\electron\dist\electron.exe (
  echo Не найден Electron в node_modules. Скопируйте папку node_modules из рабочей версии сюда.
  pause
  exit /b 1
)
set CSC_IDENTITY_AUTO_DISCOVERY=false
echo Начало: %time%
call npm.cmd run dist:dir
if errorlevel 1 ( echo Сборка не удалась. Пришлите мне текст ошибки. & pause & exit /b 1 )
echo Конец: %time%
echo.
echo Готово! Программа: %cd%\dist\win-unpacked\Slide-Mind.exe
echo Это не установщик: для релиза на GitHub используйте build-exe.bat.
start "" "%cd%\dist\win-unpacked\Slide-Mind.exe"
pause
