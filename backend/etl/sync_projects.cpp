#include <iostream>
#include <pqxx/pqxx>
#include <algorithm>
#include <cctype>
#include "db_config.h"

// Helper function: Trim whitespace
std::string trim(const std::string& str) {
    size_t first = str.find_first_not_of(' ');
    if (std::string::npos == first) return "";
    size_t last = str.find_last_not_of(' ');
    return str.substr(first, (last - first + 1));
}

// Helper function: Lowercase
std::string toLower(std::string str) {
    std::transform(str.begin(), str.end(), str.begin(),
                   [](unsigned char c){ return std::tolower(c); });
    return str;
}

// Helper function: Normalize project status
std::string normalizeStatus(std::string status) {
    status = trim(toLower(status));
    if (status == "active") return "active";
    if (status == "complete" || status == "completed") return "completed";
    if (status == "cancelled" || status == "canceled") return "cancelled";
    return "active";  // Default
}

int main() {
    try {
        DbConfig config;
        
        pqxx::connection source_conn(config.getSourceConnectionString());
        pqxx::connection target_conn(config.getTargetConnectionString());
        
        std::cout << "Connected to both databases" << std::endl;
        
        // EXTRACT
        pqxx::work source_txn(source_conn);
        pqxx::result source_projects = source_txn.exec(
            "SELECT placement_num, client_id, proj_name, start_dt, end_dt, proj_status "
            "FROM project_placements"
        );
        
        std::cout << "Extracted " << source_projects.size() << " projects from source" << std::endl;
        
        // TRANSFORM & LOAD
        pqxx::work target_txn(target_conn);
        
        for (const auto& row : source_projects) {
            int project_id = row["placement_num"].as<int>();
            int account_id = row["client_id"].as<int>();
            std::string project_name = trim(row["proj_name"].as<std::string>());
            std::string start_date = row["start_dt"].as<std::string>();
            std::string status = normalizeStatus(row["proj_status"].as<std::string>());
            
            // Handle optional end_date
            if (row["end_dt"].is_null()) {
                target_txn.exec_params(
                    "INSERT INTO projects (project_id, account_id, project_name, start_date, end_date, status) "
                    "VALUES ($1, $2, $3, $4, NULL, $5::project_status) "
                    "ON CONFLICT (project_id) DO UPDATE SET "
                    "account_id = EXCLUDED.account_id, "
                    "project_name = EXCLUDED.project_name, "
                    "start_date = EXCLUDED.start_date, "
                    "end_date = EXCLUDED.end_date, "
                    "status = EXCLUDED.status, "
                    "updated_date = NOW()",
                    project_id, account_id, project_name, start_date, status
                );
            } else {
                std::string end_date = row["end_dt"].as<std::string>();
                target_txn.exec_params(
                    "INSERT INTO projects (project_id, account_id, project_name, start_date, end_date, status) "
                    "VALUES ($1, $2, $3, $4, $5, $6::project_status) "
                    "ON CONFLICT (project_id) DO UPDATE SET "
                    "account_id = EXCLUDED.account_id, "
                    "project_name = EXCLUDED.project_name, "
                    "start_date = EXCLUDED.start_date, "
                    "end_date = EXCLUDED.end_date, "
                    "status = EXCLUDED.status, "
                    "updated_date = NOW()",
                    project_id, account_id, project_name, start_date, end_date, status
                );
            }
            
            std::cout << "Loaded project: " << project_name << " (status: " << status << ")" << std::endl;
        }
        
        target_txn.commit();
        std::cout << "ETL complete! " << source_projects.size() << " projects synchronized." << std::endl;
        
    } catch (const std::exception &e) {
        std::cerr << "ETL Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}