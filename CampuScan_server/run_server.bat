@echo off
echo =============================
echo  STARTING CampuScan SERVER...
echo =============================

cd "C:\Users\hp\Desktop\final senior project\CampuScan\CampuScan_server"

echo Activating virtual environment...
call env\Scripts\activate

echo Launching Flask server...
python server.py

pause