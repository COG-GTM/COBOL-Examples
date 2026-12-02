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
    collect_cobol_programs(&repo, &repo, &mut programs);

    assert!(!programs.is_empty());
    for program in programs {
        assert!(
            catalogued.contains(&program.as_str()),
            "{program} is not in the catalog"
        );
    }
}

fn collect_cobol_programs(repo: &std::path::Path, dir: &std::path::Path, programs: &mut Vec<String>) {
    for entry in std::fs::read_dir(dir).unwrap() {
        let path = entry.unwrap().path();
        let name = path.file_name().unwrap().to_string_lossy();
        if path.is_dir() {
            if !name.starts_with('.') && name != "laravel-rust" && name != "react-app" {
                collect_cobol_programs(repo, &path, programs);
            }
        } else if name.ends_with(".cbl") {
            let relative = path.strip_prefix(repo).unwrap();
            programs.push(relative.to_string_lossy().replace('\\', "/"));
        }
    }
}
