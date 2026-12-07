@echo off
setlocal
pushd "%~dp0" || exit /b 1
java -jar "target\gx-geo-news-backend-0.1.0.jar"
set "exit_code=%ERRORLEVEL%"
popd
exit /b %exit_code%
