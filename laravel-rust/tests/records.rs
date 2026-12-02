use app::http::handlers::records::{Record, json_generate, redefines, search, xml_generate};
use laravel::testing::prelude::*;

fn fixture(name: &str) -> String {
    std::fs::read_to_string(format!("{}/tests/fixtures/records/{name}", env!("CARGO_MANIFEST_DIR")))
        .expect("fixture exists")
}

#[test]
fn redefines_matches_cobc_byte_for_byte() {
    let expected = std::fs::read(format!(
        "{}/tests/fixtures/records/redefines.txt",
        env!("CARGO_MANIFEST_DIR")
    ))
    .unwrap();

    assert_eq!(redefines::output(), expected);
}

#[test]
fn comp2_displays_like_gnucobol() {
    assert_eq!(redefines::display_comp2(12345.63), "12345.63");
    assert_eq!(redefines::display_comp2(1.0e-6), "1E-6");
    assert_eq!(redefines::display_comp2(1.234567890123457e17), "1.234567890123457E+17");
}

#[test]
fn search_matches_cobc_for_the_readme_input() {
    assert_eq!(search::output(&search::Input::SAMPLE), fixture("search.txt"));
}

#[test]
fn search_matches_cobc_when_nothing_is_found() {
    let input = search::Input {
        id: "9",
        id_1: "2",
        id_2: "102",
        id_3: "498",
        unkeyed_id: "7",
    };

    assert_eq!(search::output(&input), fixture("search-not-found.txt"));
}

#[test]
fn search_reads_ids_the_way_accept_does() {
    let input = search::Input {
        id: "+3",
        id_1: " 2",
        id_2: "1,02",
        id_3: "0499",
        unkeyed_id: "3x",
    };

    assert_eq!(search::output(&input), fixture("search-lenient-input.txt"));
    assert_eq!(search::accept_numeric("12345", 4), 1234);
    assert_eq!(search::accept_numeric("102.9", 4), 102);
    assert_eq!(search::accept_numeric("1a2", 4), 0);
    assert_eq!(search::accept_numeric("", 4), 0);
    assert_eq!(search::accept_numeric("1+02", 4), 0);
    assert_eq!(search::accept_numeric("12-", 4), 12);
    assert_eq!(search::accept_numeric("1\u{e9}x2", 4), 1);
}

#[test]
fn generate_matches_cobc_for_each_record() {
    let cases = [
        ("", Record::sample()),
        ("-disabled", Record::new("Test Name", "Test Value", "", false)),
        ("-escaped", Record::new("  A&B<C>", "'\"q/\\>x", "", true)),
        ("-blank", Record::new("", "", " x", true)),
        ("-nbsp", Record::new("\u{a0}", "ééééé", "", true)),
    ];

    for (suffix, record) in cases {
        assert_eq!(
            json_generate::output(&record),
            fixture(&format!("json-generate{suffix}.txt"))
        );
        assert_eq!(
            xml_generate::output(&record),
            fixture(&format!("xml-generate{suffix}.txt"))
        );
    }
}

#[test]
fn xml_generate_escapes_carriage_returns() {
    let record = Record::new("a\rb", "Test Value", "", true);

    assert_eq!(xml_generate::output(&record), fixture("xml-generate-cr.txt"));
}

#[test]
fn xml_generate_hex_encodes_control_characters() {
    let record = Record::new("z\u{1}b", "Test Value", "", true);

    assert_eq!(xml_generate::output(&record), fixture("xml-generate-hex.txt"));
}

#[test]
fn xml_generate_self_closes_an_empty_record() {
    let record = Record::new("", "", "", true);

    assert_eq!(xml_generate::output(&record), fixture("xml-generate-empty.txt"));
}

#[test]
fn xml_generate_fails_when_the_document_overflows_its_buffer() {
    let record = Record::new("&&&&&&&&&&", "&&&&&&&&&&", "&&&&&&&&&&", true);

    assert_eq!(xml_generate::output(&record), fixture("xml-generate-overflow.txt"));
}

#[laravel::test]
async fn the_redefines_page_shows_both_views_of_the_storage(app: Application) {
    app.get("/examples/redefines")
        .await
        .assert_ok()
        .assert_dont_see("hasn't been ported yet")
        .assert_see_in_order(&["First Name: SET CORP V", "Last Name: ALUE"])
        .assert_see("ws-data-comp-value comp-2: 6.041250258948924E-154");
}

#[laravel::test]
async fn the_search_page_reads_a_cleared_box_as_zero(app: Application) {
    app.get("/examples/search?id=&id_1=2&id_2=102&id_3=499&unkeyed_id=")
        .await
        .assert_ok()
        .assert_see_in_order(&["Item not found.", "Item Name: test item 2", "Item not found."]);
}

#[laravel::test]
async fn the_search_page_reads_all_cleared_boxes_as_zero(app: Application) {
    app.get("/examples/search?id=&id_1=&id_2=&id_3=&unkeyed_id=")
        .await
        .assert_ok()
        .assert_see_in_order(&["Item not found.", "Item not found.", "Item not found."])
        .assert_dont_see("Item Name:");
}

#[laravel::test]
async fn the_search_page_runs_the_readme_input_by_default(app: Application) {
    app.get("/examples/search").await.assert_ok().assert_see_in_order(&[
        "Item id-1: 0003",
        "Item id-1: 0002",
        "ws-no-key-id: 0001",
    ]);
}

#[laravel::test]
async fn the_search_page_searches_for_the_typed_ids(app: Application) {
    app.get("/examples/search?id=1&id_1=3&id_2=103&id_3=498&unkeyed_id=9")
        .await
        .assert_ok()
        .assert_see_in_order(&["Item Name: test item 1", "Item Name: test item 3", "Item not found."]);
}

#[laravel::test]
async fn the_json_page_generates_the_sample_record(app: Application) {
    app.get("/examples/json-generate")
        .await
        .assert_ok()
        .assert_see(r#"{"ws-record":{"name":"Test Name","value":"Test Value","ws-record-blank":" ","enabled":"true"}}"#)
        .assert_see("JSON output character count: 0094");
}

#[laravel::test]
async fn the_json_page_generates_a_typed_record(app: Application) {
    app.get("/examples/json-generate?name=Ada&value=Lovelace+1815&blank=&flag=false")
        .await
        .assert_ok()
        .assert_see(r#"{"ws-record":{"name":"Ada","value":"Lovelace 1","ws-record-blank":" ","enabled":"false"}}"#);
}

#[laravel::test]
async fn the_record_pages_keep_leading_spaces(app: Application) {
    app.get("/examples/json-generate?name=%20%20Ada&value=&blank=&flag=true")
        .await
        .assert_ok()
        .assert_see(r#""name":"  Ada","#);
    app.get("/examples/search?id=%20%20%2012345&id_1=2&id_2=102&id_3=499&unkeyed_id=1")
        .await
        .assert_ok()
        .assert_see("Item Name: test item 1");
}

#[laravel::test]
async fn the_xml_page_leaves_out_blank_fields(app: Application) {
    app.get("/examples/xml-generate?name=&value=a%26b&blank=&flag=true")
        .await
        .assert_ok()
        .assert_see(r#"<ws-record enabled="true"><value>a&amp;b</value></ws-record>"#)
        .assert_dont_see("<name>");
}
