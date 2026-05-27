#pragma once
#include <drogon/HttpController.h>

namespace api {

class CalculatorHistory : public drogon::HttpController<CalculatorHistory> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(CalculatorHistory::getAll,  "/api/calculator-history",      drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(CalculatorHistory::getById, "/api/calculator-history/{id}", drogon::Get,    "JwtFilter");
    ADD_METHOD_TO(CalculatorHistory::create,  "/api/calculator-history",      drogon::Post,   "JwtFilter");
    ADD_METHOD_TO(CalculatorHistory::update,  "/api/calculator-history/{id}", drogon::Put,    "JwtFilter");
    ADD_METHOD_TO(CalculatorHistory::remove,  "/api/calculator-history/{id}", drogon::Delete, "JwtFilter");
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
