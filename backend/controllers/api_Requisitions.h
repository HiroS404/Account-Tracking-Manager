#pragma once
#include <drogon/HttpController.h>

namespace api {

class Requisitions : public drogon::HttpController<Requisitions> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Requisitions::getByProject, "/api/projects/{id}/requisitions", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Requisitions::create,       "/api/requisitions",               drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Requisitions::update,       "/api/requisitions/{id}",          drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Requisitions::remove,       "/api/requisitions/{id}",          drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getByProject(const drogon::HttpRequestPtr &req,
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