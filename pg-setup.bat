@echo off
:: Check for admin privileges
net session >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo.
    echo ERROR: This script must be run as Administrator!
    echo.
    echo Right-click this file and select "Run as administrator"
    echo.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   PostgreSQL Setup for Codenax POS
echo   Running as Administrator: YES
echo ============================================
echo.

echo [1/6] Switching pg_hba.conf to trust mode...
powershell -Command "(Get-Content 'C:\Program Files\PostgreSQL\18\data\pg_hba.conf' -Raw) -replace '(host\s+all\s+all\s+127\.0\.0\.1/32\s+)scram-sha-256','$1trust' | Set-Content 'C:\Program Files\PostgreSQL\18\data\pg_hba.conf' -Encoding UTF8 -NoNewline"
if %ERRORLEVEL% neq 0 (echo   FAILED! & pause & exit /b 1)
echo   OK

echo [2/6] Stopping PostgreSQL service...
net stop postgresql-x64-18
if %ERRORLEVEL% neq 0 (
    echo   WARNING: Could not stop service, trying pg_ctl...
    "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" restart -D "C:\Program Files\PostgreSQL\18\data" -w
)
echo [2b/6] Starting PostgreSQL service...
net start postgresql-x64-18
echo   OK

echo [3/6] Setting password to 'postgres'...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h 127.0.0.1 -p 5432 -w -c "ALTER USER postgres WITH PASSWORD 'postgres';"
if %ERRORLEVEL% neq 0 (echo   FAILED to set password! & pause & exit /b 1)
echo   OK

echo [4/6] Creating database codenax_pos...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h 127.0.0.1 -p 5432 -w -c "CREATE DATABASE codenax_pos;" 2>nul
echo   OK (or already exists)

echo [5/6] Restoring scram-sha-256 authentication...
powershell -Command "(Get-Content 'C:\Program Files\PostgreSQL\18\data\pg_hba.conf' -Raw) -replace '(host\s+all\s+all\s+127\.0\.0\.1/32\s+)trust','$1scram-sha-256' | Set-Content 'C:\Program Files\PostgreSQL\18\data\pg_hba.conf' -Encoding UTF8 -NoNewline"
echo   OK

echo [6/6] Restarting PostgreSQL with secure auth...
net stop postgresql-x64-18
net start postgresql-x64-18
echo   OK

echo.
echo ============================================
echo   ALL DONE! PostgreSQL is ready.
echo   Database: codenax_pos
echo   User: postgres
echo   Password: postgres
echo   Port: 5432
echo ============================================
echo.
pause
