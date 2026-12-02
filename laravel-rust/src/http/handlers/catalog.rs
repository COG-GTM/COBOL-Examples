use laravel::prelude::*;
use laravel::view::View;

use crate::catalog::{self, GROUPS};

pub async fn index() -> View {
    view("catalog.index", data! { groups => GROUPS })
}

pub async fn show(Params(slug): Params<String>) -> laravel::Result<View> {
    let Some(example) = catalog::find(&slug) else {
        laravel::abort!(404);
    };

    Ok(view("catalog.show", data! { example }))
}
