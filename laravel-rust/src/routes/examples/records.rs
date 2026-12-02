use laravel::prelude::*;

use crate::http::handlers::records::{json_generate, redefines, search, xml_generate};

pub fn routes(route: &mut Router) {
    route.get("/examples/redefines", redefines::show);
    route.get("/examples/search", search::show);
    route.get("/examples/json-generate", json_generate::show);
    route.get("/examples/xml-generate", xml_generate::show);
}
