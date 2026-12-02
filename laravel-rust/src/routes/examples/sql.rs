use laravel::prelude::*;

use crate::http::handlers::sql;

pub fn routes(route: &mut Router) {
    route.get("/examples/sql-example", sql::index);
}
