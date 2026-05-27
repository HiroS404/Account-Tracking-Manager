#define _CRT_SECURE_NO_WARNINGS
#include "api_AdminController.h"
#include "../etl/db_config.h"
#include <drogon/HttpResponse.h>
#include <drogon/utils/Utilities.h>
#include <pqxx/pqxx>


using namespace api;

// Helper to create responses quickly
drogon::HttpResponsePtr createErrorResponse(drogon::HttpStatusCode code, const std::string &msg) {
    auto resp = drogon::HttpResponse::newHttpResponse();
    resp->setStatusCode(code);
    resp->setBody(msg);
    return resp;
}

void AdminController::getAdmins(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        ::DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);
        
        auto result = txn.exec(
            "SELECT user_id, email, user_name, access_level, is_active, last_access "
            "FROM users ORDER BY user_id DESC"
        );
        
        auto userId = req->attributes()->get<std::string>("user_id");
LOG_DEBUG << "Admin request authorized for user: " << userId;

        Json::Value root(Json::arrayValue);
        for (const auto &row : result) {
            Json::Value item;
            item["user_id"] = row["user_id"].as<int>();
            item["email"] = row["email"].c_str();
            item["user_name"] = row["user_name"].c_str();
            item["access_level"] = row["access_level"].c_str();
            item["is_active"] = row["is_active"].as<bool>();
            item["last_access"] = row["last_access"].is_null() ? "" : row["last_access"].c_str();
            root.append(item);
        }
        callback(drogon::HttpResponse::newHttpJsonResponse(root));
    } catch (const std::exception &e) {
        callback(createErrorResponse(drogon::k500InternalServerError, e.what()));
    }
}

void AdminController::createAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    auto json = req->getJsonObject();
    if (!json) return callback(createErrorResponse(drogon::k400BadRequest, "Invalid JSON"));
    //not safe
// std::string performerIdStr = req->getHeader("X-Performer-Id");
//     int performerId = performerIdStr.empty() ? 0 : std::stoi(performerIdStr);

std::string performerIdStr = req->attributes()->get<std::string>("user_id");
    int performerId = std::stoi(performerIdStr);
    
    try {
        ::DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);
        
        std::string email = (*json)["email"].asString();
        std::string user_name = (*json)["user_name"].asString(); 
        std::string access_level = (*json)["access_level"].asString(); 
        std::string plainPassword = (*json)["password"].asString();
        std::string hashedPassword = drogon::utils::getSha256(plainPassword);

        // Modern pqxx syntax: exec(query, params)
        auto result = txn.exec(
            "INSERT INTO users (email, user_name, password_hash, access_level, is_active) "
            "VALUES ($1, $2, $3, $4::access_level_type, $5) RETURNING user_id",
            pqxx::params{email, user_name, hashedPassword, access_level, true}
        );
        
        int newUserId = result[0]["user_id"].as<int>();

        txn.exec(
            "INSERT INTO users_audit_log (user_id, action, resource_type, resource_id, details) "
            "VALUES ($1, $2, $3, $4, $5)",
            pqxx::params{
                performerId,
                "CREATE_USER",
                "USER_ACCOUNT",
                std::to_string(newUserId),
                "{\"user_name\": \"" + user_name + "\", \"email\": \"" + email + "\"}"
            }
        );
        
        txn.commit();
        
        Json::Value res; 
        res["status"] = "ok";
        res["user_id"] = newUserId;
        callback(drogon::HttpResponse::newHttpJsonResponse(res));

    } catch (const pqxx::sql_error &e) {
        if (std::string(e.sqlstate()) == "23505") {
            std::string errorMsg = e.what();
            std::string userFriendlyMsg = "Account already exists.";
            if (errorMsg.find("users_user_name_key") != std::string::npos) userFriendlyMsg = "Username already taken.";
            else if (errorMsg.find("users_email_key") != std::string::npos) userFriendlyMsg = "Email already registered.";
            callback(createErrorResponse(drogon::k409Conflict, userFriendlyMsg));
        } else {
            callback(createErrorResponse(drogon::k500InternalServerError, "Database error."));
        }
    }
}

