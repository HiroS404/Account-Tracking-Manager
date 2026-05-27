#include "api_Contacts.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

static Json::Value rowToContact(const pqxx::row& row) {
    Json::Value contact;
    contact["contact_id"] = row["contact_id"].as<int>();
    contact["account_id"] = row["account_id"].as<int>();
    contact["name"]       = row["name"].as<std::string>();
    contact["is_primary"] = row["is_primary"].as<bool>();
    if (!row["role"].is_null())               contact["role"]               = row["role"].as<std::string>();
    if (!row["email"].is_null())              contact["email"]              = row["email"].as<std::string>();
    if (!row["phone"].is_null())              contact["phone"]              = row["phone"].as<std::string>();
    if (!row["phone_country_code"].is_null()) contact["phone_country_code"] = row["phone_country_code"].as<std::string>();
    if (!row["phone_type"].is_null())         contact["phone_type"]         = row["phone_type"].as<std::string>();
    contact["created_date"] = row["created_date"].as<std::string>();
    contact["updated_date"] = row["updated_date"].as<std::string>();
    return contact;
}

void Contacts::getByAccount(const HttpRequestPtr &req,
                             std::function<void(const HttpResponsePtr &)> &&callback,
                             int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT account_id FROM accounts WHERE account_id = $1", pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Account not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        pqxx::result r = txn.exec(R"(
            SELECT contact_id, account_id, name, role, email, phone, phone_country_code, phone_type,
                   is_primary, created_date, updated_date
            FROM account_contacts
            WHERE account_id = $1
            ORDER BY is_primary DESC, contact_id ASC
        )", pqxx::params{id});

        Json::Value contacts(Json::arrayValue);
        for (const auto& row : r)
            contacts.append(rowToContact(row));

        Json::Value response;
        response["count"]    = static_cast<int>(r.size());
        response["contacts"] = contacts;
        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Contacts::create(const HttpRequestPtr &req,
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

        if (!body.isMember("name") || body["name"].asString().empty()) {
            Json::Value error;
            error["error"] = "name is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT account_id FROM accounts WHERE account_id = $1", pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Account not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        pqxx::params p;
        p.append(id);
        p.append(body["name"].asString());
        p.append(body.isMember("role") && !body["role"].isNull()
            ? std::optional<std::string>(body["role"].asString()) : std::nullopt);
        p.append(body.isMember("email") && !body["email"].isNull()
            ? std::optional<std::string>(body["email"].asString()) : std::nullopt);
        p.append(body.isMember("phone") && !body["phone"].isNull()
            ? std::optional<std::string>(body["phone"].asString()) : std::nullopt);
        p.append(body.isMember("phone_country_code") && !body["phone_country_code"].isNull()
            ? std::optional<std::string>(body["phone_country_code"].asString()) : std::nullopt);
        p.append(body.isMember("phone_type") && !body["phone_type"].isNull()
            ? std::optional<std::string>(body["phone_type"].asString()) : std::nullopt);
        p.append(body.isMember("is_primary") ? body["is_primary"].asBool() : false);

        pqxx::result r = txn.exec(R"(
            INSERT INTO account_contacts (account_id, name, role, email, phone, phone_country_code, phone_type, is_primary)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING contact_id, account_id, name, role, email, phone, phone_country_code, phone_type,
                      is_primary, created_date, updated_date
        )", p);

        txn.commit();

        auto resp = HttpResponse::newHttpJsonResponse(rowToContact(r[0]));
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

void Contacts::update(const HttpRequestPtr &req,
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

        auto check = txn.exec("SELECT contact_id FROM account_contacts WHERE contact_id = $1", pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Contact not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        std::string set_clause;
        pqxx::params p;
        int param_idx = 1;

        auto appendField = [&](const std::string& col) {
            if (!set_clause.empty()) set_clause += ", ";
            set_clause += col + " = $" + std::to_string(param_idx++);
        };

        if (body.isMember("name")) {
            appendField("name");
            p.append(body["name"].asString());
        }
        if (body.isMember("role")) {
            appendField("role");
            p.append(body["role"].isNull() ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["role"].asString()));
        }
        if (body.isMember("email")) {
            appendField("email");
            p.append(body["email"].isNull() ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["email"].asString()));
        }
        if (body.isMember("phone")) {
            appendField("phone");
            p.append(body["phone"].isNull() ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["phone"].asString()));
        }
        if (body.isMember("phone_country_code")) {
            appendField("phone_country_code");
            p.append(body["phone_country_code"].isNull() ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["phone_country_code"].asString()));
        }
        if (body.isMember("phone_type")) {
            appendField("phone_type");
            p.append(body["phone_type"].isNull() ? std::optional<std::string>(std::nullopt) : std::optional<std::string>(body["phone_type"].asString()));
        }
        if (body.isMember("is_primary")) {
            appendField("is_primary");
            p.append(body["is_primary"].asBool());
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
        std::string sql = "UPDATE account_contacts SET " + set_clause +
                          ", updated_date = NOW() WHERE contact_id = $" + std::to_string(param_idx) +
                          " RETURNING contact_id, account_id, name, role, email, phone, phone_country_code,"
                          " phone_type, is_primary, created_date, updated_date";

        pqxx::result r = txn.exec(sql, p);
        txn.commit();

        callback(HttpResponse::newHttpJsonResponse(rowToContact(r[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Contacts::remove(const HttpRequestPtr &req,
                       std::function<void(const HttpResponsePtr &)> &&callback,
                       int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT contact_id FROM account_contacts WHERE contact_id = $1", pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Contact not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        txn.exec("DELETE FROM account_contacts WHERE contact_id = $1", pqxx::params{id});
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
