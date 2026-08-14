@echo off
setlocal
cd /d "%~dp0.."

echo Compilando frontend para PWA / web...
cd frontend
call npm run build
if errorlevel 1 exit /b 1

echo.
echo Frontend listo en frontend\dist
echo Para probar PWA: npm run preview
echo Para servir en red local: usar un servidor estatico apuntando a dist
endlocal
