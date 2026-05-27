#pragma once
#include <drogon/HttpController.h>

namespace api {

class Talents : public drogon::HttpController<Talents> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Talents::getAll,        "/api/talents",      drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Talents::getById,       "/api/talents/{id}", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Talents::create,        "/api/talents",      drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Talents::update,        "/api/talents/{id}", drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Talents::remove,        "/api/talents/{id}", drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getAll(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback);

    void getById(const drogon::HttpRequestPtr &req,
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
