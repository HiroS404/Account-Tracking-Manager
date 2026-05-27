#include "api_HealthCheck.h"
#include "../etl/db_config.h"
#include <iostream>
#include <pqxx/pqxx>

using namespace drogon;

namespace api{

void HealthCheck::getHealth(const drogon::HttpRequestPtr& req, std::function<void (const HttpResponsePtr &)> &&callback)
{
    Json::Value ret;
    
    try {
        std::cout << "libpqxx version: " << PQXX_VERSION << std::endl;

        DbConfig config;
        std::string connection_string = config.getTargetConnectionString();
        
        pqxx::connection c{connection_string};

        if (c.is_open()) {
            pqxx::work txn{c};
            pqxx::result r = txn.exec("SELECT version();");
            
            ret["status"] = "UP";
            ret["database"] = "healthy";
            ret["dbname"] = c.dbname();
            ret["db_version"] = r[0][0].as<std::string>();
            ret["pqxx_version"] = PQXX_VERSION;

            auto resp = HttpResponse::newHttpJsonResponse(ret);
            callback(resp);
        } else {
            ret["status"] = "DOWN";
            ret["reason"] = "Connection failed to open.";
            
            auto resp = HttpResponse::newHttpJsonResponse(ret);
            resp->setStatusCode(k500InternalServerError);
            callback(resp);
        }

    } catch (const std::exception &e) {
        ret["status"] = "DOWN";
        ret["error"] = e.what();

        auto resp = HttpResponse::newHttpJsonResponse(ret);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}
}