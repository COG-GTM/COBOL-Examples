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

#[test]
fn every_cobol_program_in_the_repo_is_catalogued() {
    let repo = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
    let catalogued: Vec<&str> = GROUPS
        .iter()
        .flat_map(|group| group.examples)
        .flat_map(|example| example.sources)
        .map(|source| source.path)
        .collect();

    let mut programs = Vec::new();
    for example_dir in std::fs::read_dir(&repo).unwrap() {
        let example_dir = example_dir.unwrap().path();
        let example = example_dir.file_name().unwrap().to_string_lossy().into_owned();
        if !example_dir.is_dir() || example.starts_with('.') || example == "laravel-rust" {
            continue;
        }
        for file in std::fs::read_dir(&example_dir).unwrap() {
            let name = file.unwrap().file_name().to_string_lossy().into_owned();
            if name.ends_with(".cbl") {
                programs.push(format!("{example}/{name}"));
            }
        }
    }

    assert!(!programs.is_empty());
    for program in programs {
        assert!(
            catalogued.contains(&program.as_str()),
            "{program} is not in the catalog"
        );
    }
}
