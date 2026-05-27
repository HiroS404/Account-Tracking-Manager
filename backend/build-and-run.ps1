# Move to script folder
Set-Location $PSScriptRoot

# Build using Ninja (incremental build, faster)
Set-Location build
ninja

# Return to root
Set-Location ..

# Run the program if build succeeded
if (Test-Path "build/main.exe") {
    Write-Host "`n--- Running Program ---" -ForegroundColor Green
    ./build/main.exe
} else {
    Write-Host "Build failed: build/main.exe not found." -ForegroundColor Red
}
