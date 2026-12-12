@echo off
setlocal
cd /d "%~dp0"
set "NODE_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"
if not exist "node_modules\vite\bin\vite.js" (
  echo Run pnpm install --frozen-lockfile from this folder first.
  pause
  exit /b 1
)
echo Local preview at http://127.0.0.1:5173/
"%NODE_EXE%" "node_modules\vite\bin\vite.js" --host 127.0.0.1 --port 5173 --strictPort
if errorlevel 1 pause
