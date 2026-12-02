use laravel::prelude::*;

use crate::http::handlers::files::{merge_sort, report_writer};

pub fn routes(route: &mut Router) {
    route.get("/examples/merge-sort", merge_sort::show);
    route.get("/examples/report-writer", report_writer::show);
}
