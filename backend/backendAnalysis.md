# Backend Analysis

## A) Clean directory tree

**backend/**

```
backend/
├── .env.example
├── .gitignore
├── activate.ps1
├── build-and-run.ps1
├── CMakeLists.txt
├── config.json
├── main.cpp
├── README.md
├── run_all_etl.ps1
├── vcpkg-configuration.json
├── vcpkg.json
├── controllers/
│   ├── api_Accounts.cc
│   ├── api_Accounts.h
│   ├── api_AdminController.cc
│   ├── api_AdminController.h
│   ├── api_HealthCheck.cc
│   ├── api_HealthCheck.h
│   ├── api_LoginController.cc
│   ├── api_LoginController.h
│   ├── api_Roles.cc
│   └── api_Roles.h
├── etl/
│   ├── calculate_metrics.cpp
│   ├── db_config.h
│   ├── sync_accounts.cpp
│   ├── sync_contractors.cpp
│   ├── sync_projects.cpp
│   ├── sync_requisitions.cpp
│   └── sync_roles.cpp
└── filters/
    ├── JwtFilter.cc
    └── JwtFilter.h
```

---

## B) Explanation of important files and folders

**Entry points**

- **`main.cpp`** – Application entry point. Loads `./config.json`, registers CORS and JWT filter, binds to `0.0.0.0:80`, and runs the Drogon event loop.

**Framework and stack**

- **Drogon** – C++ HTTP framework (listeners, filters, controllers).
- **Build:** CMake 3.25+, C++20, Ninja generator.
- **Dependencies:** vcpkg (Drogon with ORM/postgres/ctl, libpqxx, nlohmann-json, jwt-cpp, openssl, zlib, jsoncpp).

**Config files**

- **`config.json`** – Drogon config: listener `0.0.0.0:80`, thread count, log level. Must be in the process working directory at runtime.
- **`CMakeLists.txt`** – Defines main app, controller glob, ETL executables, and links libpqxx, Drogon, jwt-cpp, nlohmann_json.
- **`vcpkg.json`** – Declares vcpkg dependencies (drogon, libpqxx, jwt-cpp, nlohmann-json, etc.).
- **`vcpkg-configuration.json`** – vcpkg registry (default git baseline, microsoft artifact catalog).

**Environment**

- **`.env.example`** – Template for DB and JWT: `SOURCE_DB_*`, `TARGET_DB_*`, `JWT_SECRET`, `JWT_ISSUER`. Copy to `.env` and fill; `.env` is optional (code falls back to system env).
- **`.env`** – Not in repo (in `.gitignore`). Used by `etl/db_config.h` and by JWT code via `getenv("JWT_SECRET")`; read from current working directory or system env.

**Scripts (Windows/PowerShell)**

- **`activate.ps1`** – Full reconfigure: deletes `build/`, runs CMake with Ninja and vcpkg toolchain (Clang-CL, path to vcpkg), runs `ninja`, copies `compile_commands.json` to backend root, then runs `./build/main.exe` if build succeeded.
- **`build-and-run.ps1`** – Incremental build only: `cd build`, `ninja`, then runs `./build/main.exe` from backend root.
- **`run_all_etl.ps1`** – Runs ETL executables from `build/` in order: sync_accounts → sync_roles → sync_projects → sync_requisitions → sync_contractors; expects prior build.

**Source layout**

- **`controllers/`** – API handlers (`.cc`/`.h`): Accounts, Admin, HealthCheck, Login, Roles.
- **`filters/`** – `JwtFilter` for auth; uses `JWT_SECRET` from environment.
- **`etl/`** – DB sync and metrics: `db_config.h` (reads `.env` for connection strings), `sync_*.cpp` and `calculate_metrics.cpp`; each is a separate executable built by CMake.

**Build artifacts / ignored**

- **`build/`** – CMake/Ninja output (executables, vcpkg_installed, etc.); in `.gitignore`.
- **`.gitignore`** – Ignores `.env*`, `build/`, `vcpkg_installed/`, `*.exe`, `*.obj`, `*.o`, `temp_dir/`, `.cache/`, `compile_commands.json`.

**Other**

- **`README.md`** – Prerequisites (LLVM/Clang, Ninja, CMake, VS Build Tools, PostgreSQL, vcpkg), setup, and project structure.

---

## C) Extracted Dockerfile requirements

**Frontend**

- **Entry (dev):** `npm run dev` (runs Vite; script: `"dev": "vite"`).
- **Entry (prod):** `npm run build` then serve `dist/` (e.g. `npm run preview` or nginx/static server). HTML entry: `index.html`; JS entry: `src/main.jsx`.
- **Framework:** React 19, Vite 7.
- **Config:** `package.json`, `vite.config.js`. No `.env` required in repo; `import.meta.env.DEV` used in code.
- **Port:** Vite dev server uses **5173** (default). Preview/served app can use same or another port.
- **API:** Frontend proxies `/api` to `http://localhost:80` (backend); in Docker, proxy target should be backend service host/port.

**Backend**

- **Entry:** Run the built binary. On Windows: `./build/main.exe`; on Linux: `./build/main` (or install to a path and run that). Working directory must be the **backend project root** so `./config.json` and optional `.env` are found.
- **Framework:** Drogon (C++), no separate process manager (single process).
- **Port:** **80** (TCP), from `config.json` and `main.cpp` (`addListener("0.0.0.0", 80)`).

**Backend installation steps**

1. Install build chain: CMake (≥3.25), Ninja, C++20 compiler (e.g. GCC or Clang on Linux; on Windows, Clang-CL + VS Build Tools as in README).
2. Install vcpkg and bootstrap it.
3. Set `CMAKE_TOOLCHAIN_FILE` to vcpkg’s `scripts/buildsystems/vcpkg.cmake`; for Linux use a Linux triplet (e.g. `x64-linux`) so vcpkg builds native Linux binaries.
4. Optional: copy `.env.example` to `.env` and set DB/JWT variables (or provide them as container env).

**Backend build steps**

1. From repo root: `cd backend`.
2. `mkdir build && cd build`.
3. `cmake -G Ninja -DCMAKE_TOOLCHAIN_FILE=<vcpkg-path>/scripts/buildsystems/vcpkg.cmake -DCMAKE_BUILD_TYPE=Release ..` (adjust compiler if needed).
4. `ninja`.
5. Result: `build/main` (or `main.exe` on Windows) plus ETL binaries in `build/` (e.g. `sync_accounts`, `sync_roles`, `sync_projects`, `sync_requisitions`, `sync_contractors`, `calculate_metrics`).

**Run commands**

- **Backend:** From backend root: `./build/main` (or `./build/main.exe` on Windows). No uvicorn/node; single Drogon process.
- **Frontend (dev):** `cd frontend && npm install && npm run dev`.
- **Frontend (prod):** `cd frontend && npm install && npm run build` then serve `frontend/dist` (e.g. `npx serve -s dist` or nginx).

**Exposed ports**

- **Backend:** **80**.
- **Frontend (dev):** **5173** (Vite).
- **Frontend (prod):** Whatever port the static server uses (e.g. 5173 for `vite preview`, or 80/8080 for nginx).

**Environment variables**

- **Backend (from `.env.example` / code):**
  - `SOURCE_DB_HOST`, `SOURCE_DB_PORT`, `SOURCE_DB_USER`, `SOURCE_DB_PASSWORD`, `SOURCE_DB_NAME`
  - `TARGET_DB_HOST`, `TARGET_DB_PORT`, `TARGET_DB_USER`, `TARGET_DB_PASSWORD`, `TARGET_DB_NAME`
  - `JWT_SECRET`, `JWT_ISSUER`
- **Frontend:** None required in repo; for production API base URL, use build-time (e.g. Vite `import.meta.env.VITE_API_URL`) or runtime config if you add it later.

**Dependencies from files**

- **Backend:** vcpkg: drogon (orm, postgres, ctl), libpqxx, nlohmann-json, jwt-cpp, openssl, zlib, jsoncpp. System: PostgreSQL client libs (for libpqxx). CMake 3.25+, Ninja, C++20 compiler.
- **Frontend:** Node (for npm); see `frontend/package.json` for dependencies and devDependencies (React, Vite, etc.).

**Paths to include in image**

- **Backend:** Entire `backend/` tree (sources + `config.json`, `vcpkg.json`, `vcpkg-configuration.json`, `CMakeLists.txt`). At runtime, either copy or mount `config.json` (and optionally `.env`) into the container working directory, or bake them into the image. Built binaries: `build/main` and optionally ETL binaries under `build/`.
- **Frontend:** For prod, only `frontend/dist` (or serve from `frontend/` and run `npm run build` in image) is needed at serve time; for dev, full `frontend/` with `node_modules` (from `npm install`).

**Caveats / volumes**

- **Backend:** Process must run with working directory = backend root so `./config.json` and `.env` (if used) resolve. No hot reload; rebuild and restart for code changes. vcpkg baseline in `vcpkg-configuration.json` is a git commit; in Docker use a consistent vcpkg version and Linux triplet.
- **Frontend:** For dev, volume-mount `frontend` for hot reload; Vite proxy target for `/api` must point to backend container (e.g. `http://backend:80` in Docker Compose). For prod build, `vite build` is static; no volume needed at runtime if serving `dist/`.
- **Database:** Backend expects PostgreSQL (source and target); not part of backend folder. Containers need network access to DB host/port (e.g. 5432) or a DB container.
- **CORS:** `main.cpp` allows origin `http://localhost:5173`; for Docker, adjust to frontend origin (e.g. `http://localhost:5173`, or frontend container URL) as needed.
