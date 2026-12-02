use laravel::prelude::*;

use crate::http::handlers::{catalog, sources};
use crate::routes::examples;

pub fn routes(route: &mut Router) {
    route.get("/", catalog::index);
    route.get("/examples/{slug}", catalog::show);
    route.get("/examples/{slug}/source", sources::show);

    examples::strings::routes(route);
    examples::records::routes(route);
    examples::files::routes(route);
    examples::runtime::routes(route);
    examples::screen::routes(route);
    examples::sql::routes(route);

    route.fallback(async || laravel::abort(404));
}
