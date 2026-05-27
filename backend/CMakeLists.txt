cmake_minimum_required(VERSION 3.25)
project(main)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED True)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

find_package(libpqxx CONFIG REQUIRED)
find_package(Drogon CONFIG REQUIRED)
find_package(nlohmann_json CONFIG REQUIRED)
find_package(jwt-cpp CONFIG REQUIRED)

# Source discovery
file(GLOB ALL_SOURCES "${CMAKE_CURRENT_SOURCE_DIR}/*.cpp")
file(GLOB_RECURSE CONTROLLER_SOURCES 
    "${CMAKE_CURRENT_SOURCE_DIR}/controllers/*.cc"
    "${CMAKE_CURRENT_SOURCE_DIR}/controllers/*.cpp"
)
set(PROJECT_SOURCES ${ALL_SOURCES} ${CONTROLLER_SOURCES})

# Main server executable (ONLY ONE)
add_executable(${PROJECT_NAME} ${PROJECT_SOURCES})
target_link_libraries(${PROJECT_NAME} PRIVATE 
    libpqxx::pqxx 
    Drogon::Drogon
    jwt-cpp::jwt-cpp
    nlohmann_json::nlohmann_json
)

# ETL Scripts
add_executable(sync_accounts etl/sync_accounts.cpp)
target_link_libraries(sync_accounts PRIVATE libpqxx::pqxx)

add_executable(sync_roles etl/sync_roles.cpp)
target_link_libraries(sync_roles PRIVATE libpqxx::pqxx)

add_executable(sync_projects etl/sync_projects.cpp)
target_link_libraries(sync_projects PRIVATE libpqxx::pqxx)

add_executable(sync_requisitions etl/sync_requisitions.cpp)
target_link_libraries(sync_requisitions PRIVATE libpqxx::pqxx)

add_executable(sync_contractors etl/sync_contractors.cpp)
target_link_libraries(sync_contractors PRIVATE libpqxx::pqxx)

# Snapshot Scripts
add_executable(calculate_metrics etl/calculate_metrics.cpp)
target_link_libraries(calculate_metrics PRIVATE libpqxx::pqxx)

