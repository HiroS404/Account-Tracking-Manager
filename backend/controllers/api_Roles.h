#pragma once
#include <drogon/HttpController.h>

namespace api {

class Roles : public drogon::HttpController<Roles> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Roles::getAll, "/api/roles", drogon::Get, "JwtFilter"); 
    ADD_METHOD_TO(Roles::getById, "/api/roles/{id}", drogon::Get, "JwtFilter");
    ADD_METHOD_TO(Roles::getDailySnapshots, "/api/roles/daily-snapshots", drogon::Get, "JwtFilter");

    ADD_METHOD_TO(Roles::create, "/api/roles", drogon::Post, "JwtFilter");
    ADD_METHOD_TO(Roles::update, "/api/roles/{id}", drogon::Put, "JwtFilter");
    ADD_METHOD_TO(Roles::remove, "/api/roles/{id}", drogon::Delete, "JwtFilter");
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