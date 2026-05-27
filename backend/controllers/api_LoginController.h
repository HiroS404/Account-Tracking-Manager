#pragma once
#include <drogon/HttpController.h>

namespace api {

class LoginController : public drogon::HttpController<LoginController> {
public:
    METHOD_LIST_BEGIN
    // This maps the frontend call to the login function
    // We include Options to handle the CORS preflight request
    ADD_METHOD_TO(LoginController::login, "/api/login", drogon::Post, drogon::Options);
    METHOD_LIST_END

    void login(const drogon::HttpRequestPtr& req, 
               std::function<void(const drogon::HttpResponsePtr&)>&& callback);
};

} // namespace api