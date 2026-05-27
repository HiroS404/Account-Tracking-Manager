#pragma once

#include <drogon/HttpFilter.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <jwt-cpp/jwt.h>
#include <jwt-cpp/traits/nlohmann-json/traits.h>
#include <fstream>
#include <cstdlib>
#include <chrono>

// No namespace wrapper - keep it simple
class JwtFilter : public drogon::HttpFilter<JwtFilter> {
public:
static constexpr bool isAutoCreation = false;
    // This defines the filter name for the class itself
    JwtFilter() {}

    void doFilter(const drogon::HttpRequestPtr &req,
                  drogon::FilterCallback &&fcb,
                  drogon::FilterChainCallback &&fccb) override {
        

    //                 // 1. use this for bypasising token, for dev mode
    //              // This checks if the request is coming from your own machine
    // if (req->peerAddr().toIp() == "127.0.0.1" || req->peerAddr().toIp() == "::1") {
    //     req->attributes()->insert("user_id", "17"); 
    //     fccb(); 
    //     return;
    // }
     //END OF BYPASS------------

     
    // prodcution REady process JWT 
        auto authHeader = req->getHeader("Authorization");

        // #region agent log
        {
            const char* logPath = std::getenv("DEBUG_LOG_PATH");
            if (logPath) {
                std::string prefix = authHeader.size() >= 7 ? authHeader.substr(0, 7) : (authHeader.empty() ? "empty" : "short");
                long long ts = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::system_clock::now().time_since_epoch()).count();
                std::string line = "{\"location\":\"JwtFilter.h:doFilter\",\"message\":\"auth header\",\"data\":{\"hasAuth\":" + std::string(authHeader.empty() ? "false" : "true") + ",\"authLen\":" + std::to_string(authHeader.size()) + ",\"prefix\":\"" + prefix + "\"},\"timestamp\":" + std::to_string(ts) + ",\"hypothesisId\":\"H1\"}\n";
                std::ofstream f(logPath, std::ios::app);
                if (f) f << line;
            }
        }
        // #endregion

        if (authHeader.empty() || authHeader.length() < 7 || authHeader.substr(0, 7) != "Bearer ") {
            auto res = drogon::HttpResponse::newHttpResponse();
            res->setStatusCode(drogon::k401Unauthorized);
            fcb(res);
            return;
        }

        std::string token = authHeader.substr(7);

        try {
            const char* secret_env = std::getenv("JWT_SECRET");
            std::string secret = secret_env ? secret_env : "DEFAULT_DEV_SECRET";
            using traits = jwt::traits::nlohmann_json;
            auto decoded = jwt::decode<traits>(token);
            
            auto verifier = jwt::verify<traits>()
                .allow_algorithm(jwt::algorithm::hs256{ secret })
                .with_issuer("company_ats");

            verifier.verify(decoded);

            auto userId = decoded.get_payload_claim("user_id").as_string();
            req->attributes()->insert("user_id", userId);

            fccb(); 
        } catch (...) {
            // #region agent log
            {
                const char* logPath = std::getenv("DEBUG_LOG_PATH");
                if (logPath) {
                    long long ts = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::system_clock::now().time_since_epoch()).count();
                    std::string line = "{\"location\":\"JwtFilter.h:doFilter\",\"message\":\"jwt_verify_failed\",\"data\":{},\"timestamp\":" + std::to_string(ts) + ",\"hypothesisId\":\"H3\"}\n";
                    std::ofstream f(logPath, std::ios::app);
                    if (f) f << line;
                }
            }
            // #endregion
            auto res = drogon::HttpResponse::newHttpResponse();
            res->setStatusCode(drogon::k401Unauthorized);
            fcb(res);
        }
    }
};