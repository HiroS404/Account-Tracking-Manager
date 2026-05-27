#include "api_Consultants.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

static const char* SELECT_CONSULTANT = R"(
    SELECT
        c.consultant_id, c.project_id, c.requisition_id, c.role_id, c.talent_id,
        c.bill_rate, c.buy_rate, c.de_minimis, c.duration_months,
        c.start_date, c.end_date,
        CASE
            WHEN c.status::text = 'terminated' THEN 'terminated'
            WHEN c.end_date IS NOT NULL AND c.end_date <= CURRENT_DATE THEN 'ended'
            ELSE 'active'
        END AS status,
        c.created_date, c.updated_date,
        p.project_name,
        r.role_name, r.seniority::text,
        t.name AS talent_name
    FROM consultants c
    JOIN projects p      ON p.project_id      = c.project_id
    JOIN roles r         ON r.role_id          = c.role_id
    JOIN requisitions rq ON rq.requisition_id  = c.requisition_id
    LEFT JOIN talents t  ON t.talent_id        = c.talent_id
)";

static Json::Value rowToConsultant(const pqxx::row& row) {
    Json::Value c;
    c["consultant_id"]  = row["consultant_id"].as<int>();
    c["project_id"]     = row["project_id"].as<int>();
    c["project_name"]   = row["project_name"].as<std::string>();
    c["requisition_id"] = row["requisition_id"].as<int>();
    c["role_id"]        = row["role_id"].as<int>();
    c["role_name"]      = row["role_name"].as<std::string>();
    if (!row["seniority"].is_null())
        c["seniority"]  = row["seniority"].as<std::string>();
    if (!row["talent_id"].is_null())
        c["talent_id"]  = row["talent_id"].as<int>();
    if (!row["talent_name"].is_null())
        c["talent_name"] = row["talent_name"].as<std::string>();
    if (!row["bill_rate"].is_null())
        c["bill_rate"]   = row["bill_rate"].as<double>();
    if (!row["buy_rate"].is_null())
        c["buy_rate"]    = row["buy_rate"].as<double>();
    if (!row["de_minimis"].is_null())
        c["de_minimis"]  = row["de_minimis"].as<double>();
    if (!row["duration_months"].is_null())
        c["duration_months"] = row["duration_months"].as<int>();
    if (!row["start_date"].is_null())
        c["start_date"] = row["start_date"].as<std::string>();
    if (!row["end_date"].is_null())
        c["end_date"]   = row["end_date"].as<std::string>();
    c["status"]        = row["status"].as<std::string>();
    c["created_date"]  = row["created_date"].as<std::string>();
    c["updated_date"]  = row["updated_date"].as<std::string>();
    return c;
}

