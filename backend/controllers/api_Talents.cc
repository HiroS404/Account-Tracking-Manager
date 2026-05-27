#include "api_Talents.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

static Json::Value rowToTalent(const pqxx::row& row) {
    Json::Value talent;
    talent["talent_id"]   = row["talent_id"].as<int>();
    talent["role_id"]     = row["role_id"].as<int>();
    talent["role_name"]   = row["role_name"].as<std::string>();
    if (!row["seniority"].is_null())
        talent["seniority"] = row["seniority"].as<std::string>();
    if (!row["project_id"].is_null())
        talent["project_id"] = row["project_id"].as<int>();
    if (!row["project_name"].is_null())
        talent["project_name"] = row["project_name"].as<std::string>();
    talent["name"]         = row["name"].as<std::string>();
    if (!row["email"].is_null())
        talent["email"]    = row["email"].as<std::string>();
    talent["status"]       = row["status"].as<std::string>();
    talent["created_date"] = row["created_date"].as<std::string>();
    talent["updated_date"] = row["updated_date"].as<std::string>();
    return talent;
}

void Talents::getAll(const HttpRequestPtr &req,
                     std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string role_id_filter = "";
        if (params.find("role_id") != params.end())
            role_id_filter = params.at("role_id");

        pqxx::result r;

        /* Deployed = talent has project_id and project is effectively active (same idea as api_Roles deployed count). */
        if (!role_id_filter.empty()) {
            r = txn.exec(R"(
                SELECT
                    t.talent_id,
                    t.role_id,
                    t.project_id,
                    t.name,
                    t.email,
                    t.created_date,
                    t.updated_date,
                    r.role_name,
                    r.seniority::text,
                    p.project_name,
                    CASE
                        WHEN EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                        THEN 'deployed'
                        ELSE 'not_deployed'
                    END AS status
                FROM talents t
                JOIN roles r ON r.role_id = t.role_id
                LEFT JOIN projects p ON p.project_id = t.project_id
                WHERE t.role_id = $1
                  AND t.is_archived = false
                ORDER BY t.talent_id
            )", pqxx::params{std::stoi(role_id_filter)});
        } else {
            r = txn.exec(R"(
                SELECT
                    t.talent_id,
                    t.role_id,
                    t.project_id,
                    t.name,
                    t.email,
                    t.created_date,
                    t.updated_date,
                    r.role_name,
                    r.seniority::text,
                    p.project_name,
                    CASE
                        WHEN EXISTS (
                            SELECT 1 FROM consultants c
                            WHERE c.talent_id = t.talent_id
                              AND c.status::text != 'terminated'
                              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                        )
                        THEN 'deployed'
                        ELSE 'not_deployed'
                    END AS status
                FROM talents t
                JOIN roles r ON r.role_id = t.role_id
                LEFT JOIN projects p ON p.project_id = t.project_id
                WHERE t.is_archived = false
                ORDER BY t.talent_id
            )");
        }

        Json::Value talents(Json::arrayValue);
        for (const auto& row : r)
            talents.append(rowToTalent(row));

        Json::Value response;
        response["count"]   = static_cast<int>(r.size());
        response["talents"] = talents;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Talents::getById(const HttpRequestPtr &req,
                      std::function<void(const HttpResponsePtr &)> &&callback,
                      int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            SELECT
                t.talent_id,
                t.role_id,
                CASE
                    WHEN t.project_id IS NOT NULL
                         AND p.project_id IS NOT NULL
                         AND p.status::text = 'ongoing'
                         AND (p.end_date IS NULL OR p.end_date > CURRENT_DATE)
                    THEN t.project_id
                    ELSE NULL
                END AS project_id,
                t.name,
                t.email,
                t.created_date,
                t.updated_date,
                r.role_name,
                r.seniority::text,
                p.project_name,
                CASE
                    WHEN EXISTS (
                        SELECT 1 FROM consultants c
                        WHERE c.talent_id = t.talent_id
                          AND c.status::text != 'terminated'
                          AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                    )
                    THEN 'deployed'
                    ELSE 'not_deployed'
                END AS status
            FROM talents t
            JOIN roles r ON r.role_id = t.role_id
            LEFT JOIN projects p ON p.project_id = t.project_id
            WHERE t.talent_id = $1
              AND t.is_archived = false
        )", pqxx::params{id});

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Talent not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        callback(HttpResponse::newHttpJsonResponse(rowToTalent(r[0])));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Talents::create(const HttpRequestPtr &req,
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

        if (!body.isMember("name") || body["name"].asString().empty()) {
            Json::Value error;
            error["error"] = "name is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }
        if (!body.isMember("role_id") || body["role_id"].isNull()) {
            Json::Value error;
            error["error"] = "role_id is required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        // Ensure the role exists and is not archived
        pqxx::result role_check = txn.exec(
            "SELECT role_id FROM roles WHERE role_id = $1 AND is_archived = false",
            pqxx::params{body["role_id"].asInt()});

        if (role_check.empty()) {
            Json::Value error;
            error["error"] = "Role not found or is archived";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        // Check if talent with same name already exists in this role (active or archived)
        pqxx::result existing = txn.exec(R"(
            SELECT talent_id, is_archived FROM talents
            WHERE role_id = $1
            AND LOWER(TRIM(name)) = LOWER(TRIM($2))
        )", pqxx::params{body["role_id"].asInt(), body["name"].asString()});

        if (!existing.empty()) {
            bool is_archived = existing[0]["is_archived"].as<bool>();

            if (!is_archived) {
                // Active duplicate — reject
                Json::Value error;
                error["error"] = "A talent with this name already exists in this role";
                auto resp = HttpResponse::newHttpJsonResponse(error);
                resp->setStatusCode(k409Conflict);
                callback(resp);
                return;
            }

            // Was archived — restore them
            int existing_id = existing[0]["talent_id"].as<int>();

            pqxx::params p;
            p.append(existing_id);
            p.append(body.isMember("project_id") && !body["project_id"].isNull()
                         ? std::optional<int>(body["project_id"].asInt()) : std::nullopt);
            p.append(body.isMember("email") && !body["email"].isNull()
                         ? std::optional<std::string>(body["email"].asString()) : std::nullopt);

            pqxx::result r = txn.exec(R"(
                UPDATE talents SET
                    is_archived  = false,
                    project_id   = $2,
                    email        = COALESCE($3, email),
                    updated_date = NOW()
                WHERE talent_id = $1
                RETURNING talent_id, role_id, project_id, name, email, created_date, updated_date
            )", p);

            txn.commit();

            const auto& row = r[0];
            Json::Value talent;
            talent["talent_id"]    = row["talent_id"].as<int>();
            talent["role_id"]      = row["role_id"].as<int>();
            talent["name"]         = row["name"].as<std::string>();
            talent["restored"]     = true;
            if (!row["project_id"].is_null()) talent["project_id"] = row["project_id"].as<int>();
            if (!row["email"].is_null())      talent["email"]      = row["email"].as<std::string>();
            talent["created_date"] = row["created_date"].as<std::string>();
            talent["updated_date"] = row["updated_date"].as<std::string>();

            auto resp = HttpResponse::newHttpJsonResponse(talent);
            resp->setStatusCode(k200OK);
            callback(resp);
            return;
        }

        // No existing talent — normal INSERT
        pqxx::params p;
        p.append(body["role_id"].asInt());
        p.append(body["name"].asString());
        p.append(body.isMember("project_id") && !body["project_id"].isNull()
                     ? std::optional<int>(body["project_id"].asInt()) : std::nullopt);
        p.append(body.isMember("email") && !body["email"].isNull()
                     ? std::optional<std::string>(body["email"].asString()) : std::nullopt);

        pqxx::result r = txn.exec(R"(
            INSERT INTO talents (role_id, name, project_id, email)
            VALUES ($1, $2, $3, $4)
            RETURNING talent_id, role_id, project_id, name, email, created_date, updated_date
        )", p);

        txn.commit();

        const auto& row = r[0];
        Json::Value talent;
        talent["talent_id"]    = row["talent_id"].as<int>();
        talent["role_id"]      = row["role_id"].as<int>();
        talent["name"]         = row["name"].as<std::string>();
        talent["restored"]     = false;
        if (!row["project_id"].is_null()) talent["project_id"] = row["project_id"].as<int>();
        if (!row["email"].is_null())      talent["email"]      = row["email"].as<std::string>();
        talent["created_date"] = row["created_date"].as<std::string>();
        talent["updated_date"] = row["updated_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(talent);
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

void Talents::update(const HttpRequestPtr &req,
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

        auto check = txn.exec(
            "SELECT talent_id FROM talents WHERE talent_id = $1 AND is_archived = false",
            pqxx::params{id});

        if (check.empty()) {
            Json::Value error;
            error["error"] = "Talent not found";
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

        if (body.isMember("role_id")) {
            appendField("role_id");
            p.append(body["role_id"].asInt());
        }
        if (body.isMember("name")) {
            appendField("name");
            p.append(body["name"].asString());
        }
        if (body.isMember("project_id")) {
            appendField("project_id");
            p.append(body["project_id"].isNull()
                ? std::optional<int>(std::nullopt)
                : std::optional<int>(body["project_id"].asInt()));
        }
        if (body.isMember("email")) {
            appendField("email");
            p.append(body["email"].isNull()
                ? std::optional<std::string>(std::nullopt)
                : std::optional<std::string>(body["email"].asString()));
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
        std::string sql = "UPDATE talents SET " + set_clause +
                          ", updated_date = NOW() WHERE talent_id = $" + std::to_string(idx) +
                          " RETURNING talent_id, role_id, project_id, name, email,"
                          " created_date, updated_date";

        pqxx::result r = txn.exec(sql, p);
        txn.commit();

        const auto& row = r[0];
        Json::Value talent;
        talent["talent_id"] = row["talent_id"].as<int>();
        talent["role_id"]   = row["role_id"].as<int>();
        talent["name"]      = row["name"].as<std::string>();
        if (!row["project_id"].is_null()) talent["project_id"] = row["project_id"].as<int>();
        if (!row["email"].is_null())      talent["email"]      = row["email"].as<std::string>();
        talent["created_date"] = row["created_date"].as<std::string>();
        talent["updated_date"] = row["updated_date"].as<std::string>();

        callback(HttpResponse::newHttpJsonResponse(talent));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

void Talents::remove(const HttpRequestPtr &req,
                     std::function<void(const HttpResponsePtr &)> &&callback,
                     int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto check = txn.exec(
            "SELECT talent_id FROM talents WHERE talent_id = $1 AND is_archived = false",
            pqxx::params{id});

        if (check.empty()) {
            Json::Value error;
            error["error"] = "Talent not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        // Block archive if this talent is currently deployed (active consultant assignment)
        pqxx::result deployed_check = txn.exec(R"(
            SELECT p.project_name
            FROM consultants c
            JOIN projects p ON p.project_id = c.project_id
            WHERE c.talent_id = $1
              AND c.status::text != 'terminated'
              AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
            LIMIT 1
        )", pqxx::params{id});

        if (!deployed_check.empty()) {
            std::string project_name = deployed_check[0]["project_name"].as<std::string>();
            Json::Value error;
            error["error"]        = "Cannot archive talent: currently deployed to project \"" +
                                    project_name + "\". Remove the consultant assignment before archiving.";
            error["project_name"] = project_name;
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k409Conflict);
            callback(resp);
            return;
        }

        // Soft delete — archive the talent
        txn.exec(
            "UPDATE talents SET is_archived = true, updated_date = NOW() WHERE talent_id = $1",
            pqxx::params{id});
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