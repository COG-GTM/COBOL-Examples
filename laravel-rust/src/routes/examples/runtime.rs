use laravel::prelude::*;

use crate::http::handlers::runtime::{accept_from, command_args, display_timing, sub_program};

pub fn routes(route: &mut Router) {
    route.get("/examples/read-command-args", command_args::show);
    route.get("/examples/accept-from", accept_from::show);
    route.get("/examples/sub-program", sub_program::show);
    route.get("/examples/display-timing", display_timing::show);
}
