use app::http::handlers::sql::Account;
use app::seeders;
use laravel::model::row;
use laravel::testing::prelude::*;

fn fixture(name: &str) -> String {
    std::fs::read_to_string(format!("{}/tests/fixtures/sql/{name}.txt", env!("CARGO_MANIFEST_DIR"))).unwrap()
}

async fn assert_cursor_output(app: &Application, query: &str, fixture_name: &str) {
    let response = app.get(format!("/examples/sql-example?{query}")).await;
    response.assert_ok();

    let expected = fixture(fixture_name);
    let body = response.text();
    let start = body.find("<pre class=\"sql-output\">").unwrap() + "<pre class=\"sql-output\">".len();
    let end = start + body[start..].find("</pre>").unwrap();

    assert_eq!(&body[start..end], expected, "?{query}");
}

#[laravel::test]
async fn the_seeder_inserts_the_test_accounts(app: Application) {
    app.seed(seeders::accounts).await;

    app.assert_database_count("accounts", 11).await;
    app.assert_database_has(
        "accounts",
        json!({ "first_name": "Paula", "phone": "1555550165", "is_enabled": "N" }),
    )
    .await;
}

#[laravel::test]
async fn seeding_replaces_existing_accounts(app: Application) {
    Account::insert([row!(Account {
        first_name: "Stale",
        last_name: "Account",
        phone: "15555550999",
        address: "1 Old St, Nowhere",
        is_enabled: "Y",
    })])
    .await
    .unwrap();

    app.seed(seeders::accounts).await;

    app.assert_database_missing("accounts", json!({ "first_name": "Stale" }))
        .await;
    app.assert_database_count("accounts", 11).await;
    assert_cursor_output(&app, "cursor=all", "all").await;
}

#[laravel::test]
async fn the_page_shows_the_menu_before_a_cursor_is_chosen(app: Application) {
    app.get("/examples/sql-example")
        .await
        .assert_ok()
        .assert_see("List all accounts")
        .assert_see("List disabled accounts")
        .assert_see("Query accounts")
        .assert_dont_see("ACCOUNTS:");
}

#[laravel::test]
async fn the_all_cursor_fetches_every_account(app: Application) {
    app.seed(seeders::accounts).await;

    assert_cursor_output(&app, "cursor=all", "all").await;
}

#[laravel::test]
async fn the_disabled_cursor_fetches_disabled_accounts(app: Application) {
    app.seed(seeders::accounts).await;

    assert_cursor_output(&app, "cursor=disabled", "disabled").await;
}

#[laravel::test]
async fn the_query_cursor_matches_the_cobol_program(app: Application) {
    app.seed(seeders::accounts).await;

    for (search, fixture_name) in [
        ("Tester1", "query_tester1"),
        ("555", "query_phone_555"),
        ("", "query_blank"),
        ("tester", "query_lowercase"),
        ("a_e", "query_wildcard"),
        ("5%250", "query_percent"),
    ] {
        assert_cursor_output(&app, &format!("cursor=query&search={search}"), fixture_name).await;
    }
}

#[laravel::test]
async fn the_query_cursor_reads_the_first_48_characters_and_trims_them(app: Application) {
    app.seed(seeders::accounts).await;

    assert_cursor_output(&app, "cursor=query&search=%20%20Tester1%20%20", "query_tester1").await;
    let past_the_field = format!("cursor=query&search={}Tester1", "%20".repeat(48));
    assert_cursor_output(&app, &past_the_field, "query_blank").await;
}

#[laravel::test]
async fn an_empty_table_fetches_no_rows(app: Application) {
    app.get("/examples/sql-example?cursor=all")
        .await
        .assert_ok()
        .assert_see("ACCOUNTS:")
        .assert_dont_see("Tester");
}
