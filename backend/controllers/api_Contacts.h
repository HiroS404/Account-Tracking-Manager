#pragma once
#include <drogon/HttpController.h>

namespace api {

class Contacts : public drogon::HttpController<Contacts> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(Contacts::getByAccount, "/api/accounts/{id}/contacts", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(Contacts::create,       "/api/accounts/{id}/contacts", drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(Contacts::update,       "/api/contacts/{id}",          drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(Contacts::remove,       "/api/contacts/{id}",          drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getByAccount(const drogon::HttpRequestPtr &req,
                      std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                      int id);

    void create(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                int id);

    void update(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                int id);

    void remove(const drogon::HttpRequestPtr &req,
                std::function<void(const drogon::HttpResponsePtr &)> &&callback,
                int id);
};

}
