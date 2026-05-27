#define _CRT_SECURE_NO_WARNINGS
#include "../etl/db_config.h"
#include <jwt-cpp/jwt.h> // <--- 1. Add this include
#include "api_LoginController.h"
#include <drogon/drogon.h>
#include <drogon/utils/Utilities.h>
#include <pqxx/pqxx>

#include "../filters/JwtFilter.h"
#include <jwt-cpp/traits/nlohmann-json/traits.h> // The "glue" between JWT and JSON
using namespace api;

void LoginController::login(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) {
        Json::Value err;
        err["error"] = "Invalid or missing JSON body";
        auto resp = drogon::HttpResponse::newHttpJsonResponse(err);
        resp->setStatusCode(drogon::k400BadRequest);
        return callback(resp);
    }

    if (!json->isMember("email") || !json->isMember("password")) {
        Json::Value err;
        err["error"] = "Missing email or password";
        auto resp = drogon::HttpResponse::newHttpJsonResponse(err);
        resp->setStatusCode(drogon::k400BadRequest);
        return callback(resp);
    }

    // #region agent log
    LOG_INFO << "LoginController::login request received";
    // #endregion
    try {
        std::string email = (*json)["email"].asString();
        std::string password = (*json)["password"].asString();
        std::string hashedPassword = drogon::utils::getSha256(password);
        ::DbConfig config;
        // #region agent log
        LOG_INFO << "LoginController::login DbConfig done";
        // #endregion
        pqxx::connection conn(config.getTargetConnectionString());
        // #region agent log
        LOG_INFO << "LoginController::login DB connection done";
        // #endregion
        pqxx::work txn(conn);

        auto res = txn.exec(
            "SELECT user_id, user_name, access_level, is_active FROM users "
            "WHERE LOWER(email) = LOWER($1) AND LOWER(password_hash) = LOWER($2)", 
            pqxx::params{email, hashedPassword}
        );

        if (res.empty()) {
            Json::Value err;
            err["error"] = "Invalid email or password";
            auto resp = drogon::HttpResponse::newHttpJsonResponse(err);
            resp->setStatusCode(drogon::k401Unauthorized);
            return callback(resp);
        }

        auto row = res[0];
        if (!row["is_active"].as<bool>()) {
            Json::Value err;
            err["error"] = "Account is deactivated";
            auto resp = drogon::HttpResponse::newHttpJsonResponse(err);
            resp->setStatusCode(drogon::k403Forbidden);
            return callback(resp);
        }

        // Update last_access
        txn.exec("UPDATE users SET last_access = CURRENT_TIMESTAMP WHERE user_id = $1", 
                 pqxx::params{row["user_id"].as<int>()});
        txn.commit();

        // --- 2. START JWT GENERATION ---
        // In production, move "MY_SECRET_KEY" to a config file/env variable
      const char* secret_env = std::getenv("JWT_SECRET");
std::string secret = secret_env ? secret_env : "DEFAULT_DEV_SECRET";

      // Define the trait type for cleaner code
    using traits = jwt::traits::nlohmann_json;

    

// FIX: Pass ONLY the traits. The builder will handle the clock.
auto token = jwt::create<traits>()
    .set_issuer("geco_ats")
    .set_type("JWS")
    .set_payload_claim("user_id", traits::value_type(std::to_string(row["user_id"].as<int>())))
    .set_payload_claim("access_level", traits::value_type(row["access_level"].as<std::string>()))
    .set_expires_at(std::chrono::system_clock::now() + std::chrono::hours{8})
    .sign(jwt::algorithm::hs256{secret});
        // --- END JWT GENERATION ---

       Json::Value userJson;
    userJson["token"] = token;
    userJson["user_id"] = row["user_id"].as<int>();
    userJson["user_name"] = row["user_name"].as<std::string>();
    userJson["access_level"] = row["access_level"].as<std::string>();
    // #region agent log
    LOG_INFO << "LoginController::login sending response";
    // #endregion
    callback(drogon::HttpResponse::newHttpJsonResponse(userJson));

    } catch (const std::exception &e) {
        LOG_ERROR << "LoginController::login error: " << e.what();
        Json::Value err;
        err["error"] = "Server error";
        auto resp = drogon::HttpResponse::newHttpJsonResponse(err);
        resp->setStatusCode(drogon::k500InternalServerError);
        callback(resp);
    }
}