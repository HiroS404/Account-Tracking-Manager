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

// Helper function: Title Case
std::string toTitleCase(const std::string& str) {
    std::string result = trim(str);
    bool newWord = true;
    for (auto& c : result) {
        if (std::isspace(c)) {
            newWord = true;
        } else {
            c = newWord ? std::toupper(c) : std::tolower(c);
            newWord = false;
        }
    }
    return result;
}

// Helper function: Normalize seniority
std::string normalizeSeniority(std::string level) {
    level = trim(toLower(level));
    if (level == "junior" || level == "jr") return "junior";
    if (level == "mid" || level == "middle") return "mid";
    if (level == "senior" || level == "sr") return "senior";
    if (level == "lead") return "lead";
    if (level == "principal") return "principal";
    return "junior";  // Default
}

int main() {
    try {
        DbConfig config;
        
        pqxx::connection source_conn(config.getSourceConnectionString());
        pqxx::connection target_conn(config.getTargetConnectionString());
        
        std::cout << "Connected to both databases" << std::endl;
        
        // EXTRACT
        pqxx::work source_txn(source_conn);
        pqxx::result source_roles = source_txn.exec(
            "SELECT role_num, role_title, level FROM job_roles"
        );
        
        std::cout << "Extracted " << source_roles.size() << " roles from source" << std::endl;
        
        // TRANSFORM & LOAD
        pqxx::work target_txn(target_conn);
        
        for (const auto& row : source_roles) {
            int id = row["role_num"].as<int>();
            std::string role_name = toTitleCase(row["role_title"].as<std::string>());
            std::string seniority = normalizeSeniority(row["level"].as<std::string>());
            
            target_txn.exec_params(
                "INSERT INTO roles (role_id, role_name, seniority) "
                "VALUES ($1, $2, $3::seniority_level) "
                "ON CONFLICT (role_id) DO UPDATE SET "
                "role_name = EXCLUDED.role_name, "
                "seniority = EXCLUDED.seniority, "
                "updated_date = NOW()",
                id, role_name, seniority
            );
            
            std::cout << "Loaded role: " << role_name << " (" << seniority << ")" << std::endl;
        }
        
        target_txn.commit();
        std::cout << "ETL complete! " << source_roles.size() << " roles synchronized." << std::endl;
        
    } catch (const std::exception &e) {
        std::cerr << "ETL Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}