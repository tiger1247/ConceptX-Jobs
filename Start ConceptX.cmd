@echo off
setlocal
cd /d "%~dp0"
title ConceptX Jobs - Local resume matches
node local\server.cjs --open
if errorlevel 1 pause
