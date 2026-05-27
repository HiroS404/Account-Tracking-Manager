#include "api_CalculatorHistory.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

static Json::Value rowToCalcEntry(const pqxx::row& row) {
    Json::Value c;
    c["calc_id"]    = row["calc_id"].as<int>();
    c["user_id"]    = row["user_id"].as<int>();
    c["user_name"]  = row["user_name"].as<std::string>();
    if (!row["label"].is_null())
        c["label"]  = row["label"].as<std::string>();
    if (!row["inputs"].is_null())
        c["inputs"] = row["inputs"].as<std::string>();
    if (!row["result"].is_null())
        c["result"] = row["result"].as<double>();
    c["created_date"] = row["created_date"].as<std::string>();
    return c;
}

static const char* SELECT_CALC = R"(
    SELECT
        ch.calc_id, ch.user_id, ch.label, ch.inputs::text, ch.result, ch.created_date,
        u.user_name
    FROM calculator_history ch
    JOIN users u ON u.user_id = ch.user_id
)";

void CalculatorHistory::getAll(const HttpRequestPtr &req,
                               std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        pqxx::result r;

        if (params.find("user_id") != params.end()) {
            std::string sql = std::string(SELECT_CALC) +
                              " WHERE ch.user_id = $1 ORDER BY ch.created_date DESC";
            r = txn.exec(sql, pqxx::params{std::stoi(params.at("user_id"))});
        } else {
            std::string sql = std::string(SELECT_CALC) + " ORDER BY ch.created_date DESC";
            r = txn.exec(sql);
        }

        Json::Value entries(Json::arrayValue);
        for (const auto& row : r)
            entries.append(rowToCalcEntry(row));

        Json::Value response;
        response["count"]   = static_cast<int>(r.size());
        response["history"] = entries;
        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void CalculatorHistory::getById(const HttpRequestPtr &req,
                                std::function<void(const HttpResponsePtr &)> &&callback,
                                int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        std::string sql = std::string(SELECT_CALC) + " WHERE ch.calc_id = $1";
        pqxx::result r = txn.exec(sql, pqxx::params{id});

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Calculator history entry not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        callback(HttpResponse::newHttpJsonResponse(rowToCalcEntry(r[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void CalculatorHistory::create(const HttpRequestPtr &req,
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

        if (!body.isMember("user_id") || body["user_id"].isNull()) {
            Json::Value error;
            error["error"] = "user_id is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::params p;
        p.append(body["user_id"].asInt());
        p.append(body.isMember("label") && !body["label"].isNull()
                     ? std::optional<std::string>(body["label"].asString()) : std::nullopt);

        std::optional<std::string> inputs_str;
        if (body.isMember("inputs") && !body["inputs"].isNull()) {
            Json::StreamWriterBuilder wb;
            wb["indentation"] = "";
            inputs_str = Json::writeString(wb, body["inputs"]);
        }
        p.append(inputs_str);
        p.append(body.isMember("result") && !body["result"].isNull()
                     ? std::optional<double>(body["result"].asDouble()) : std::nullopt);

        pqxx::result r = txn.exec(R"(
            INSERT INTO calculator_history (user_id, label, inputs, result)
            VALUES ($1, $2, $3::jsonb, $4)
            RETURNING calc_id
        )", p);

        txn.commit();

        int new_id = r[0]["calc_id"].as<int>();

        DbConfig config2;
        pqxx::connection conn2(config2.getTargetConnectionString());
        pqxx::work txn2(conn2);
        std::string sql = std::string(SELECT_CALC) + " WHERE ch.calc_id = $1";
        pqxx::result r2 = txn2.exec(sql, pqxx::params{new_id});

        auto resp = HttpResponse::newHttpJsonResponse(rowToCalcEntry(r2[0]));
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

void CalculatorHistory::update(const HttpRequestPtr &req,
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

        auto check = txn.exec("SELECT calc_id FROM calculator_history WHERE calc_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Calculator history entry not found";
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

        if (body.isMember("label")) {
            appendField("label");
            p.append(body["label"].isNull()
                ? std::optional<std::string>(std::nullopt)
                : std::optional<std::string>(body["label"].asString()));
        }
        if (body.isMember("inputs")) {
            appendField("inputs");
            if (body["inputs"].isNull()) {
                p.append(std::optional<std::string>(std::nullopt));
            } else {
                Json::StreamWriterBuilder wb;
                wb["indentation"] = "";
                p.append(std::optional<std::string>(Json::writeString(wb, body["inputs"])));
            }
            std::string placeholder = "$" + std::to_string(idx - 1);
            size_t pos = set_clause.rfind(placeholder);
            set_clause.replace(pos, placeholder.size(), placeholder + "::jsonb");
        }
        if (body.isMember("result")) {
            appendField("result");
            p.append(body["result"].isNull()
                ? std::optional<double>(std::nullopt)
                : std::optional<double>(body["result"].asDouble()));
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
        std::string sql = "UPDATE calculator_history SET " + set_clause +
                          " WHERE calc_id = $" + std::to_string(idx);
        txn.exec(sql, p);
        txn.commit();

        DbConfig config2;
        pqxx::connection conn2(config2.getTargetConnectionString());
        pqxx::work txn2(conn2);
        std::string sel = std::string(SELECT_CALC) + " WHERE ch.calc_id = $1";
        pqxx::result r2 = txn2.exec(sel, pqxx::params{id});

        callback(HttpResponse::newHttpJsonResponse(rowToCalcEntry(r2[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void CalculatorHistory::remove(const HttpRequestPtr &req,
                               std::function<void(const HttpResponsePtr &)> &&callback,
                               int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT calc_id FROM calculator_history WHERE calc_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Calculator history entry not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        txn.exec("DELETE FROM calculator_history WHERE calc_id = $1", pqxx::params{id});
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