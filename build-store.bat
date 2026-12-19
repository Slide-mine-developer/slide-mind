@echo off
chcp 65001 >nul
call npm.cmd run dist:store
echo.
echo Готово: файл .appx лежит в папке dist
pause
