#pragma once
#include <drogon/HttpController.h>
#include <json/json.h>

namespace api {

class AdminController : public drogon::HttpController<AdminController> {
public:
    METHOD_LIST_BEGIN
    ADD_METHOD_TO(AdminController::getAdmins, "/api/admins", drogon::Get, "JwtFilter");
    ADD_METHOD_TO(AdminController::createAdmin, "/api/admins", drogon::Post, "JwtFilter");
    ADD_METHOD_TO(AdminController::updateAdmin, "/api/admins/{1}", drogon::Put, "JwtFilter"); // {1} maps to the first param after callback
    ADD_METHOD_TO(AdminController::deleteAdmin, "/api/admins/{1}", drogon::Delete, "JwtFilter");
    METHOD_LIST_END

    void getAdmins(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void createAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback);

    void updateAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id);

    void deleteAdmin(const drogon::HttpRequestPtr& req, std::function<void(const drogon::HttpResponsePtr&)>&& callback, int id);
};

} // namespace api