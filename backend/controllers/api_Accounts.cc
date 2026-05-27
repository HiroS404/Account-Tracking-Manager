#include "api_Accounts.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>
#include <sstream>

using namespace drogon;
using namespace api;

static const char* CONTACTS_SUBQUERY = R"(
    (SELECT COALESCE(
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'contact_id',        c.contact_id,
                'name',              c.name,
                'role',              c.role,
                'email',             c.email,
                'phone',             c.phone,
                'phone_country_code',c.phone_country_code,
                'is_primary',        c.is_primary
            ) ORDER BY c.is_primary DESC, c.contact_id ASC
        ),
        '[]'::json
    ) FROM account_contacts c WHERE c.account_id = a.account_id) AS contacts
)";

// Helper: serialize a full account row (with metrics) to JSON
static Json::Value rowToAccount(const pqxx::row& row) {
    Json::Value account;
    account["account_id"]   = row["account_id"].as<int>();
    account["account_name"] = row["account_name"].as<std::string>();
    account["status"]       = row["status"].as<std::string>();

    if (!row["user_id"].is_null())  account["user_id"]  = row["user_id"].as<int>();
    if (!row["industry"].is_null()) account["industry"] = row["industry"].as<std::string>();
    if (!row["country"].is_null())  account["country"]  = row["country"].as<std::string>();

    account["created_date"] = row["created_date"].as<std::string>();
    account["updated_date"] = row["updated_date"].as<std::string>();

    account["total_revenue"]          = row["total_revenue"].is_null()          ? 0.0 : row["total_revenue"].as<double>();
    account["total_margin"]           = row["total_margin"].is_null()           ? 0.0 : row["total_margin"].as<double>();
    account["margin_percentage"]      = row["margin_percentage"].is_null()      ? 0.0 : row["margin_percentage"].as<double>();
    account["active_project_count"]   = row["active_project_count"].is_null()   ? 0   : row["active_project_count"].as<int>();
    account["existing_project_count"] = row["existing_project_count"].is_null() ? 0   : row["existing_project_count"].as<int>();
    account["finished_project_count"] = row["finished_project_count"].is_null() ? 0   : row["finished_project_count"].as<int>();
    account["active_placement_count"] = row["active_placement_count"].is_null() ? 0   : row["active_placement_count"].as<int>();
    account["apv_score"]              = row["apv_score"].is_null()              ? 0.0 : row["apv_score"].as<double>();
    account["tfi_score"]              = row["tfi_score"].is_null()              ? 0.0 : row["tfi_score"].as<double>();

    if (!row["snapshot_date"].is_null())
        account["snapshot_date"] = row["snapshot_date"].as<std::string>();

    // Parse contacts JSON array from correlated subquery
    std::string contacts_str = row["contacts"].is_null() ? "[]" : row["contacts"].as<std::string>();
    Json::CharReaderBuilder builder;
    Json::Value contacts;
    std::string errs;
    std::istringstream ss(contacts_str);
    Json::parseFromStream(builder, ss, &contacts, &errs);
    account["contacts"] = contacts;

    return account;
}

