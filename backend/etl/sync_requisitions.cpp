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

// Helper function: Normalize requisition status
std::string normalizeStatus(std::string status) {
    status = trim(toLower(status));
    if (status == "open") return "open";
    if (status == "filled") return "filled";
    if (status == "cancelled" || status == "canceled") return "cancelled";
    return "open";  // Default
}

int main() {
    try {
        DbConfig config;
        
        pqxx::connection source_conn(config.getSourceConnectionString());
        pqxx::connection target_conn(config.getTargetConnectionString());
        
        std::cout << "Connected to both databases" << std::endl;
        
        // EXTRACT
        pqxx::work source_txn(source_conn);
        pqxx::result source_reqs = source_txn.exec(
            "SELECT req_id, client_id, placement_num, role_num, num_positions, "
            "date_opened, date_filled, req_status, qualified_count "
            "FROM hiring_requests"
        );
        
        std::cout << "Extracted " << source_reqs.size() << " requisitions from source" << std::endl;
        
        // TRANSFORM & LOAD
        pqxx::work target_txn(target_conn);
        
        for (const auto& row : source_reqs) {
            int requisition_id = row["req_id"].as<int>();
            int account_id = row["client_id"].as<int>();
            int project_id = row["placement_num"].as<int>();
            int role_id = row["role_num"].as<int>();
            int amount = row["num_positions"].as<int>();
            std::string open_date = row["date_opened"].as<std::string>();
            int qualified = row["qualified_count"].as<int>();
            std::string status = normalizeStatus(row["req_status"].as<std::string>());
            
            // Handle optional fill_date
            if (row["date_filled"].is_null()) {
                target_txn.exec_params(
                    "INSERT INTO requisitions (requisition_id, account_id, project_id, role_id, amount, open_date, fill_date, status, qualified) "
                    "VALUES ($1, $2, $3, $4, $5, $6, NULL, $7::requisition_status, $8) "
                    "ON CONFLICT (requisition_id) DO UPDATE SET "
                    "account_id = EXCLUDED.account_id, "
                    "project_id = EXCLUDED.project_id, "
                    "role_id = EXCLUDED.role_id, "
                    "amount = EXCLUDED.amount, "
                    "open_date = EXCLUDED.open_date, "
                    "fill_date = EXCLUDED.fill_date, "
                    "status = EXCLUDED.status, "
                    "qualified = EXCLUDED.qualified, "
                    "updated_date = NOW()",
                    requisition_id, account_id, project_id, role_id, amount, open_date, status, qualified
                );
            } else {
                std::string fill_date = row["date_filled"].as<std::string>();
                target_txn.exec_params(
                    "INSERT INTO requisitions (requisition_id, account_id, project_id, role_id, amount, open_date, fill_date, status, qualified) "
                    "VALUES ($1, $2, $3, $4, $5, $6, $7, $8::requisition_status, $9) "
                    "ON CONFLICT (requisition_id) DO UPDATE SET "
                    "account_id = EXCLUDED.account_id, "
                    "project_id = EXCLUDED.project_id, "
                    "role_id = EXCLUDED.role_id, "
                    "amount = EXCLUDED.amount, "
                    "open_date = EXCLUDED.open_date, "
                    "fill_date = EXCLUDED.fill_date, "
                    "status = EXCLUDED.status, "
                    "qualified = EXCLUDED.qualified, "
                    "updated_date = NOW()",
                    requisition_id, account_id, project_id, role_id, amount, open_date, fill_date, status, qualified
                );
            }
            
            std::cout << "Loaded requisition " << requisition_id << " (status: " << status << ")" << std::endl;
        }
        
        target_txn.commit();
        std::cout << "ETL complete! " << source_reqs.size() << " requisitions synchronized." << std::endl;
        
    } catch (const std::exception &e) {
        std::cerr << "ETL Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}