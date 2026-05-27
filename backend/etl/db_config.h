#pragma once
#include <string>
#include <cstdlib>
#include <fstream>
#include <unordered_map>

class DbConfig {
private:
    std::unordered_map<std::string, std::string> env_vars;
    
    void loadEnvFile(const std::string& filepath) {
        std::ifstream file(filepath);
        if (!file.is_open()) {
            // .env file is optional, fall back to system environment
            return;
        }
        
        std::string line;
        while (std::getline(file, line)) {
            // Skip empty lines and comments
            if (line.empty() || line[0] == '#') continue;
            
            // Parse KEY=VALUE
            size_t pos = line.find('=');
            if (pos != std::string::npos) {
                std::string key = line.substr(0, pos);
                std::string value = line.substr(pos + 1);
                
                // Trim whitespace
                key.erase(0, key.find_first_not_of(" \t\r\n"));
                key.erase(key.find_last_not_of(" \t\r\n") + 1);
                value.erase(0, value.find_first_not_of(" \t\r\n"));
                value.erase(value.find_last_not_of(" \t\r\n") + 1);
                
                env_vars[key] = value;
            }
        }
    }
    
    std::string getEnv(const std::string& key) const {
        // First check .env file
        auto it = env_vars.find(key);
        if (it != env_vars.end()) {
            return it->second;
        }
        
        // Fall back to system environment variable
        const char* value = std::getenv(key.c_str());
        if (value != nullptr) {
            return std::string(value);
        }
        
        throw std::runtime_error("Environment variable not found: " + key);
    }

public:
    DbConfig() {
        loadEnvFile(".env");
    }
    
    std::string getSourceConnectionString() const {
        return "host=" + getEnv("SOURCE_DB_HOST") +
               " port=" + getEnv("SOURCE_DB_PORT") +
               " user=" + getEnv("SOURCE_DB_USER") +
               " password=" + getEnv("SOURCE_DB_PASSWORD") +
               " dbname=" + getEnv("SOURCE_DB_NAME");
    }
    
    std::string getTargetConnectionString() const {
        return "host=" + getEnv("TARGET_DB_HOST") +
               " port=" + getEnv("TARGET_DB_PORT") +
               " user=" + getEnv("TARGET_DB_USER") +
               " password=" + getEnv("TARGET_DB_PASSWORD") +
               " dbname=" + getEnv("TARGET_DB_NAME");
    }
};