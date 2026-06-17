@echo off
echo ===================================================
echo   Iniciando el Servidor Backend de Nexo IA
echo ===================================================

echo Comprobando e instalando dependencias (esto puede tardar unos segundos)...
python -m pip install -r requirements.txt

echo.
echo ===================================================
echo   Dependencias instaladas. Iniciando servidor...
echo ===================================================
echo Si te aparece una ventana del Firewall de Windows, dale a "Permitir acceso".
echo Abre tu navegador en: http://127.0.0.1:5000
echo.

python server.py

pause