void Accounts::getAll(const HttpRequestPtr &req,
                      std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string start_date, end_date;
        if (params.count("start_date")) start_date = params.at("start_date");
        if (params.count("end_date"))   end_date   = params.at("end_date");

        pqxx::result r;

        if (!start_date.empty() && !end_date.empty()) {
            r = txn.exec(R"(
                SELECT
                    a.account_id, a.account_name,
                    CASE WHEN EXISTS (
                             SELECT 1 FROM projects p WHERE p.account_id = a.account_id
                             AND (
                                 (p.status = 'ongoing' AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE))
                                 OR p.status = 'on hold'
                             ))
                         THEN 'active' ELSE 'inactive' END AS status,
                    a.user_id, a.industry, a.country,
                    a.created_date, a.updated_date,
                    COALESCE(AVG(s.total_revenue), 0)                    AS total_revenue,
                    COALESCE(AVG(s.total_margin), 0)                     AS total_margin,
                    COALESCE(AVG(s.margin_percentage), 0)                AS margin_percentage,
                    COALESCE(ROUND(AVG(s.active_project_count)), 0)      AS active_project_count,
                    COALESCE(ROUND(AVG(s.active_placement_count)), 0)    AS active_placement_count,
                    COALESCE(AVG(s.apv_score), 0)                        AS apv_score,
                    COALESCE(AVG(s.tfi_score), 0)                        AS tfi_score,
                    MAX(s.snapshot_date)                                  AS snapshot_date,
                    (SELECT COUNT(*) FROM projects p
                     WHERE p.account_id = a.account_id
                       AND p.status = 'ongoing'
                       AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE)) AS existing_project_count,
                    (SELECT COUNT(*) FROM projects p
                     WHERE p.account_id = a.account_id
                       AND (p.status IN ('completed', 'cancelled', 'on hold')
                            OR (p.status = 'ongoing' AND p.end_date IS NOT NULL AND p.end_date <= CURRENT_DATE))) AS finished_project_count,
                    (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
                        'contact_id', c.contact_id, 'name', c.name, 'role', c.role,
                        'email', c.email, 'phone', c.phone,
                        'phone_country_code', c.phone_country_code, 'phone_type', c.phone_type,
                        'is_primary', c.is_primary
                    ) ORDER BY c.is_primary DESC, c.contact_id ASC), '[]'::json)
                    FROM account_contacts c WHERE c.account_id = a.account_id) AS contacts
                FROM accounts a
                LEFT JOIN account_metrics_snapshot s
                    ON s.account_id = a.account_id
                    AND s.snapshot_date >= $1
                    AND s.snapshot_date <= $2
                GROUP BY a.account_id, a.account_name,
                         a.user_id, a.industry, a.country,
                         a.created_date, a.updated_date
                ORDER BY a.account_name
            )", pqxx::params{start_date, end_date});
        } else {
            r = txn.exec(R"(
                SELECT
                    a.account_id, a.account_name,
                    CASE WHEN EXISTS (
                             SELECT 1 FROM projects p WHERE p.account_id = a.account_id
                             AND (
                                 (p.status = 'ongoing' AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE))
                                 OR p.status = 'on hold'
                             ))
                         THEN 'active' ELSE 'inactive' END AS status,
                    a.user_id, a.industry, a.country,
                    a.created_date, a.updated_date,
                    s.total_revenue, s.total_margin, s.margin_percentage,
                    s.active_project_count, s.active_placement_count,
                    s.apv_score, s.tfi_score, s.snapshot_date,
                    (SELECT COUNT(*) FROM projects p
                     WHERE p.account_id = a.account_id
                       AND p.status = 'ongoing'
                       AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE)) AS existing_project_count,
                    (SELECT COUNT(*) FROM projects p
                     WHERE p.account_id = a.account_id
                       AND (p.status IN ('completed', 'cancelled', 'on hold')
                            OR (p.status = 'ongoing' AND p.end_date IS NOT NULL AND p.end_date <= CURRENT_DATE))) AS finished_project_count,
                    (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
                        'contact_id', c.contact_id, 'name', c.name, 'role', c.role,
                        'email', c.email, 'phone', c.phone,
                        'phone_country_code', c.phone_country_code, 'phone_type', c.phone_type,
                        'is_primary', c.is_primary
                    ) ORDER BY c.is_primary DESC, c.contact_id ASC), '[]'::json)
                    FROM account_contacts c WHERE c.account_id = a.account_id) AS contacts
                FROM accounts a
                LEFT JOIN account_metrics_snapshot s ON s.account_id = a.account_id
                ORDER BY s.snapshot_date ASC, a.account_name ASC
            )");
        }

        Json::Value accounts(Json::arrayValue);
        for (const auto& row : r)
            accounts.append(rowToAccount(row));

        Json::Value response;
        response["count"]    = static_cast<int>(r.size());
        response["accounts"] = accounts;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Accounts::getById(const HttpRequestPtr &req,
                       std::function<void(const HttpResponsePtr &)> &&callback,
                       int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            SELECT
                a.account_id, a.account_name,
                CASE WHEN EXISTS (
                         SELECT 1 FROM projects p WHERE p.account_id = a.account_id
                         AND (
                             (p.status = 'ongoing' AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE))
                             OR p.status = 'on hold'
                         ))
                     THEN 'active' ELSE 'inactive' END AS status,
                a.user_id, a.industry, a.country,
                a.created_date, a.updated_date,
                s.total_revenue, s.total_margin, s.margin_percentage,
                s.active_project_count, s.active_placement_count,
                s.apv_score, s.tfi_score, s.snapshot_date,
                (SELECT COUNT(*) FROM projects p
                 WHERE p.account_id = a.account_id
                   AND p.status = 'ongoing'
                   AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE)) AS existing_project_count,
                (SELECT COUNT(*) FROM projects p
                 WHERE p.account_id = a.account_id
                   AND (p.status IN ('completed', 'cancelled', 'on hold')
                        OR (p.status = 'ongoing' AND p.end_date IS NOT NULL AND p.end_date <= CURRENT_DATE))) AS finished_project_count,
                (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
                    'contact_id', c.contact_id, 'name', c.name, 'role', c.role,
                    'email', c.email, 'phone', c.phone,
                    'phone_country_code', c.phone_country_code, 'is_primary', c.is_primary
                ) ORDER BY c.is_primary DESC, c.contact_id ASC), '[]'::json)
                FROM account_contacts c WHERE c.account_id = a.account_id) AS contacts
            FROM accounts a
            LEFT JOIN account_metrics_snapshot s
                ON s.account_id = a.account_id
                AND s.snapshot_date = (
                    SELECT MAX(snapshot_date)
                    FROM account_metrics_snapshot
                    WHERE account_id = a.account_id
                )
            WHERE a.account_id = $1
        )", pqxx::params{id});

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Account not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        callback(HttpResponse::newHttpJsonResponse(rowToAccount(r[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Accounts::getDailySnapshots(const HttpRequestPtr &req,
                                  std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string start_date, end_date;
        if (params.count("start_date")) start_date = params.at("start_date");
        if (params.count("end_date"))   end_date   = params.at("end_date");

        if (start_date.empty() || end_date.empty()) {
            Json::Value error;
            error["error"] = "start_date and end_date parameters required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        pqxx::result r = txn.exec(R"(
            SELECT
                a.account_id, a.account_name,
                s.snapshot_date,
                s.total_revenue, s.total_margin, s.margin_percentage,
                s.active_project_count, s.active_placement_count,
                s.apv_score, s.tfi_score
            FROM accounts a
            INNER JOIN account_metrics_snapshot s ON s.account_id = a.account_id
            WHERE s.snapshot_date >= $1
              AND s.snapshot_date <= $2
            ORDER BY s.snapshot_date, a.account_id
        )", pqxx::params{start_date, end_date});

        Json::Value snapshots(Json::arrayValue);
        for (const auto& row : r) {
            Json::Value snapshot;
            snapshot["account_id"]             = row["account_id"].as<int>();
            snapshot["account_name"]           = row["account_name"].as<std::string>();
            snapshot["snapshot_date"]          = row["snapshot_date"].as<std::string>();
            snapshot["total_revenue"]          = row["total_revenue"].as<double>();
            snapshot["total_margin"]           = row["total_margin"].as<double>();
            snapshot["margin_percentage"]      = row["margin_percentage"].as<double>();
            snapshot["active_project_count"]   = row["active_project_count"].as<int>();
            snapshot["active_placement_count"] = row["active_placement_count"].as<int>();
            snapshot["apv_score"]              = row["apv_score"].as<double>();
            snapshot["tfi_score"]              = row["tfi_score"].as<double>();
            snapshots.append(snapshot);
        }

        Json::Value response;
        response["count"]     = static_cast<int>(r.size());
        response["snapshots"] = snapshots;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Accounts::create(const HttpRequestPtr &req,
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

        if (!body.isMember("account_name") || body["account_name"].asString().empty()) {
            Json::Value error;
            error["error"] = "account_name is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        // Case-insensitive duplicate check
        pqxx::result dup = txn.exec(
            "SELECT account_id FROM accounts WHERE LOWER(account_name) = LOWER($1)",
            pqxx::params{body["account_name"].asString()});
        if (!dup.empty()) {
            Json::Value error;
            error["error"] = "An account with this name already exists";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k409Conflict);
            callback(resp);
            return;
        }

        pqxx::params p;
        p.append(body["account_name"].asString());
        p.append(body.isMember("user_id") && !body["user_id"].isNull()
                     ? std::optional<int>(body["user_id"].asInt()) : std::nullopt);
        p.append(body.isMember("industry") && !body["industry"].isNull()
                     ? std::optional<std::string>(body["industry"].asString()) : std::nullopt);
        p.append(body.isMember("country") && !body["country"].isNull()
                     ? std::optional<std::string>(body["country"].asString()) : std::nullopt);

        pqxx::result r = txn.exec(R"(
            INSERT INTO accounts (account_name, user_id, industry, country)
            VALUES ($1, $2, $3, $4)
            RETURNING account_id, account_name,
                      user_id, industry, country,
                      created_date, updated_date
        )", p);

        txn.commit();

        const auto& row = r[0];
        Json::Value account;
        account["account_id"]             = row["account_id"].as<int>();
        account["account_name"]           = row["account_name"].as<std::string>();
        account["status"]                 = "inactive"; // no projects yet on creation
        if (!row["user_id"].is_null())  account["user_id"]  = row["user_id"].as<int>();
        if (!row["industry"].is_null()) account["industry"] = row["industry"].as<std::string>();
        if (!row["country"].is_null())  account["country"]  = row["country"].as<std::string>();
        account["created_date"]           = row["created_date"].as<std::string>();
        account["updated_date"]           = row["updated_date"].as<std::string>();
        account["contacts"]               = Json::Value(Json::arrayValue);
        account["existing_project_count"] = 0;
        account["finished_project_count"] = 0;

        auto resp = HttpResponse::newHttpJsonResponse(account);
        resp->setStatusCode(k201Created);
        callback(resp);

    } catch (const pqxx::unique_violation &) {
        Json::Value error;
        error["error"] = "An account with this name already exists";
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k409Conflict);
        callback(resp);
    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Accounts::update(const HttpRequestPtr &req,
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

        auto check = txn.exec("SELECT account_id FROM accounts WHERE account_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Account not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        std::string set_clause;
        pqxx::params p;
        int param_idx = 1;

        auto appendField = [&](const std::string& col, const std::string& cast = "") {
            if (!set_clause.empty()) set_clause += ", ";
            set_clause += col + " = $" + std::to_string(param_idx++);
            if (!cast.empty()) set_clause += "::" + cast;
        };

        if (body.isMember("account_name")) {
            appendField("account_name");
            p.append(body["account_name"].asString());
        }
        if (body.isMember("user_id")) {
            appendField("user_id");
            p.append(body["user_id"].isNull()
                ? std::optional<int>(std::nullopt)
                : std::optional<int>(body["user_id"].asInt()));
        }
        if (body.isMember("industry")) {
            appendField("industry");
            p.append(body["industry"].isNull()
                ? std::optional<std::string>(std::nullopt)
                : std::optional<std::string>(body["industry"].asString()));
        }
        if (body.isMember("country")) {
            appendField("country");
            p.append(body["country"].isNull()
                ? std::optional<std::string>(std::nullopt)
                : std::optional<std::string>(body["country"].asString()));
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
        std::string sql = "UPDATE accounts SET " + set_clause +
                          ", updated_date = NOW() WHERE account_id = $" +
                          std::to_string(param_idx) +
                          " RETURNING account_id, account_name, status,"
                          " user_id, industry, country,"
                          " created_date, updated_date";

        pqxx::result r = txn.exec(sql, p);
        txn.commit();

        const auto& row = r[0];
        Json::Value account;
        account["account_id"]   = row["account_id"].as<int>();
        account["account_name"] = row["account_name"].as<std::string>();
        account["status"]       = row["status"].as<std::string>();
        if (!row["user_id"].is_null())  account["user_id"]  = row["user_id"].as<int>();
        if (!row["industry"].is_null()) account["industry"] = row["industry"].as<std::string>();
        if (!row["country"].is_null())  account["country"]  = row["country"].as<std::string>();
        account["created_date"] = row["created_date"].as<std::string>();
        account["updated_date"] = row["updated_date"].as<std::string>();

        callback(HttpResponse::newHttpJsonResponse(account));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Accounts::remove(const HttpRequestPtr &req,
                       std::function<void(const HttpResponsePtr &)> &&callback,
                       int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec("SELECT account_id FROM accounts WHERE account_id = $1",
                               pqxx::params{id});
        if (check.empty()) {
            Json::Value error;
            error["error"] = "Account not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        txn.exec("DELETE FROM consultants WHERE project_id IN (SELECT project_id FROM projects WHERE account_id = $1)", pqxx::params{id});
        txn.exec("DELETE FROM requisitions WHERE account_id = $1", pqxx::params{id});
        txn.exec("DELETE FROM projects WHERE account_id = $1", pqxx::params{id});
        txn.exec("DELETE FROM account_metrics_snapshot WHERE account_id = $1", pqxx::params{id});
        txn.exec("DELETE FROM accounts WHERE account_id = $1", pqxx::params{id});
        txn.commit();

        auto resp = HttpResponse::newHttpResponse();
        resp->setStatusCode(k204NoContent);
        callback(resp);

    } catch (const pqxx::foreign_key_violation &e) {
        Json::Value error;
        error["error"] = "Cannot delete account: it has associated projects or other records";
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k409Conflict);
        callback(resp);
    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}