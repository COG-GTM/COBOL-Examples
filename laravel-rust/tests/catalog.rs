use app::catalog::GROUPS;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_index_lists_every_example(app: Application) {
    let response = app.get("/").await;
    response.assert_ok();

    for example in GROUPS.iter().flat_map(|group| group.examples) {
        response
            .assert_see(example.title)
            .assert_see_html(&format!(r#"href="/examples/{}""#, example.slug));
    }
}

#[laravel::test]
async fn an_unported_example_links_to_its_source(app: Application) {
    let unported = GROUPS
        .iter()
        .flat_map(|group| group.examples)
        .find(|example| !example.ported);

    if let Some(example) = unported {
        app.get(format!("/examples/{}", example.slug))
            .await
            .assert_ok()
            .assert_see("hasn't been ported yet")
            .assert_see_html(&format!(r#"href="/examples/{}/source""#, example.slug));
    }
}

#[laravel::test]
async fn the_source_page_shows_the_cobol_program(app: Application) {
    app.get("/examples/trim/source")
        .await
        .assert_ok()
        .assert_see("trim/trim.cbl")
        .assert_see("procedure division");
}

#[laravel::test]
async fn an_unknown_example_is_not_found(app: Application) {
    app.get("/examples/nope").await.assert_not_found();
}
