#pragma once
#include <drogon/HttpController.h>

namespace api {

class Projects : public drogon::HttpController<Projects> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Projects::getAll,       "/api/projects",               drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Projects::getByAccount, "/api/accounts/{id}/projects", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Projects::create,       "/api/projects",               drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Projects::update,       "/api/projects/{id}",          drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Projects::remove,       "/api/projects/{id}",          drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getAll(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback);

    void getByAccount(const drogon::HttpRequestPtr &req,
                      std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                      int id);

    void create(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback);

    void update(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                int id);

    void remove(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                int id);
};

}