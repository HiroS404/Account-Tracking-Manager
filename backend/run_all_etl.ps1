# ETL Pipeline Runner
# Runs all ETL scripts in correct dependency order

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Starting ETL Pipeline" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Change to script directory
Set-Location $PSScriptRoot

# Check if executables exist
$scripts = @(
    "build\sync_accounts.exe",
    "build\sync_roles.exe",
    "build\sync_projects.exe",
    "build\sync_requisitions.exe",
    "build\sync_contractors.exe"
)

foreach ($script in $scripts) {
    if (-not (Test-Path $script)) {
        Write-Host "ERROR: $script not found. Run activate.ps1 first to build." -ForegroundColor Red
        exit 1
    }
}

# Run ETL scripts in dependency order
$etl_steps = @(
    @{Name="Accounts"; Path="build\sync_accounts.exe"},
    @{Name="Roles"; Path="build\sync_roles.exe"},
    @{Name="Projects"; Path="build\sync_projects.exe"},
    @{Name="Requisitions"; Path="build\sync_requisitions.exe"},
    @{Name="Contractors"; Path="build\sync_contractors.exe"}
)

$success_count = 0
$fail_count = 0

foreach ($step in $etl_steps) {
    Write-Host "`n--- Running: $($step.Name) ETL ---" -ForegroundColor Yellow
    
    & $step.Path
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "SUCCESS: $($step.Name) completed" -ForegroundColor Green
        $success_count++
    } else {
        Write-Host "FAILED: $($step.Name) with exit code $LASTEXITCODE" -ForegroundColor Red
        $fail_count++
        Write-Host "`nStopping pipeline due to error." -ForegroundColor Red
        break
    }
}

# Summary
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "ETL Pipeline Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Successful: $success_count" -ForegroundColor Green
Write-Host "Failed: $fail_count" -ForegroundColor Red

if ($fail_count -eq 0) {
    Write-Host "`nAll ETL scripts completed successfully!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "`nPipeline failed. Check errors above." -ForegroundColor Red
    exit 1
}