@echo off
chcp 65001 >nul
setlocal
rem 创建时间：2026-12-16
rem 创建者：pj
rem 作用：Windows 下调用 scripts/package-platform.js 执行打包并原样转发参数。

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  >&2 echo Node.js is required. Please install Node.js first.
  exit /b 1
)

node "scripts\package-platform.js" %*
exit /b %errorlevel%
