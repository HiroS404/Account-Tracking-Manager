#pragma once
#include <drogon/HttpController.h>

namespace api {

class Consultants : public drogon::HttpController<Consultants> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Consultants::getByRequisition, "/api/requisitions/{id}/consultants", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Consultants::create,           "/api/consultants",                   drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Consultants::update,           "/api/consultants/{id}",              drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Consultants::remove,           "/api/consultants/{id}",              drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getByRequisition(const drogon::HttpRequestPtr &req,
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
