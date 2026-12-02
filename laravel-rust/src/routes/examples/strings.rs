use laravel::prelude::*;

use crate::http::handlers::strings::{comp, display, is_numeric, numval, trim, unstring};

pub fn routes(route: &mut Router) {
    route.get("/examples/trim", trim::show);
    route.get("/examples/unstring", unstring::show);
    route.get("/examples/is-numeric", is_numeric::show);
    route.get("/examples/numval", numval::show);
    route.get("/examples/comp-test", comp::show);
    route.get("/examples/display-test", display::show);
}
