#include <iostream>
#include <pqxx/pqxx>
#include <algorithm>
#include <cctype>
#include <unordered_map>
#include "db_config.h"  // ADD THIS LINE

// Mapping for countries to their canonical names
const std::unordered_map<std::string, std::string> canonicalCountries = {
    {"usa", "United States"},
    {"u.s.a", "United States"},
    {"ca", "Canada"},
    {"uk", "United Kingdom"},
    {"u.k.", "United Kingdom"},
    {"de", "Germany"},
    {"fr", "France"},
    {"in", "India"},
    {"au", "Australia"}
};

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

// Helper function: Normalize status
std::string normalizeStatus(std::string status) {
    status = trim(toLower(status));
    if (status == "active") return "active";
    if (status == "inactive") return "inactive";
    if (status == "prospect") return "prospect";
    return "archived";  // Default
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

// Helper function: Canonicalize country using the mapping from above
std::string canonicalizeCountry(std::string country) {
    country = trim(toLower(country));
    auto it = canonicalCountries.find(country);
    if (it != canonicalCountries.end()) {
        return it->second;
    }
    return toTitleCase(country);  // fallback
}

int main() {
    try {
        // CHANGED: Use environment variables instead of hardcoded passwords
        DbConfig config;
        
        // Connect to source database (messy data)
        pqxx::connection source_conn(config.getSourceConnectionString());
        
        // Connect to target database (clean data)
        pqxx::connection target_conn(config.getTargetConnectionString());
        
        std::cout << "Connected to both databases" << std::endl;
        
        // EXTRACT: Read from source
        pqxx::work source_txn(source_conn);
        pqxx::result source_accounts = source_txn.exec(
            "SELECT id, client_name, acct_status, industry, loc FROM client_accounts"
        );
        
        std::cout << "Extracted " << source_accounts.size() << " accounts from source" << std::endl;
        
        // TRANSFORM & LOAD: Process each account
        pqxx::work target_txn(target_conn);
        
        for (const auto& row : source_accounts) {
            // Extract
            int id = row["id"].as<int>();
            std::string name = row["client_name"].as<std::string>();
            std::string status = row["acct_status"].as<std::string>();
            std::string industry = row["industry"].as<std::string>();
            std::string country = row["loc"].as<std::string>();
            
            // Transform
            name = trim(name);
            status = normalizeStatus(status);
            industry = toTitleCase(trim(industry));
            country = canonicalizeCountry(country);
            
            // Load (INSERT or UPDATE)
            target_txn.exec_params(  // CHANGED: exec → exec_params
                "INSERT INTO accounts (account_id, account_name, status, industry, country) "
                "VALUES ($1, $2, $3::account_status, $4, $5) "
                "ON CONFLICT (account_id) DO UPDATE SET "
                "account_name = EXCLUDED.account_name, "
                "status = EXCLUDED.status, "
                "industry = EXCLUDED.industry, "
                "country = EXCLUDED.country, "
                "updated_date = NOW()",
                id, name, status, industry, country
            );
            
            std::cout << "Loaded account: " << name << " (status: " << status << ")" << std::endl;
        }
        
        target_txn.commit();
        std::cout << "ETL complete! " << source_accounts.size() << " accounts synchronized." << std::endl;
        
    } catch (const std::exception &e) {
        std::cerr << "ETL Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}