void AdminController::deleteAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id) {
    //not safe
    // std::string performerIdStr = req->getHeader("X-Performer-Id");
    // int performerId = performerIdStr.empty() ? 0 : std::stoi(performerIdStr);
    std::string performerIdStr = req->attributes()->get<std::string>("user_id");
    int performerId = std::stoi(performerIdStr);
    try {
        ::DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);
        
        // 1. Fetch BOTH user_name and email before the user is deleted
        auto res = txn.exec("SELECT user_name, email FROM users WHERE user_id = $1", pqxx::params{id});
        
        if (res.empty()) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k204NoContent);
            return callback(resp);
        }

        std::string targetUser = res[0]["user_name"].as<std::string>();
        std::string targetEmail = res[0]["email"].as<std::string>();

        // 2. Insert into audit log with the email included in the JSON string
        txn.exec(
            "INSERT INTO users_audit_log (user_id, action, resource_type, resource_id, details) "
            "VALUES ($1, $2, $3, $4, $5)",
            pqxx::params{
                performerId, 
                "DELETE_USER", 
                "USER_ACCOUNT", 
                std::to_string(id), 
                "{\"user_name\": \"" + targetUser + "\", \"email\": \"" + targetEmail + "\"}" 
            }
        );

        // 3. Perform the actual deletion
        txn.exec("DELETE FROM users WHERE user_id = $1", pqxx::params{id});
        txn.commit();
        
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->setStatusCode(drogon::k204NoContent);
        callback(resp);
    } catch (const std::exception &e) {
        callback(createErrorResponse(drogon::k500InternalServerError, e.what()));
    }
}

void AdminController::updateAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id) {
    auto json = req->getJsonObject();
    if (!json) return callback(createErrorResponse(drogon::k400BadRequest, "Invalid JSON"));
        // not safe
    // std::string performerIdStr = req->getHeader("X-Performer-Id");
    // int performerId = performerIdStr.empty() ? 0 : std::stoi(performerIdStr);
    std::string performerIdStr = req->attributes()->get<std::string>("user_id");
    int performerId = std::stoi(performerIdStr);
    try {
        ::DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        // 1. Fetch the existing email so we can include it in the audit log
        auto findRes = txn.exec("SELECT email FROM users WHERE user_id = $1", pqxx::params{id});
        std::string currentEmail = findRes.empty() ? "N/A" : findRes[0]["email"].as<std::string>();

        std::string user_name = json->get("user_name", "").asString();
        std::string access_level = json->get("access_level", "manager").asString(); 
        std::string password = json->get("password", "").asString();

        // 2. Perform the update
        txn.exec(
            "UPDATE users SET user_name = $1, access_level = $2::access_level_type WHERE user_id = $3",
            pqxx::params{user_name, access_level, id}
        );

        if (!password.empty()) {
            std::string hashedPassword = drogon::utils::getSha256(password);
            txn.exec("UPDATE users SET password_hash = $1 WHERE user_id = $2", pqxx::params{hashedPassword, id});
        }

        // 3. Insert into audit log with BOTH user_name and email
        txn.exec(
            "INSERT INTO users_audit_log (user_id, action, resource_type, resource_id, details) "
            "VALUES ($1, $2, $3, $4, $5)",
            pqxx::params{
                performerId, 
                "UPDATE_USER", 
                "USER_ACCOUNT", 
                std::to_string(id), 
                "{\"user_name\": \"" + user_name + "\", \"email\": \"" + currentEmail + "\"}" 
            }
        );

        txn.commit();
        
        Json::Value res; 
        res["status"] = "ok";
        callback(drogon::HttpResponse::newHttpJsonResponse(res));

    } catch (const pqxx::sql_error &e) {
        if (std::string(e.sqlstate()) == "23505") {
            callback(createErrorResponse(drogon::k409Conflict, "This username or email is already in use."));
        } else {
            callback(createErrorResponse(drogon::k500InternalServerError, "Database error."));
        }
    } catch (const std::exception &e) {
        callback(createErrorResponse(drogon::k500InternalServerError, e.what()));
    }
}