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

// Helper function: Normalize contractor status
std::string normalizeStatus(std::string status) {
    status = trim(toLower(status));
    if (status == "active") return "active";
    if (status == "completed" || status == "complete" || status == "ended") return "ended";
    if (status == "terminated") return "terminated";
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
        pqxx::result source_contractors = source_txn.exec(
            "SELECT contractor_num, placement_num, req_id, role_num, "
            "bill_rate, pay_rate, burden_pct, hours_worked, "
            "start_dt, end_dt, contractor_status "
            "FROM hired_contractors"
        );
        
        std::cout << "Extracted " << source_contractors.size() << " contractors from source" << std::endl;
        
        // TRANSFORM & LOAD
        pqxx::work target_txn(target_conn);
        
        for (const auto& row : source_contractors) {
            int contractor_id = row["contractor_num"].as<int>();
            int project_id = row["placement_num"].as<int>();
            int requisition_id = row["req_id"].as<int>();
            int role_id = row["role_num"].as<int>();
            double bill_rate = row["bill_rate"].as<double>();
            double pay_rate = row["pay_rate"].as<double>();
            
            // Convert burden from percentage to decimal (12.5 -> 0.125)
            double burden_rate = row["burden_pct"].as<double>() / 100.0;
            
            int duration_hours = row["hours_worked"].as<int>();
            std::string start_date = row["start_dt"].as<std::string>();
            std::string status = normalizeStatus(row["contractor_status"].as<std::string>());
            
            // Handle optional end_date
            if (row["end_dt"].is_null()) {
                target_txn.exec_params(
                    "INSERT INTO contractors (contractor_id, project_id, requisition_id, role_id, "
                    "bill_rate, pay_rate, burden_rate, duration_hours, start_date, end_date, status) "
                    "VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, $10::contractor_status) "
                    "ON CONFLICT (contractor_id) DO UPDATE SET "
                    "project_id = EXCLUDED.project_id, "
                    "requisition_id = EXCLUDED.requisition_id, "
                    "role_id = EXCLUDED.role_id, "
                    "bill_rate = EXCLUDED.bill_rate, "
                    "pay_rate = EXCLUDED.pay_rate, "
                    "burden_rate = EXCLUDED.burden_rate, "
                    "duration_hours = EXCLUDED.duration_hours, "
                    "start_date = EXCLUDED.start_date, "
                    "end_date = EXCLUDED.end_date, "
                    "status = EXCLUDED.status, "
                    "updated_date = NOW()",
                    contractor_id, project_id, requisition_id, role_id, 
                    bill_rate, pay_rate, burden_rate, duration_hours, start_date, status
                );
            } else {
                std::string end_date = row["end_dt"].as<std::string>();
                target_txn.exec_params(
                    "INSERT INTO contractors (contractor_id, project_id, requisition_id, role_id, "
                    "bill_rate, pay_rate, burden_rate, duration_hours, start_date, end_date, status) "
                    "VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::contractor_status) "
                    "ON CONFLICT (contractor_id) DO UPDATE SET "
                    "project_id = EXCLUDED.project_id, "
                    "requisition_id = EXCLUDED.requisition_id, "
                    "role_id = EXCLUDED.role_id, "
                    "bill_rate = EXCLUDED.bill_rate, "
                    "pay_rate = EXCLUDED.pay_rate, "
                    "burden_rate = EXCLUDED.burden_rate, "
                    "duration_hours = EXCLUDED.duration_hours, "
                    "start_date = EXCLUDED.start_date, "
                    "end_date = EXCLUDED.end_date, "
                    "status = EXCLUDED.status, "
                    "updated_date = NOW()",
                    contractor_id, project_id, requisition_id, role_id, 
                    bill_rate, pay_rate, burden_rate, duration_hours, start_date, end_date, status
                );
            }
            
            std::cout << "Loaded contractor " << contractor_id << " (status: " << status << ")" << std::endl;
        }
        
        target_txn.commit();
        std::cout << "ETL complete! " << source_contractors.size() << " contractors synchronized." << std::endl;
        
    } catch (const std::exception &e) {
        std::cerr << "ETL Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}