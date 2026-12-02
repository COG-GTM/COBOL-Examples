use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel::http::middleware::TrimStrings;

use crate::routes;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(laravel::db::migrations!("database/migrations"))
        .with_schema(laravel::db::schema!("database/schema"))
        .with_routing(|routing, _| {
            routing.web(routes::web::routes).api(routes::api::routes).health("/up");
        })
        // COBOL `PIC X` input keeps its leading and trailing spaces, so ports must see form input untouched.
        .with_middleware(|middleware, _| {
            middleware.remove::<TrimStrings>();
        })
}

pub fn create() -> Application {
    configure().create()
}
