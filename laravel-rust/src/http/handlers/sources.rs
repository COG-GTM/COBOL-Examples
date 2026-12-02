use laravel::prelude::*;
use laravel::view::View;

use crate::catalog;

pub async fn show(Params(slug): Params<String>) -> laravel::Result<View> {
    let Some(example) = catalog::find(&slug) else {
        laravel::abort!(404);
    };

    Ok(view("sources.show", data! { example }))
}
