#  Backend

C++ backend for company account tracking and analytics system.

## Tech Stack

- **Language:** C++ 20
- **Compiler:** Clang-CL 21.1.8
- **Web Framework:** Drogon
- **Database:** PostgreSQL 18
- **Database Library:** libpqxx
- **Build System:** CMake + Ninja
- **Package Manager:** vcpkg

## Prerequisites

1. Install required tools:
```powershell
   winget install LLVM.LLVM
   winget install Ninja-build.Ninja
   winget install Kitware.CMake
```

2. Install Visual Studio Build Tools (Desktop Development with C++)

3. Install PostgreSQL 18

4. Install vcpkg (if not already installed):
```powershell
   git clone https://github.com/microsoft/vcpkg
   cd vcpkg
   ./bootstrap-vcpkg.bat
```

## Setup

1. Clone the repository:
```powershell
   git clone https://github.com/your-org/project-atm.git
   cd project-atm/backend
```

2. Install dependencies:
```powershell
   vcpkg install
```

3. Configure environment variables:
```powershell
   cp .env.example .env
   # Edit .env with your database credentials
```

4. Build and run:
```powershell
   . .\activate.ps1
```

5. Test the health endpoint:
```powershell
   curl http://localhost:80/health
```

## Project Structure
```
backend/
├── controllers/       # API endpoints
├── etl/              # Data pipeline scripts
├── config.json       # Drogon configuration
├── main.cpp          # Server entry point
└── CMakeLists.txt    # Build configuration
```

## Development

- **Build script:** `activate.ps1` (compiles and starts server)
- **API documentation:** (to be added)
- **Database schema:** See `docs/schema.sql` (to be added)

## Team

- Backend Developer 1
- Backend Developer 2
- Backend Developer 3