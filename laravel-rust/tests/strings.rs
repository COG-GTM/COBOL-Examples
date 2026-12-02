use laravel::testing::prelude::*;
use serde_json::Value;

macro_rules! fixture {
    ($name:literal) => {
        include_str!(concat!("fixtures/strings/", $name, ".txt"))
    };
}

fn url(path: &str, query: &[(&str, &str)]) -> String {
    let encode = |text: &str| -> String {
        text.bytes()
            .map(|byte| match byte {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => (byte as char).to_string(),
                _ => format!("%{byte:02X}"),
            })
            .collect()
    };
    let pairs: Vec<String> = query
        .iter()
        .map(|(key, value)| format!("{key}={}", encode(value)))
        .collect();

    format!("{path}?run=1&{}", pairs.join("&"))
}

#[laravel::test]
async fn trim_matches_the_cobol_program(app: Application) {
    app.get("/examples/trim")
        .await
        .assert_ok()
        .assert_view_is("examples.strings.program")
        .assert_view_has("output", fixture!("trim"))
        .assert_see("--hello world--");
}

#[laravel::test]
async fn unstring_matches_the_cobol_program(app: Application) {
    app.get("/examples/unstring")
        .await
        .assert_ok()
        .assert_view_has("output", fixture!("unstring"))
        .assert_see("FIELDS FILLED: 06");
}

#[laravel::test]
async fn is_numeric_runs_the_readme_input_by_default(app: Application) {
    app.get("/examples/is-numeric")
        .await
        .assert_ok()
        .assert_view_has("output", fixture!("is-numeric-readme"))
        .assert_see("0000000123 is numeric!")
        .assert_see_html(r#"<input type="hidden" name="run" value="1">"#);
}

#[laravel::test]
async fn is_numeric_keeps_spaces_and_truncates_to_the_field(app: Application) {
    let cases = [
        ("plain=++42&justified=4+2&trimmed=++", fixture!("is-numeric-spaces")),
        (
            "plain=12345678901234&justified=12345678901234&trimmed=%200012345678x",
            fixture!("is-numeric-overflow"),
        ),
    ];

    for (query, expected) in cases {
        app.get(format!("/examples/is-numeric?run=1&{query}"))
            .await
            .assert_ok()
            .assert_view_has("output", expected);
    }
}

#[laravel::test]
async fn numval_matches_the_cobol_program(app: Application) {
    let cases = [
        ("12.5", "7", fixture!("numval-readme")),
        ("5CR", "0", fixture!("numval-credit")),
        ("12345678CR", "0", fixture!("numval-trailing-credit")),
        ("1-2", "3.9", fixture!("numval-sign-inside")),
        ("1,000", "5", fixture!("numval-comma")),
        ("99999.99999", "9999999999", fixture!("numval-largest")),
        ("-0.1", "0", fixture!("numval-tenth")),
        (".00001", "0", fixture!("numval-tiny")),
    ];

    for (first, second, expected) in cases {
        app.get(url("/examples/numval", &[("first", first), ("second", second)]))
            .await
            .assert_ok()
            .assert_view_has("output", expected);
    }
}

#[laravel::test]
async fn comp_matches_the_cobol_program(app: Application) {
    let cases = [
        ("5", fixture!("comp-readme")),
        ("1234", fixture!("comp-overflow")),
        ("-7", fixture!("comp-negative")),
        ("a1", fixture!("comp-junk")),
        ("", fixture!("comp-blank")),
    ];

    for (input, expected) in cases {
        app.get(url("/examples/comp-test", &[("input", input)]))
            .await
            .assert_ok()
            .assert_view_has("output", expected);
    }
}

#[laravel::test]
async fn display_draws_the_screen_the_cobol_program_draws(app: Application) {
    let response = app.get("/examples/display-test").await;

    response
        .assert_ok()
        .assert_view_is("examples.strings.display")
        .assert_view_has("bells", 1)
        .assert_see(&format!("    hello world{}\n    hello world", " ".repeat(65)))
        .assert_see_html(r#"<span style="color: #c19c00; background: #3a96dd;">hello world</span>"#);

    response.assert_view_where("rows", |rows: Vec<Vec<Value>>| {
        let mut lines: Vec<String> = rows
            .iter()
            .map(|row| {
                let line: String = row.iter().filter_map(|span| span["text"].as_str()).collect();
                line.trim_end().to_string()
            })
            .collect();
        while lines.last().is_some_and(String::is_empty) {
            lines.pop();
        }

        lines.join("\n") + "\n" == fixture!("display-test")
    });
}

#[laravel::test]
async fn every_strings_example_is_ported(app: Application) {
    for slug in ["trim", "unstring", "is-numeric", "numval", "comp-test", "display-test"] {
        app.get(format!("/examples/{slug}"))
            .await
            .assert_ok()
            .assert_dont_see("hasn't been ported yet");
    }
}
