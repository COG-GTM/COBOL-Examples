use laravel::prelude::*;

use crate::http::handlers::screen::{accept, accept_secure, mouse, screen_size};

pub fn routes(route: &mut Router) {
    route.get("/examples/accept", accept::create);
    route.post("/examples/accept", accept::store);
    route.get("/examples/accept-secure", accept_secure::create);
    route.post("/examples/accept-secure", accept_secure::store);
    route.get("/examples/screen-size", screen_size::show);
    route.get("/examples/mouse", mouse::show);
    route.post("/examples/mouse", mouse::update);
}
