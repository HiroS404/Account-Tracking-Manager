#include "api_Projects.h"
#include "../etl/db_config.h"
#include <pqxx/pqxx>
#include <drogon/HttpTypes.h>

using namespace drogon;
using namespace api;

// ── GET /api/projects — returns all projects, optionally filtered by role_id ─
void Projects::getAll(const HttpRequestPtr &req,
                      std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        auto params = req->getParameters();
        std::string role_id = "";
        if (params.find("role_id") != params.end())
            role_id = params.at("role_id");

        pqxx::result r;

        if (!role_id.empty()) {
            // Only return projects that have at least one open/ongoing requisition for this role
            r = txn.exec(R"(
                SELECT DISTINCT
                    p.project_id,
                    p.project_name,
                    p.status,
                    p.start_date,
                    p.end_date,
                    p.account_id,
                    a.account_name
                FROM projects p
                JOIN accounts a ON a.account_id = p.account_id
                JOIN requisitions req ON req.project_id = p.project_id
                WHERE req.role_id = $1
                  AND req.status IN ('open', 'ongoing')
                  AND p.status = 'active'
                ORDER BY a.account_name, p.project_name
            )", pqxx::params{std::stoi(role_id)});
        } else {
            // Return all projects
            r = txn.exec(R"(
                SELECT
                    p.project_id,
                    p.project_name,
                    CASE
                        WHEN p.status::text = 'ongoing'
                             AND p.end_date IS NOT NULL
                             AND p.end_date <= CURRENT_DATE
                        THEN 'completed'
                        ELSE p.status::text
                    END AS status,
                    p.start_date,
                    p.end_date,
                    p.account_id,
                    a.account_name
                FROM projects p
                JOIN accounts a ON a.account_id = p.account_id
                ORDER BY a.account_name, p.project_name
            )");
        }

        Json::Value projects(Json::arrayValue);
        for (const auto& row : r) {
            Json::Value project;
            project["project_id"]   = row["project_id"].as<int>();
            project["project_name"] = row["project_name"].as<std::string>();
            project["status"]       = row["status"].as<std::string>();
            project["account_id"]   = row["account_id"].as<int>();
            project["account_name"] = row["account_name"].as<std::string>();
            if (!row["start_date"].is_null()) project["start_date"] = row["start_date"].as<std::string>();
            if (!row["end_date"].is_null())   project["end_date"]   = row["end_date"].as<std::string>();
            projects.append(project);
        }

        Json::Value response;
        response["count"]    = static_cast<int>(r.size());
        response["projects"] = projects;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

// ── GET /api/accounts/{id}/projects ─────────────────────────────────────────
void Projects::getByAccount(const HttpRequestPtr &req,
                             std::function<void(const HttpResponsePtr &)> &&callback,
                             int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result r = txn.exec(R"(
            SELECT
                p.project_id,
                p.project_name,
                p.status::text AS stored_status,
                p.start_date,
                p.end_date,
                p.created_date,
                p.updated_date,
                CASE
                    WHEN p.status::text = 'ongoing'
                         AND p.end_date IS NOT NULL
                         AND p.end_date <= CURRENT_DATE
                    THEN 'completed'
                    ELSE p.status::text
                END AS project_status,
                COUNT(DISTINCT r.requisition_id) AS requisition_count,
                COUNT(DISTINCT c.consultant_id)  AS consultant_count,
                CASE
                    WHEN COUNT(CASE WHEN r.status = 'ongoing' THEN 1 END) > 0 THEN 'ongoing'
                    ELSE 'inactive'
                END AS status
            FROM projects p
            LEFT JOIN requisitions r ON r.project_id = p.project_id
            LEFT JOIN consultants  c ON c.project_id = p.project_id
            WHERE p.account_id = $1
            GROUP BY p.project_id
            ORDER BY p.created_date DESC
        )", pqxx::params{id});

        Json::Value projects(Json::arrayValue);
        for (const auto& row : r) {
            Json::Value project;
            project["project_id"]        = row["project_id"].as<int>();
            project["project_name"]      = row["project_name"].as<std::string>();
            project["stored_status"]     = row["stored_status"].as<std::string>();
            project["status"]            = row["status"].as<std::string>();
            project["project_status"]    = row["project_status"].as<std::string>();
            project["requisition_count"] = row["requisition_count"].as<int>();
            project["consultant_count"]  = row["consultant_count"].as<int>();
            if (!row["start_date"].is_null()) project["start_date"] = row["start_date"].as<std::string>();
            if (!row["end_date"].is_null())   project["end_date"]   = row["end_date"].as<std::string>();
            project["created_date"] = row["created_date"].as<std::string>();
            project["updated_date"] = row["updated_date"].as<std::string>();
            projects.append(project);
        }

        Json::Value response;
        response["count"]    = static_cast<int>(r.size());
        response["projects"] = projects;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

// ── POST /api/projects ───────────────────────────────────────────────────────
void Projects::create(const HttpRequestPtr &req,
                      std::function<void(const HttpResponsePtr &)> &&callback) {
    try {
        auto body = req->getJsonObject();
        if (!body || !body->isMember("account_id") || !body->isMember("project_name")) {
            Json::Value error;
            error["error"] = "account_id and project_name are required";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k400BadRequest);
            callback(resp);
            return;
        }

        int         account_id   = (*body)["account_id"].asInt();
        std::string project_name = (*body)["project_name"].asString();
        std::string status       = body->isMember("status")     ? (*body)["status"].asString()     : "ongoing";
        std::string start_date   = body->isMember("start_date") ? (*body)["start_date"].asString() : "";
        std::string end_date     = body->isMember("end_date")   ? (*body)["end_date"].asString()   : "";

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        pqxx::result dup = txn.exec(R"(
            SELECT 1 FROM projects WHERE account_id = $1 AND LOWER(project_name) = LOWER($2) LIMIT 1
        )", pqxx::params{account_id, project_name});
        if (!dup.empty()) {
            Json::Value error;
            error["error"] = "A project with this name already exists for this account";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k409Conflict);
            callback(resp);
            return;
        }

        pqxx::result r = txn.exec(R"(
            INSERT INTO projects (account_id, project_name, status, start_date, end_date)
            VALUES ($1, $2, $3::project_status, NULLIF($4,'')::DATE, NULLIF($5,'')::DATE)
            RETURNING
                project_id,
                project_name,
                CASE
                    WHEN status::text = 'ongoing'
                         AND end_date IS NOT NULL
                         AND end_date <= CURRENT_DATE
                    THEN 'completed'
                    ELSE status::text
                END AS status,
                start_date,
                end_date,
                created_date,
                updated_date
        )", pqxx::params{account_id, project_name, status, start_date, end_date});

        txn.commit();

        const auto& row = r[0];
        Json::Value project;
        project["project_id"]     = row["project_id"].as<int>();
        project["project_name"]   = row["project_name"].as<std::string>();
        project["status"]         = row["status"].as<std::string>();
        project["project_status"] = row["status"].as<std::string>();
        if (!row["start_date"].is_null()) project["start_date"] = row["start_date"].as<std::string>();
        if (!row["end_date"].is_null())   project["end_date"]   = row["end_date"].as<std::string>();
        project["created_date"] = row["created_date"].as<std::string>();
        project["updated_date"] = row["updated_date"].as<std::string>();

        auto resp = HttpResponse::newHttpJsonResponse(project);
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

// ── PUT /api/projects/{id} ───────────────────────────────────────────────────
void Projects::update(const HttpRequestPtr &req,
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

        std::string project_name = body->isMember("project_name") ? (*body)["project_name"].asString() : "";
        std::string status       = body->isMember("status")       ? (*body)["status"].asString()       : "";
        std::string start_date   = body->isMember("start_date")   ? (*body)["start_date"].asString()   : "";
        std::string end_date     = body->isMember("end_date")     ? (*body)["end_date"].asString()     : "";

        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        if (!project_name.empty()) {
            pqxx::result dup = txn.exec(R"(
                SELECT 1 FROM projects
                WHERE account_id = (SELECT account_id FROM projects WHERE project_id = $1)
                  AND LOWER(project_name) = LOWER($2)
                  AND project_id != $1
                LIMIT 1
            )", pqxx::params{id, project_name});
            if (!dup.empty()) {
                Json::Value error;
                error["error"] = "A project with this name already exists for this account";
                auto resp = HttpResponse::newHttpJsonResponse(error);
                resp->setStatusCode(k409Conflict);
                callback(resp);
                return;
            }
        }

        pqxx::result r = txn.exec(R"(
            UPDATE projects SET
                project_name = COALESCE(NULLIF($2,''), project_name),
                status       = COALESCE(NULLIF($3,'')::project_status, status),
                start_date   = COALESCE(NULLIF($4,'')::DATE, start_date),
                end_date     = COALESCE(NULLIF($5,'')::DATE, end_date),
                updated_date = NOW()
            WHERE project_id = $1
            RETURNING
                project_id,
                project_name,
                status::text AS stored_status,
                CASE
                    WHEN status::text = 'ongoing'
                         AND end_date IS NOT NULL
                         AND end_date <= CURRENT_DATE
                    THEN 'completed'
                    ELSE status::text
                END AS status,
                start_date,
                end_date,
                updated_date
        )", pqxx::params{id, project_name, status, start_date, end_date});

        txn.commit();

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Project not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        const auto& row = r[0];
        Json::Value project;
        project["project_id"]     = row["project_id"].as<int>();
        project["project_name"]   = row["project_name"].as<std::string>();
        project["stored_status"]  = row["stored_status"].as<std::string>();
        project["status"]         = row["status"].as<std::string>();
        project["project_status"] = row["status"].as<std::string>();
        if (!row["start_date"].is_null()) project["start_date"] = row["start_date"].as<std::string>();
        if (!row["end_date"].is_null())   project["end_date"]   = row["end_date"].as<std::string>();
        project["updated_date"] = row["updated_date"].as<std::string>();

        callback(HttpResponse::newHttpJsonResponse(project));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}

// ── DELETE /api/projects/{id} ────────────────────────────────────────────────
void Projects::remove(const HttpRequestPtr &req,
                      std::function<void(const HttpResponsePtr &)> &&callback,
                      int id) {
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        pqxx::work txn(conn);

        txn.exec("DELETE FROM consultants WHERE project_id = $1", pqxx::params{id});
        txn.exec("DELETE FROM requisitions WHERE project_id = $1", pqxx::params{id});

        pqxx::result r = txn.exec(
            "DELETE FROM projects WHERE project_id = $1 RETURNING project_id",
            pqxx::params{id});

        txn.commit();

        if (r.empty()) {
            Json::Value error;
            error["error"] = "Project not found";
            auto resp = HttpResponse::newHttpJsonResponse(error);
            resp->setStatusCode(k404NotFound);
            callback(resp);
            return;
        }

        Json::Value response;
        response["message"]    = "Project deleted successfully";
        response["project_id"] = id;

        callback(HttpResponse::newHttpJsonResponse(response));

    } catch (const std::exception &e) {
        Json::Value error;
        error["error"] = e.what();
        auto resp = HttpResponse::newHttpJsonResponse(error);
        resp->setStatusCode(k500InternalServerError);
        callback(resp);
    }
}