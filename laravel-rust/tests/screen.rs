use app::http::handlers::screen::accept::{self, AcceptInput};
use app::http::handlers::screen::mouse::{CANVAS_LINES, COLUMNS, Event, Paint};
use app::http::handlers::screen::screen_size::{self, Terminal};
use app::http::handlers::screen::{accept_secure, typed_into_field};
use laravel::testing::prelude::*;

fn fixture(name: &str) -> String {
    let path = format!("{}/tests/fixtures/screen/{name}", env!("CARGO_MANIFEST_DIR"));

    std::fs::read_to_string(path).unwrap().trim_end().to_string()
}

fn readme_input() -> AcceptInput {
    AcceptInput {
        simple: Some("test".into()),
        timeout: None,
        auto_skip: Some("1234567890123456".into()),
        no_echo: Some("test".into()),
        upper: Some("Test me".into()),
    }
}

#[laravel::test]
async fn accept_matches_the_cobol_program(_app: Application) {
    let input = readme_input();

    let console = accept::console(&input);
    let console: Vec<&str> = console.iter().map(|line| line.trim_end()).collect();
    assert_eq!(console.join("\n"), fixture("accept_console.txt"));
    assert_eq!(accept::screen(&input).text(), fixture("accept_screen.txt"));
}

#[laravel::test]
async fn typing_past_a_field_overwrites_its_last_position(_app: Application) {
    assert_eq!(typed_into_field("abcdefghijklmnopqrstuvwxyz", 16), "abcdefghijklmnoz");
    assert_eq!(typed_into_field("abc", 5), "abc  ");
}

#[laravel::test]
async fn the_accept_form_runs_the_program(app: Application) {
    app.get("/examples/accept")
        .await
        .assert_ok()
        .assert_see("Enter 16 chars to auto skip")
        .assert_dont_see("hasn't been ported yet");

    app.post("/examples/accept")
        .form([
            ("simple", "a value longer than sixteen"),
            ("timeout", ""),
            ("auto_skip", "1234567890123456"),
            ("no_echo", "hidden"),
            ("upper", "Test me"),
        ])
        .await
        .assert_ok()
        .assert_see("Simple accept. Enter a value: a value longer than sixteen")
        .assert_see("You entered: a value longer t")
        .assert_see("TEST ME")
        .assert_see(accept_secure_exit());
}

