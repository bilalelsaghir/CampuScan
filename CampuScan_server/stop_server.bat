@echo off
echo =============================
echo  STOPPING CampuScan SERVER...
echo =============================

taskkill /F /IM python.exe

echo Server stopped successfully.
pause