#include "api_Requisitions.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

void Requisitions::getByProject(const HttpRequestPtr &req,
                                 std::function<void(const HttpResponsePtr &)> &&callback,
                                 int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            SELECT
                r.requisition_id,
                r.amount,
                r.status,
                r.open_date,
                r.fill_date,
                r.qualified,
                r.created_date,
                r.updated_date,
                ro.role_id,
                ro.role_name,
                ro.seniority
            FROM requisitions r
            JOIN roles ro ON ro.role_id = r.role_id
            WHERE r.project_id = $1
            ORDER BY r.created_date DESC
        )", pqxx::params{id});

        Json::Value requisitions(Json::arrayValue);
        for (const auto& row : r) {
            Json::Value req_obj;
            req_obj["requisition_id"] = row["requisition_id"].as<int>();
            req_obj["amount"]         = row["amount"].as<int>();
            req_obj["qualified"]      = row["qualified"].as<int>();
            req_obj["role_id"]        = row["role_id"].as<int>();
            req_obj["role_name"]      = row["role_name"].as<std::string>();

            std::string db_status     = row["status"].as<std::string>();
            req_obj["status"]         = db_status;
            req_obj["status_display"] = (db_status == "filled")    ? "Filled"
                                      : (db_status == "not_filled") ? "Not Filled"
                                      : "Ongoing";

            if (!row["seniority"].is_null())  req_obj["seniority"]  = row["seniority"].as<std::string>();
            if (!row["open_date"].is_null())  req_obj["open_date"]  = row["open_date"].as<std::string>();
            if (!row["fill_date"].is_null())  req_obj["fill_date"]  = row["fill_date"].as<std::string>();
            req_obj["created_date"] = row["created_date"].as<std::string>();
            req_obj["updated_date"] = row["updated_date"].as<std::string>();
            requisitions.append(req_obj);
        }

        Json::Value response;
        response["count"]        = static_cast<int>(r.size());
        response["requisitions"] = requisitions;

        auto resp = HttpResponse::newHttpJsonResponse(response);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Requisitions::create(const HttpRequestPtr &req,
                           std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        auto body = req->getJsonObject();
        if (!body || !body->isMember("account_id") || !body->isMember("project_id") ||
            !body->isMember("role_id") || !body->isMember("amount")) {
            Json::Value error;
            error["error"] = "account_id, project_id, role_id, and amount are required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        int account_id = (*body)["account_id"].asInt();
        int project_id = (*body)["project_id"].asInt();
        int role_id    = (*body)["role_id"].asInt();
        int amount     = (*body)["amount"].asInt();
        int qualified  = body->isMember("qualified") ? (*body)["qualified"].asInt() : 0;

        std::string status_display = body->isMember("status") ? (*body)["status"].asString() : "ongoing";
        std::string status;
        if (status_display == "filled" || status_display == "Filled")           status = "filled";
        else if (status_display == "not_filled" || status_display == "Not Filled") status = "not_filled";
        else                                                                      status = "ongoing";

        std::string open_date = body->isMember("open_date") ? (*body)["open_date"].asString() : "";
        std::string fill_date = body->isMember("fill_date") ? (*body)["fill_date"].asString() : "";

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result ins = txn.exec(R"(
            INSERT INTO requisitions
                (account_id, project_id, role_id, amount, status, open_date, fill_date, qualified)
            VALUES
                ($1, $2, $3, $4, $5::requisition_status, NULLIF($6,'')::DATE, NULLIF($7,'')::DATE, $8)
            RETURNING requisition_id
        )", pqxx::params{account_id, project_id, role_id, amount, status, open_date, fill_date, qualified});

        int new_id = ins[0]["requisition_id"].as<int>();
        txn.commit();

        DbConfig config2;
        pqxx::connection conn2(config2.getTargetConnectionString());
        pqxx::work txn2(conn2);
        pqxx::result r = txn2.exec(R"(
            SELECT r.requisition_id, r.amount, r.status, r.open_date, r.fill_date,
                   r.qualified, r.created_date, r.updated_date,
                   ro.role_id, ro.role_name, ro.seniority
            FROM requisitions r
            JOIN roles ro ON ro.role_id = r.role_id
            WHERE r.requisition_id = $1
        )", pqxx::params{new_id});

        const auto& row = r[0];
        Json::Value req_obj;
        req_obj["requisition_id"]  = row["requisition_id"].as<int>();
        req_obj["amount"]          = row["amount"].as<int>();
        req_obj["qualified"]       = row["qualified"].as<int>();
        req_obj["role_id"]         = row["role_id"].as<int>();
        req_obj["role_name"]       = row["role_name"].as<std::string>();
        if (!row["seniority"].is_null()) req_obj["seniority"] = row["seniority"].as<std::string>();
        std::string db_status      = row["status"].as<std::string>();
        req_obj["status"]          = db_status;
        req_obj["status_display"]  = (db_status == "filled")    ? "Filled"
                                   : (db_status == "not_filled") ? "Not Filled"
                                   : "Ongoing";
        if (!row["open_date"].is_null()) req_obj["open_date"] = row["open_date"].as<std::string>();
        if (!row["fill_date"].is_null()) req_obj["fill_date"] = row["fill_date"].as<std::string>();
        req_obj["created_date"] = row["created_date"].as<std::string>();
        req_obj["updated_date"] = row["updated_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(req_obj);
        resp->setStatusCode(k201Created);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Requisitions::update(const HttpRequestPtr &req,
                           std::function<void(const HttpResponsePtr &)> &&callback,
                           int id) {
    try {
        auto body = req->getJsonObject();
        if (!body) {
            Json::Value error;
            error["error"] = "Invalid JSON body";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        std::string status = "";
        if (body->isMember("status")) {
            std::string s = (*body)["status"].asString();
            if (s == "filled" || s == "Filled")               status = "filled";
            else if (s == "not_filled" || s == "Not Filled")  status = "not_filled";
            else                                               status = "ongoing";
        }

        std::string open_date = body->isMember("open_date") ? (*body)["open_date"].asString() : "";
        std::string fill_date = body->isMember("fill_date") ? (*body)["fill_date"].asString() : "";
        int amount    = body->isMember("amount")    ? (*body)["amount"].asInt()    : -1;
        int qualified = body->isMember("qualified") ? (*body)["qualified"].asInt() : -1;

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            UPDATE requisitions SET
                status    = COALESCE(NULLIF($2,'')::requisition_status, status),
                open_date = COALESCE(NULLIF($3,'')::DATE, open_date),
                fill_date = COALESCE(NULLIF($4,'')::DATE, fill_date),
                amount    = CASE WHEN $5 >= 0 THEN $5 ELSE amount END,
                qualified = CASE WHEN $6 >= 0 THEN $6 ELSE qualified END,
                updated_date = NOW()
            WHERE requisition_id = $1
            RETURNING requisition_id, amount, status, open_date, fill_date, qualified, updated_date
        )", pqxx::params{id, status, open_date, fill_date, amount, qualified});

        txn.commit();

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Requisition not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        const auto& row = r[0];
        Json::Value req_obj;
        req_obj["requisition_id"]  = row["requisition_id"].as<int>();
        req_obj["amount"]          = row["amount"].as<int>();
        req_obj["qualified"]       = row["qualified"].as<int>();
        std::string db_status      = row["status"].as<std::string>();
        req_obj["status"]          = db_status;
        req_obj["status_display"]  = (db_status == "filled")    ? "Filled"
                                   : (db_status == "not_filled") ? "Not Filled"
                                   : "Ongoing";
        if (!row["open_date"].is_null()) req_obj["open_date"] = row["open_date"].as<std::string>();
        if (!row["fill_date"].is_null()) req_obj["fill_date"] = row["fill_date"].as<std::string>();
        req_obj["updated_date"] = row["updated_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(req_obj);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Requisitions::remove(const HttpRequestPtr &req,
                           std::function<void(const HttpResponsePtr &)> &&callback,
                           int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        txn.exec("DELETE FROM consultants WHERE requisition_id = $1", pqxx::params{id});

        pqxx::result r = txn.exec(
            "DELETE FROM requisitions WHERE requisition_id = $1 RETURNING requisition_id",
            pqxx::params{id});

        txn.commit();

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Requisition not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        Json::Value response;
        response["message"]        = "Requisition deleted successfully";
        response["requisition_id"] = id;

        auto resp = HttpResponse::newHttpJsonResponse(response);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}