#[laravel::test]
async fn the_accept_form_rejects_more_than_sixteen_auto_skip_characters(app: Application) {
    let response = app
        .post("/examples/accept")
        .from("/examples/accept")
        .form([("simple", "keep me"), ("auto_skip", "12345678901234567")])
        .await;
    response.assert_redirect_back_with_errors(&["auto_skip"]);

    app.get("/examples/accept")
        .with_cookies_from(&response)
        .await
        .assert_see_html(r#"name="simple" value="keep me""#)
        .assert_see("must not be greater than 16 characters");
}

#[laravel::test]
async fn accept_secure_matches_the_cobol_program(_app: Application) {
    assert_eq!(accept_secure::screen("password").text(), fixture("accept_secure.txt"));
    assert_eq!(
        accept_secure::screen("abcdefghijklmnopqrstuvwxyz").text(),
        fixture("accept_secure_overflow.txt")
    );
}

#[laravel::test]
async fn the_accept_secure_form_masks_then_shows_the_password(app: Application) {
    app.post("/examples/accept-secure")
        .form([("password", "password")])
        .await
        .assert_ok()
        .assert_see("Enter password: ********")
        .assert_see("You entered: password");
}

#[laravel::test]
async fn screen_size_matches_the_cobol_program(_app: Application) {
    let read = |lines, columns, read| screen_size::screen(&Terminal { lines, columns, read }).text();

    assert_eq!(read(24, 80, 1), fixture("screen_size_accept.txt"));
    assert_eq!(read(30, 100, 4), fixture("screen_size_call.txt"));
    assert_eq!(read(30, 100, 7), fixture("screen_size_done.txt"));
}

#[laravel::test]
async fn cbl_get_scr_size_wraps_past_255_columns(_app: Application) {
    let read = |read| {
        screen_size::screen(&Terminal {
            lines: 24,
            columns: 300,
            read,
        })
        .text()
    };

    assert!(read(1).contains("Columns: 300"));
    assert!(read(4).contains("Columns:  44"));
}

#[laravel::test]
async fn the_screen_size_page_steps_through_the_reads(app: Application) {
    app.get("/examples/screen-size")
        .await
        .assert_ok()
        .assert_see("Columns:  80")
        .assert_see("Read 1 of 6");

    app.get("/examples/screen-size?lines=30&columns=100&read=4")
        .await
        .assert_ok()
        .assert_see("Using 'CBL_GET_SCR_SIZE' to get screen size:")
        .assert_see("Columns: 100");

    app.get("/examples/screen-size?lines=30&columns=100&read=7")
        .await
        .assert_ok()
        .assert_see("Done.")
        .assert_see("The program has ended");
}

#[laravel::test]
async fn the_screen_size_page_ignores_a_bad_size(app: Application) {
    app.get("/examples/screen-size?lines=abc&columns=5000")
        .await
        .assert_ok()
        .assert_see("Columns:  80")
        .assert_see("  Lines:  24");
}

#[laravel::test]
async fn mouse_starts_like_the_cobol_program(_app: Application) {
    assert_eq!(Paint::start().screen().text(), fixture("mouse_start.txt"));
}

#[laravel::test]
async fn mouse_paints_clicked_cells_in_the_current_color(_app: Application) {
    let paint = Paint::start()
        .step(Event::Key('9'))
        .step(Event::Click { line: 2, column: 5 })
        .step(Event::Key('3'))
        .step(Event::Click { line: 18, column: 80 })
        .step(Event::Click { line: 19, column: 1 });

    assert_eq!(paint.color, 3);
    assert_eq!(paint.canvas[COLUMNS + 4], Some(7));
    assert_eq!(paint.canvas[CANVAS_LINES * COLUMNS - 1], Some(3));
    assert_eq!(paint.canvas.iter().flatten().count(), 2);
    assert!(!paint.stopped);
}

#[laravel::test]
async fn mouse_stops_on_escape_or_q(_app: Application) {
    assert!(Paint::start().step(Event::Escape).stopped);
    assert!(Paint::start().step(Event::Key('q')).stopped);
    assert!(!Paint::start().step(Event::Key('x')).stopped);
}

#[laravel::test]
async fn the_mouse_page_paints_a_clicked_cell(app: Application) {
    let blank = ".".repeat(CANVAS_LINES * COLUMNS);

    app.get("/examples/mouse")
        .await
        .assert_ok()
        .assert_see("Current Draw color:");

    let mut painted = blank.clone();
    painted.replace_range(0..1, "1");

    app.post("/examples/mouse")
        .form([("canvas", blank.as_str()), ("color", "1"), ("cell", "1-1")])
        .await
        .assert_ok()
        .assert_see_html(&format!(r#"name="canvas" value="{painted}""#))
        .assert_see_html(r#"value="1-1" class="bg-1""#);

    app.post("/examples/mouse")
        .form([("canvas", blank.as_str()), ("color", "1"), ("escape", "1")])
        .await
        .assert_ok()
        .assert_see("The program has ended");
}

#[laravel::test]
async fn the_mouse_page_rejects_a_bad_canvas(app: Application) {
    let bad = "x".repeat(CANVAS_LINES * COLUMNS);

    app.post("/examples/mouse")
        .form([("canvas", bad.as_str()), ("color", "1"), ("cell", "1-1")])
        .await
        .assert_invalid(&["canvas"]);
}

fn accept_secure_exit() -> &'static str {
    app::http::handlers::screen::EXIT_WAIT_MESSAGE
}
