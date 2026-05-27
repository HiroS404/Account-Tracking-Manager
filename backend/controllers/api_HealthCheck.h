#pragma once

#include <drogon/HttpController.h>

using namespace drogon;

namespace api
{
class HealthCheck : public drogon::HttpController<HealthCheck>
{
  public:
    METHOD_LIST_BEGIN
    // use METHOD_ADD to add your custom processing function here;
    // Use ADD_METHOD_TO to define the custom "/health" path
    ADD_METHOD_TO(HealthCheck::getHealth, "/health", Get);

    METHOD_LIST_END
    void getHealth(const drogon::HttpRequestPtr& req, std::function<void (const HttpResponsePtr &)> &&callback);
};
}