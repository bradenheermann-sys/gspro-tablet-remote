@echo off
title BayTap - GSPro Remote
cd /d "%~dp0"
if exist runtime\node.exe (
  set "GSPRO_NODE=runtime\node.exe"
) else (
  set "GSPRO_NODE=node"
)
if not exist node_modules\qrcode (
  echo Dependencies are missing. Run npm install in this folder first.
  pause
  exit /b 1
)
if not defined PORT set "PORT=8765"
set "GSPRO_OPEN_HOST=1"
"%GSPRO_NODE%" server.js
pause
