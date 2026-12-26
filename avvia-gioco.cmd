@echo off
setlocal
cd /d "%~dp0"
if not defined GODOT set "GODOT=%ProgramFiles(x86)%\Godot_v4.7.2-stable_win64.exe"
if not exist "%GODOT%" (
  echo Apri game\project.godot con Godot 4.7 oppure imposta GODOT con il percorso dell'eseguibile.
  pause
  exit /b 1
)
if not exist "game\.godot\imported" (
  start "" /wait "%GODOT%" --headless --path game --import
  if errorlevel 1 exit /b 1
)
start "" "%GODOT%" --path game --fullscreen