void Consultants::getByRequisition(const HttpRequestPtr &req,
                                   std::function<void(const HttpResponsePtr &)> &&callback,
                                   int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        std::string sql = std::string(SELECT_CONSULTANT) +
                          " WHERE c.requisition_id = $1 ORDER BY c.consultant_id";
        pqxx::result r = txn.exec(sql, pqxx::params{id});

        Json::Value consultants(Json::arrayValue);
        for (const auto& row : r)
            consultants.append(rowToConsultant(row));

        Json::Value response;
        response["count"]       = static_cast<int>(r.size());
        response["consultants"] = consultants;
        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Consultants::create(const HttpRequestPtr &req,
                         std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        auto jsonPtr = req->getJsonObject();
        if (!jsonPtr) {
            Json::Value error;
            error["error"] = "Request body must be JSON";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }
        const Json::Value &body = *jsonPtr;

        for (const char* field : {"project_id", "requisition_id", "role_id"}) {
            if (!body.isMember(field) || body[field].isNull()) {
                Json::Value error;
                error["error"] = std::string(field) + " is required";
                auto resp = HttpResponse::newHttpJsonResponse(error);
                resp->setStatusCode(k400BadRequest);
                callback(resp);
                return;
            }
        }

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::params p;
        p.append(body["project_id"].asInt());
        p.append(body["requisition_id"].asInt());
        p.append(body["role_id"].asInt());
        p.append(body.isMember("talent_id") && !body["talent_id"].isNull()
                     ? std::optional<int>(body["talent_id"].asInt()) : std::nullopt);
        p.append(body.isMember("bill_rate") && !body["bill_rate"].isNull()
                     ? std::optional<double>(body["bill_rate"].asDouble()) : std::nullopt);
        p.append(body.isMember("buy_rate") && !body["buy_rate"].isNull()
                     ? std::optional<double>(body["buy_rate"].asDouble()) : std::nullopt);
        p.append(body.isMember("de_minimis") && !body["de_minimis"].isNull()
                     ? std::optional<double>(body["de_minimis"].asDouble()) : std::nullopt);
        p.append(body.isMember("duration_months") && !body["duration_months"].isNull()
                     ? std::optional<int>(body["duration_months"].asInt()) : std::nullopt);
        p.append(body.isMember("start_date") && !body["start_date"].isNull()
                     ? std::optional<std::string>(body["start_date"].asString()) : std::nullopt);
        p.append(body.isMember("end_date") && !body["end_date"].isNull()
                     ? std::optional<std::string>(body["end_date"].asString()) : std::nullopt);
        p.append(body.isMember("status") && !body["status"].isNull()
                     ? body["status"].asString() : std::string("active"));

        pqxx::result r = txn.exec(R"(
            INSERT INTO consultants
                (project_id, requisition_id, role_id, talent_id,
                 bill_rate, buy_rate, de_minimis, duration_months,
                 start_date, end_date, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING consultant_id
        )", p);

        txn.commit();

        int new_id = r[0]["consultant_id"].as<int>();

        DbConfig config2;
        pqxx::connection conn2(config2.getTargetConnectionString());
        pqxx::work txn2(conn2);
        std::string sql = std::string(SELECT_CONSULTANT) + " WHERE c.consultant_id = $1";
        pqxx::result r2 = txn2.exec(sql, pqxx::params{new_id});

        auto resp = HttpResponse::newHttpJsonResponse(rowToConsultant(r2[0]));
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

void Consultants::update(const HttpRequestPtr &req,
                         std::function<void(const HttpResponsePtr &)> &&callback,
                         int id) {
    try {
        auto jsonPtr = req->getJsonObject();
        if (!jsonPtr) {
            Json::Value error;
            error["error"] = "Request body must be JSON";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }
        const Json::Value &body = *jsonPtr;

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT consultant_id FROM consultants WHERE consultant_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Consultant not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        std::string set_clause;
        pqxx::params p;
        int idx = 1;

        auto appendField = [&](const std::string& col) {
            if (!set_clause.empty()) set_clause += ", ";
            set_clause += col + " = $" + std::to_string(idx++);
        };

        if (body.isMember("project_id"))     { appendField("project_id");     p.append(body["project_id"].asInt()); }
        if (body.isMember("requisition_id")) { appendField("requisition_id"); p.append(body["requisition_id"].asInt()); }
        if (body.isMember("role_id"))        { appendField("role_id");        p.append(body["role_id"].asInt()); }
        if (body.isMember("talent_id")) {
            appendField("talent_id");
            p.append(body["talent_id"].isNull()
                ? std::optional<int>(std::nullopt) : std::optional<int>(body["talent_id"].asInt()));
        }
        if (body.isMember("bill_rate")) {
            appendField("bill_rate");
            p.append(body["bill_rate"].isNull()
                ? std::optional<double>(std::nullopt) : std::optional<double>(body["bill_rate"].asDouble()));
        }
        if (body.isMember("buy_rate")) {
            appendField("buy_rate");
            p.append(body["buy_rate"].isNull()
                ? std::optional<double>(std::nullopt) : std::optional<double>(body["buy_rate"].asDouble()));
        }
        if (body.isMember("de_minimis")) {
            appendField("de_minimis");
            p.append(body["de_minimis"].isNull()
                ? std::optional<double>(std::nullopt) : std::optional<double>(body["de_minimis"].asDouble()));
        }
        if (body.isMember("duration_months")) {
            appendField("duration_months");
            p.append(body["duration_months"].isNull()
                ? std::optional<int>(std::nullopt) : std::optional<int>(body["duration_months"].asInt()));
        }
        if (body.isMember("start_date")) {
            appendField("start_date");
            p.append(body["start_date"].isNull()
                ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["start_date"].asString()));
        }
        if (body.isMember("end_date")) {
            appendField("end_date");
            p.append(body["end_date"].isNull()
                ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["end_date"].asString()));
        }
        if (body.isMember("status")) {
            appendField("status");
            p.append(body["status"].isNull()
                ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["status"].asString()));
        }

        if (set_clause.empty()) {
            Json::Value error;
            error["error"] = "No valid fields provided for update";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        p.append(id);
        std::string sql = "UPDATE consultants SET " + set_clause +
                          ", updated_date = NOW() WHERE consultant_id = $" + std::to_string(idx);
        txn.exec(sql, p);

        txn.commit();

        DbConfig config2;
        pqxx::connection conn2(config2.getTargetConnectionString());
        pqxx::work txn2(conn2);
        std::string sel = std::string(SELECT_CONSULTANT) + " WHERE c.consultant_id = $1";
        pqxx::result r2 = txn2.exec(sel, pqxx::params{id});

        callback(HttpResponse::newHttpJsonResponse(rowToConsultant(r2[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Consultants::remove(const HttpRequestPtr &req,
                         std::function<void(const HttpResponsePtr &)> &&callback,
                         int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT consultant_id FROM consultants WHERE consultant_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Consultant not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        txn.exec("DELETE FROM consultants WHERE consultant_id = $1", pqxx::params{id});
        txn.commit();

        auto resp = HttpResponse::newHttpResponse();
        resp->setStatusCode(k204NoContent);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}