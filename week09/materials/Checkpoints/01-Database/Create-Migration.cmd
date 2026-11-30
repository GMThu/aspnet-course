@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "RESULT=1"
if not exist "Week09Lab.csproj" (
    echo Copy this file into the folder that contains Week09Lab.csproj.
    goto Finish
)
if exist "Migrations\*.cs" (
    echo A migration already exists. Use Apply-Migration.cmd for this project.
    goto Finish
)
dotnet tool restore
if errorlevel 1 goto Finish
dotnet ef migrations add InitialCreate
set "RESULT=%ERRORLEVEL%"
:Finish
if not "%RESULT%"=="0" echo See the message above or the Week 09 guide.
popd
pause
exit /b %RESULT%
