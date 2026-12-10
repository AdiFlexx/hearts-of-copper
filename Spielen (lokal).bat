@echo off
rem Hearts of Copper lokal starten: kleiner Webserver + Browser
cd /d "%~dp0"
start "" http://localhost:8765/index.html
python -m http.server 8765 --bind 127.0.0.1
