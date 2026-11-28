@echo off
setlocal enabledelayedexpansion
title Push whole project to GitHub
cd /d "%~dp0"
echo.
echo This pushes the WHOLE project (server, client, frontend-demo) to GitHub in one go.
echo First create an EMPTY repository on github.com (no README), then paste its address below.
echo Example: https://github.com/Yodhaadarsh/alumni-ecosystem.git
echo.
set /p REPO=Repository address: 
git init
git config user.name >nul 2>&1
if errorlevel 1 (
  set /p GN=Your name for commits: 
  set /p GE=Your GitHub email: 
  git config user.name "!GN!"
  git config user.email "!GE!"
)
git add .
echo.
echo ===== Files that will be uploaded (check there is NO .env and NO node_modules) =====
git status --short
echo.
echo Close this window now if the list shows anything you do not recognise.
pause
git commit -m "Alumni Referral and Mentorship Ecosystem: server, client and frontend demo"
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin !REPO!
git push -u origin main
echo.
echo Done. Next: on GitHub open Settings, Pages, and set Source to GitHub Actions.
pause
