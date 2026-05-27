# Move to the folder where this script is located
Set-Location $PSScriptRoot

# Clean build: Delete and recreate the build directory
Remove-Item build -Recurse -Force
mkdir build
Set-Location build

#FOR PAPAS KASI NASA LOOB PA NG VCPKG FOLDER, THE REST STAY LNG HAHAHA 
# cmake -G Ninja `
#     -DCMAKE_TOOLCHAIN_FILE="C:/vcpkg/scripts/buildsystems/vcpkg.cmake" `
#     -DCMAKE_C_COMPILER="clang-cl" `
#     -DCMAKE_CXX_COMPILER="clang-cl" `
#     -DCMAKE_BUILD_TYPE=Debug `
#     -DCMAKE_EXPORT_COMPILE_COMMANDS=ON `
#     ..
    #for everyone
    cmake -G Ninja `
    -DCMAKE_TOOLCHAIN_FILE="C:\vcpkg\scripts\buildsystems\vcpkg.cmake" `
    -DCMAKE_C_COMPILER="clang-cl" `
    -DCMAKE_CXX_COMPILER="clang-cl" `
    -DCMAKE_BUILD_TYPE=Debug `
    -DCMAKE_EXPORT_COMPILE_COMMANDS=ON `
    ..

# # Configure: Setup Ninja/Clang and generate IntelliSense map
# cmake -G Ninja `
#     -DCMAKE_TOOLCHAIN_FILE="C:/vcpkg/scripts/buildsystems/vcpkg.cmake" `
#     -DCMAKE_C_COMPILER="clang-cl" `
#     -DCMAKE_CXX_COMPILER="clang-cl" `
#     -DCMAKE_BUILD_TYPE=Debug `
#     -DCMAKE_EXPORT_COMPILE_COMMANDS=ON `
#     ..

# Compile: Use Ninja to build the executable
ninja 

# Cleanup: Return to root and update IntelliSense map for clangd
Set-Location ..
Copy-Item "build/compile_commands.json" -Destination "."

# --- Project Shortcuts (Local to this session) ---
# The Executable Tool (drogon_ctl)
$drogon = "$PSScriptRoot/build/vcpkg_installed/x64-windows/tools/drogon/drogon_ctl.exe"

# Directory Shortcuts
$v_bin       = "$PSScriptRoot/build/vcpkg_installed/x64-windows/bin"
$v_include   = "$PSScriptRoot/build/vcpkg_installed/x64-windows/include"
$v_lib       = "$PSScriptRoot/build/vcpkg_installed/x64-windows/lib"
$v_tools     = "$PSScriptRoot/build/vcpkg_installed/x64-windows/tools"
$v_share     = "$PSScriptRoot/build/vcpkg_installed/x64-windows/share"

# Debug specific paths
$v_debug_bin = "$PSScriptRoot/build/vcpkg_installed/x64-windows/debug/bin"
$v_debug_lib = "$PSScriptRoot/build/vcpkg_installed/x64-windows/debug/lib"

Write-Host "`nShortcuts Loaded: Use `$drogon to run the controller tool." -ForegroundColor Magenta

# Run: Execute the program if the build succeeded
if (Test-Path "build/main.exe") {
    Write-Host "`n--- Running Program ---" -ForegroundColor Green
    ./build/main.exe
}

