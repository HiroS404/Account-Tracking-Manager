#pragma once
#include <drogon/HttpController.h>

namespace api {

class Accounts : public drogon::HttpController<Accounts> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Accounts::getAll,           "/api/accounts",                drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Accounts::getDailySnapshots,"/api/accounts/daily-snapshots", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Accounts::getById,          "/api/accounts/{id}",           drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Accounts::create,           "/api/accounts",                drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Accounts::update,           "/api/accounts/{id}",           drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Accounts::remove,           "/api/accounts/{id}",           drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getAll(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback);

    void getById(const drogon::HttpRequestPtr &req,
                 std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                 int id);

    void getDailySnapshots(const drogon::HttpRequestPtr &req,
                           std::function<void(const drogon::HttpResponsePtr &)> &&callback);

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