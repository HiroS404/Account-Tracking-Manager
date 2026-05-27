#include "api_Roles.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>
#include <json/json.h>

using namespace drogon;
using namespace api;

void Roles::getAll(const HttpRequestPtr &req,
                   std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string start_date = "";
        std::string end_date = "";

        if (params.find("start_date") != params.end()) start_date = params.at("start_date");
        if (params.find("end_date")   != params.end()) end_date   = params.at("end_date");

        pqxx::result r;

        if (!start_date.empty() && !end_date.empty()) {
            r = txn.exec(R"(
                SELECT
                    r.role_id,
                    r.role_name,
                    r.seniority,
                    r.salary_range_min,
                    r.salary_range_max,
                    r.created_date,
                    r.updated_date,
                    COALESCE(AVG(s.avg_time_to_fill), 0)         AS avg_time_to_fill,
                    COALESCE(AVG(s.avg_qualified_candidates), 0) AS avg_qualified_candidates,
                    COALESCE(AVG(s.tfi_score), 0)                AS tfi_score,
                    COALESCE(AVG(s.margin_per_hire), 0)          AS margin_per_hire,
                    MAX(s.snapshot_date)                         AS snapshot_date,
                    COUNT(t.talent_id) AS total_pool,
                    COUNT(t.talent_id) FILTER (
                        WHERE EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                    ) AS deployed,
                    COUNT(t.talent_id) FILTER (
                        WHERE NOT EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                    ) AS not_deployed
                FROM roles r
                LEFT JOIN role_metrics_snapshot s
                    ON s.role_id = r.role_id
                    AND s.snapshot_date >= $1
                    AND s.snapshot_date <= $2
                LEFT JOIN talents t ON t.role_id = r.role_id AND t.is_archived = false
                WHERE r.is_archived = false
                GROUP BY r.role_id, r.role_name, r.seniority, r.salary_range_min, r.salary_range_max,
                         r.created_date, r.updated_date
                ORDER BY r.role_name
            )", pqxx::params{start_date, end_date});
        } else {
            r = txn.exec(R"(
                SELECT
                    r.role_id,
                    r.role_name,
                    r.seniority,
                    r.salary_range_min,
                    r.salary_range_max,
                    r.created_date,
                    r.updated_date,
                    COALESCE(s.avg_time_to_fill, 0)         AS avg_time_to_fill,
                    COALESCE(s.avg_qualified_candidates, 0) AS avg_qualified_candidates,
                    COALESCE(s.tfi_score, 0)                AS tfi_score,
                    COALESCE(s.margin_per_hire, 0)          AS margin_per_hire,
                    s.snapshot_date,
                    COUNT(t.talent_id) AS total_pool,
                    COUNT(t.talent_id) FILTER (
                        WHERE EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                    ) AS deployed,
                    COUNT(t.talent_id) FILTER (
                        WHERE NOT EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                    ) AS not_deployed
                FROM roles r
                LEFT JOIN role_metrics_snapshot s
                    ON s.role_id = r.role_id
                    AND s.snapshot_date = (
                        SELECT MAX(snapshot_date) FROM role_metrics_snapshot WHERE role_id = r.role_id
                    )
                LEFT JOIN talents t ON t.role_id = r.role_id AND t.is_archived = false
                WHERE r.is_archived = false
                GROUP BY r.role_id, r.role_name, r.seniority, r.salary_range_min, r.salary_range_max,
                         r.created_date, r.updated_date,
                         s.avg_time_to_fill, s.avg_qualified_candidates,
                         s.tfi_score, s.margin_per_hire, s.snapshot_date
                ORDER BY r.role_name
            )");
        }

        Json::Value roles(Json::arrayValue);

        for (const auto& row : r) {
            Json::Value role;
            role["role_id"]   = row["role_id"].as<int>();
            role["role_name"] = row["role_name"].as<std::string>();

            if (!row["seniority"].is_null())
                role["seniority"] = row["seniority"].as<std::string>();

            role["salary_range_min"] = row["salary_range_min"].is_null() ? 0.0 : row["salary_range_min"].as<double>();
            role["salary_range_max"] = row["salary_range_max"].is_null() ? 0.0 : row["salary_range_max"].as<double>();

            role["created_date"] = row["created_date"].as<std::string>();
            role["updated_date"] = row["updated_date"].as<std::string>();

            role["avg_time_to_fill"]         = row["avg_time_to_fill"].as<double>();
            role["avg_qualified_candidates"] = row["avg_qualified_candidates"].as<double>();
            role["tfi_score"]                = row["tfi_score"].as<double>();
            role["margin_per_hire"]          = row["margin_per_hire"].as<double>();
            role["total_pool"]               = row["total_pool"].as<int>();
            role["deployed"]                 = row["deployed"].as<int>();
            role["not_deployed"]             = row["not_deployed"].as<int>();

            if (!row["snapshot_date"].is_null())
                role["snapshot_date"] = row["snapshot_date"].as<std::string>();

            roles.append(role);
        }

        Json::Value response;
        response["count"] = static_cast<int>(r.size());
        response["roles"] = roles;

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

void Roles::getById(const HttpRequestPtr &req,
                    std::function<void(const HttpResponsePtr &)> &&callback,
                    int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            SELECT
                r.role_id,
                r.role_name,
                r.seniority,
                r.salary_range_min,
                r.salary_range_max,
                r.created_date,
                r.updated_date,
                COALESCE(s.avg_time_to_fill, 0)         AS avg_time_to_fill,
                COALESCE(s.avg_qualified_candidates, 0) AS avg_qualified_candidates,
                COALESCE(s.tfi_score, 0)                AS tfi_score,
                COALESCE(s.margin_per_hire, 0)          AS margin_per_hire,
                s.snapshot_date,
                COUNT(t.talent_id) AS total_pool,
                COUNT(t.talent_id) FILTER (
                    WHERE EXISTS (
                        SELECT 1 FROM consultants c
                        WHERE c.talent_id = t.talent_id
                          AND c.status::text != 'terminated'
                          AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                    )
                ) AS deployed,
                COUNT(t.talent_id) FILTER (
                    WHERE NOT EXISTS (
                        SELECT 1 FROM consultants c
                        WHERE c.talent_id = t.talent_id
                          AND c.status::text != 'terminated'
                          AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                    )
                ) AS not_deployed
            FROM roles r
            LEFT JOIN role_metrics_snapshot s
                ON s.role_id = r.role_id
                AND s.snapshot_date = (
                    SELECT MAX(snapshot_date) FROM role_metrics_snapshot WHERE role_id = r.role_id
                )
            LEFT JOIN talents t ON t.role_id = r.role_id AND t.is_archived = false
            WHERE r.role_id = $1 AND r.is_archived = false
            GROUP BY r.role_id, r.role_name, r.seniority, r.salary_range_min, r.salary_range_max,
                     r.created_date, r.updated_date,
                     s.avg_time_to_fill, s.avg_qualified_candidates,
                     s.tfi_score, s.margin_per_hire, s.snapshot_date
        )", pqxx::params{id});

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Role not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        const auto& row = r[0];
        Json::Value role;
        role["role_id"]   = row["role_id"].as<int>();
        role["role_name"] = row["role_name"].as<std::string>();

        if (!row["seniority"].is_null())
            role["seniority"] = row["seniority"].as<std::string>();

        role["salary_range_min"] = row["salary_range_min"].is_null() ? 0.0 : row["salary_range_min"].as<double>();
        role["salary_range_max"] = row["salary_range_max"].is_null() ? 0.0 : row["salary_range_max"].as<double>();

        role["created_date"] = row["created_date"].as<std::string>();
        role["updated_date"] = row["updated_date"].as<std::string>();

        role["avg_time_to_fill"]         = row["avg_time_to_fill"].as<double>();
        role["avg_qualified_candidates"] = row["avg_qualified_candidates"].as<double>();
        role["tfi_score"]                = row["tfi_score"].as<double>();
        role["margin_per_hire"]          = row["margin_per_hire"].as<double>();
        role["total_pool"]               = row["total_pool"].as<int>();
        role["deployed"]                 = row["deployed"].as<int>();
        role["not_deployed"]             = row["not_deployed"].as<int>();

        if (!row["snapshot_date"].is_null())
            role["snapshot_date"] = row["snapshot_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(role);
        callback(resp);

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Roles::getDailySnapshots(const HttpRequestPtr &req,
                              std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string start_date = "";
        std::string end_date = "";

        if (params.find("start_date") != params.end()) start_date = params.at("start_date");
        if (params.find("end_date")   != params.end()) end_date   = params.at("end_date");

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
                r.role_id,
                r.role_name,
                s.snapshot_date,
                s.avg_time_to_fill,
                s.avg_qualified_candidates,
                s.tfi_score,
                s.margin_per_hire
            FROM roles r
            INNER JOIN role_metrics_snapshot s ON s.role_id = r.role_id
            WHERE s.snapshot_date >= $1 AND s.snapshot_date <= $2
            AND r.is_archived = false
            ORDER BY s.snapshot_date, r.role_id
        )", pqxx::params{start_date, end_date});

        Json::Value snapshots(Json::arrayValue);
        for (const auto& row : r) {
            Json::Value snapshot;
            snapshot["role_id"]                  = row["role_id"].as<int>();
            snapshot["role_name"]                = row["role_name"].as<std::string>();
            snapshot["snapshot_date"]            = row["snapshot_date"].as<std::string>();
            snapshot["avg_time_to_fill"]         = row["avg_time_to_fill"].as<double>();
            snapshot["avg_qualified_candidates"] = row["avg_qualified_candidates"].as<double>();
            snapshot["tfi_score"]                = row["tfi_score"].as<double>();
            snapshot["margin_per_hire"]          = row["margin_per_hire"].as<double>();
            snapshots.append(snapshot);
        }

        Json::Value response;
        response["count"]     = static_cast<int>(r.size());
        response["snapshots"] = snapshots;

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

void Roles::create(const HttpRequestPtr &req,
                   std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        auto json = req->getJsonObject();

        if (!json || !json->isMember("role_name") || (*json)["role_name"].asString().empty()) {
            Json::Value error;
            error["error"] = "role_name is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        std::string role_name = (*json)["role_name"].asString();
        std::string seniority = "";

        if (json->isMember("seniority") && !(*json)["seniority"].asString().empty())
            seniority = (*json)["seniority"].asString();

        std::optional<double> salary_range_min = std::nullopt;
        std::optional<double> salary_range_max = std::nullopt;

        if (json->isMember("salary_range_min") && !(*json)["salary_range_min"].isNull())
            salary_range_min = (*json)["salary_range_min"].asDouble();
        if (json->isMember("salary_range_max") && !(*json)["salary_range_max"].isNull())
            salary_range_max = (*json)["salary_range_max"].asDouble();

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        // Check if role exists (active or archived)
        pqxx::result check = txn.exec(R"(
            SELECT role_id, is_archived FROM roles
            WHERE LOWER(role_name) = LOWER($1)
            AND (
                ($2 = '' AND seniority IS NULL)
                OR seniority::text = $2
            )
        )", pqxx::params{role_name, seniority});

        if (!check.empty()) {
            bool is_archived = check[0]["is_archived"].as<bool>();

            if (!is_archived) {
                // Active duplicate — reject
                Json::Value error;
                error["error"] = "A role with this name and seniority already exists";
                auto resp = HttpResponse::newHttpJsonResponse(error);
                resp->setStatusCode(k409Conflict);
                callback(resp);
                return;
            }

            // Was archived — restore role
            int existing_id = check[0]["role_id"].as<int>();
            pqxx::result r = txn.exec(R"(
                UPDATE roles SET
                    is_archived      = false,
                    salary_range_min = COALESCE($2, salary_range_min),
                    salary_range_max = COALESCE($3, salary_range_max),
                    updated_date     = CURRENT_DATE
                WHERE role_id = $1
                RETURNING role_id, role_name, seniority, salary_range_min, salary_range_max,
                          created_date, updated_date
            )", pqxx::params{existing_id, salary_range_min, salary_range_max});

            // Restore talents that were archived with this role
            txn.exec(R"(
                UPDATE talents SET is_archived = false, updated_date = NOW()
                WHERE role_id = $1 AND is_archived = true
            )", pqxx::params{existing_id});

            txn.commit();

            // Count restored talents
            DbConfig config2;
            pqxx::connection conn2(config2.getTargetConnectionString());
            pqxx::work txn2(conn2);
            pqxx::result talent_count = txn2.exec(
                "SELECT COUNT(*) AS cnt FROM talents WHERE role_id = $1 AND is_archived = false",
                pqxx::params{existing_id});
            int cnt = talent_count[0]["cnt"].as<int>();

            Json::Value response;
            response["message"]           = "Role restored successfully";
            response["restored"]          = true;
            response["talent_count"]      = cnt;
            response["role"]["role_id"]   = r[0]["role_id"].as<int>();
            response["role"]["role_name"] = r[0]["role_name"].as<std::string>();
            if (!r[0]["seniority"].is_null())
                response["role"]["seniority"] = r[0]["seniority"].as<std::string>();
            response["role"]["salary_range_min"] = r[0]["salary_range_min"].is_null() ? 0.0 : r[0]["salary_range_min"].as<double>();
            response["role"]["salary_range_max"] = r[0]["salary_range_max"].is_null() ? 0.0 : r[0]["salary_range_max"].as<double>();
            response["role"]["created_date"]     = r[0]["created_date"].as<std::string>();
            response["role"]["updated_date"]     = r[0]["updated_date"].as<std::string>();

            auto resp = HttpResponse::newHttpJsonResponse(response);
            resp->setStatusCode(k200OK);
            callback(resp);
            return;
        }

        // No existing role — normal INSERT
        pqxx::result r = txn.exec(R"(
            INSERT INTO roles (role_name, seniority, salary_range_min, salary_range_max, created_date, updated_date)
            VALUES ($1, NULLIF($2, '')::seniority_level, $3, $4, CURRENT_DATE, CURRENT_DATE)
            RETURNING role_id, role_name, seniority, salary_range_min, salary_range_max, created_date, updated_date
        )", pqxx::params{role_name, seniority, salary_range_min, salary_range_max});

        txn.commit();

        Json::Value response;
        response["message"]           = "Role created successfully";
        response["restored"]          = false;
        response["role"]["role_id"]   = r[0]["role_id"].as<int>();
        response["role"]["role_name"] = r[0]["role_name"].as<std::string>();
        if (!r[0]["seniority"].is_null())
            response["role"]["seniority"] = r[0]["seniority"].as<std::string>();
        response["role"]["salary_range_min"] = r[0]["salary_range_min"].is_null() ? 0.0 : r[0]["salary_range_min"].as<double>();
        response["role"]["salary_range_max"] = r[0]["salary_range_max"].is_null() ? 0.0 : r[0]["salary_range_max"].as<double>();
        response["role"]["created_date"]     = r[0]["created_date"].as<std::string>();
        response["role"]["updated_date"]     = r[0]["updated_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(response);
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

void Roles::update(const HttpRequestPtr &req,
                   std::function<void(const HttpResponsePtr &)> &&callback,
                   int id) {
    try {
        auto json = req->getJsonObject();

        if (!json || !json->isMember("role_name") || (*json)["role_name"].asString().empty()) {
            Json::Value error;
            error["error"] = "role_name is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        std::string role_name = (*json)["role_name"].asString();

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result existing = txn.exec(
            "SELECT role_id FROM roles WHERE role_id = $1 AND is_archived = false",
            pqxx::params{id});

        if (existing.empty()) {
            Json::Value error;
            error["error"] = "Role not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        std::string set_clause = "role_name = $1";
        pqxx::params p;
        p.append(role_name);
        int idx = 2;

        if (json->isMember("seniority")) {
            set_clause += ", seniority = $" + std::to_string(idx++);
            p.append((*json)["seniority"].isNull()
                ? std::optional<std::string>(std::nullopt)
                : std::optional<std::string>((*json)["seniority"].asString()));
        }

        if (json->isMember("salary_range_min")) {
            set_clause += ", salary_range_min = $" + std::to_string(idx++);
            p.append((*json)["salary_range_min"].isNull()
                ? std::optional<double>(std::nullopt)
                : std::optional<double>((*json)["salary_range_min"].asDouble()));
        }

        if (json->isMember("salary_range_max")) {
            set_clause += ", salary_range_max = $" + std::to_string(idx++);
            p.append((*json)["salary_range_max"].isNull()
                ? std::optional<double>(std::nullopt)
                : std::optional<double>((*json)["salary_range_max"].asDouble()));
        }

        set_clause += ", updated_date = CURRENT_DATE";
        p.append(id);

        std::string sql = "UPDATE roles SET " + set_clause +
                          " WHERE role_id = $" + std::to_string(idx) +
                          " RETURNING role_id, role_name, seniority, salary_range_min, salary_range_max,"
                          " created_date, updated_date";

        pqxx::result r = txn.exec(sql, p);
        txn.commit();

        Json::Value response;
        response["message"]           = "Role updated successfully";
        response["role"]["role_id"]   = r[0]["role_id"].as<int>();
        response["role"]["role_name"] = r[0]["role_name"].as<std::string>();

        if (!r[0]["seniority"].is_null())
            response["role"]["seniority"] = r[0]["seniority"].as<std::string>();

        response["role"]["salary_range_min"] = r[0]["salary_range_min"].is_null() ? 0.0 : r[0]["salary_range_min"].as<double>();
        response["role"]["salary_range_max"] = r[0]["salary_range_max"].is_null() ? 0.0 : r[0]["salary_range_max"].as<double>();
        response["role"]["created_date"]     = r[0]["created_date"].as<std::string>();
        response["role"]["updated_date"]     = r[0]["updated_date"].as<std::string>();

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

void Roles::remove(const HttpRequestPtr &req,
                   std::function<void(const HttpResponsePtr &)> &&callback,
                   int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result existing = txn.exec(
            "SELECT role_id, role_name FROM roles WHERE role_id = $1 AND is_archived = false",
            pqxx::params{id});

        if (existing.empty()) {
            Json::Value error;
            error["error"] = "Role not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        std::string role_name = existing[0]["role_name"].as<std::string>();

        // Block archive if any talent under this role is currently deployed
        pqxx::result deployed_check = txn.exec(R"(
            SELECT COUNT(*) AS deployed_count
            FROM talents t
            JOIN projects p ON p.project_id = t.project_id
            WHERE t.role_id = $1
              AND t.is_archived = false
              AND t.project_id IS NOT NULL
              AND p.status = 'ongoing'
              AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE)
        )", pqxx::params{id});

        int deployed_count = deployed_check[0]["deployed_count"].as<int>();
        if (deployed_count > 0) {
            Json::Value error;
            error["error"] = "Cannot archive role: " + std::to_string(deployed_count) +
                             " talent(s) under this role are currently deployed. "
                             "Undeploy all talents before archiving.";
            error["deployed_count"] = deployed_count;
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k409Conflict);
            callback(resp);
            return;
        }

        // Archive all non-deployed talents under this role
        txn.exec(R"(
            UPDATE talents SET is_archived = true, updated_date = NOW()
            WHERE role_id = $1 AND is_archived = false
        )", pqxx::params{id});

        // Archive the role itself
        txn.exec(R"(
            UPDATE roles SET is_archived = true, updated_date = CURRENT_DATE
            WHERE role_id = $1
        )", pqxx::params{id});

        txn.commit();

        Json::Value response;
        response["message"]   = "Role archived successfully";
        response["role_id"]   = id;
        response["role_name"] = role_name;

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