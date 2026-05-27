#include <drogon/drogon.h>
#include "filters/JwtFilter.h"

#include "etl/db_config.h"

int main() {
    drogon::app().loadConfigFile("./config.json");

    // 1. PostHandling: Add headers to actual responses
    drogon::app().registerPostHandlingAdvice([](const drogon::HttpRequestPtr &, const drogon::HttpResponsePtr &resp) {
        resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");
        resp->addHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        // MUST include X-Performer-Id here!
        resp->addHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, X-Performer-Id");
        resp->addHeader("Access-Control-Allow-Credentials", "true");
    });

    // 2. PreRouting: Handle OPTIONS preflight manually
    drogon::app().registerPreRoutingAdvice([](const drogon::HttpRequestPtr &req, drogon::FilterCallback &&fcb, drogon::FilterChainCallback &&fccb) {
        if (req->method() == drogon::Options) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k200OK);
            resp->addHeader("Access-Control-Allow-Origin", "http://localhost:5173");    
            resp->addHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            // MUST include X-Performer-Id here too!
            resp->addHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, X-Performer-Id");
            resp->addHeader("Access-Control-Allow-Credentials", "true");
            fcb(resp);
            return;
        }
        fccb();
    });
drogon::app().registerFilter(std::make_shared<JwtFilter>());
    drogon::app().addListener("0.0.0.0", 80);
    LOG_INFO << "Server starting on http://0.0.0.0:80";
    drogon::app().run();
    
    return 0;
}