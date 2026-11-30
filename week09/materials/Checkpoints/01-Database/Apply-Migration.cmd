@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "RESULT=1"
if not exist "Week09Lab.csproj" (
    echo Copy this file into the folder that contains Week09Lab.csproj.
    goto Finish
)
if not exist "Migrations\*.cs" (
    echo No migration files were found. Run Create-Migration.cmd first.
    goto Finish
)
dotnet tool restore
if errorlevel 1 goto Finish
dotnet ef database update
set "RESULT=%ERRORLEVEL%"
:Finish
if not "%RESULT%"=="0" echo See the message above or the Week 09 guide.
popd
pause
exit /b %RESULT%
