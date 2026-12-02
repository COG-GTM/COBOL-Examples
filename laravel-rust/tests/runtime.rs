use app::http::handlers::runtime::accept_from::{self, Terminal};
use app::http::handlers::runtime::display_timing::{self, Time};
use app::http::handlers::runtime::{command_args, split, sub_program};
use laravel::testing::prelude::*;
use laravel::time::ZonedDateTime;

fn args(list: &[&str]) -> Vec<String> {
    list.iter().map(|arg| arg.to_string()).collect()
}

fn terminal<'a>(args: &'a [String]) -> Terminal<'a> {
    Terminal {
        args,
        console: "typed",
        user: "ubuntu",
        lines: 24,
        columns: 80,
    }
}

fn frozen() -> ZonedDateTime {
    at("09")
}

fn at(hundredths: &str) -> ZonedDateTime {
    format!("2024-02-29T13:05:09.{hundredths}+00:00[UTC]").parse().unwrap()
}

#[test]
fn a_command_line_splits_like_a_shell() {
    assert_eq!(
        split(r#"  'this is one' "two  words" plain "#),
        args(&["this is one", "two  words", "plain"])
    );
    assert_eq!(split(r#"a "" b"#), args(&["a", "", "b"]));
    assert_eq!(split(r#"two\ words "a \" b""#), args(&["two words", "a \" b"]));
    assert_eq!(split(r#""c:\dir" end\"#), args(&[r"c:\dir", r"end\"]));
    assert_eq!(split("one\u{a0}arg"), args(&["one\u{a0}arg"]));
    assert!(split("   ").is_empty());
}

#[test]
fn read_cmd_line_args_matches_cobc() {
    assert_eq!(
        command_args::full(&[]),
        include_str!("fixtures/runtime/read_cmd_line_args.txt")
    );
    assert_eq!(
        command_args::full(&args(&["hello", "--TEST", "world"])),
        include_str!("fixtures/runtime/read_cmd_line_args_test.txt")
    );
}

#[test]
fn read_specific_cmd_line_args_matches_cobc() {
    let long = "x".repeat(120);

    assert_eq!(
        command_args::each(&args(&["one", "two words", "three", &long])),
        include_str!("fixtures/runtime/read_specific_cmd_line_args.txt")
    );
    assert_eq!(
        command_args::each(&[]),
        include_str!("fixtures/runtime/read_specific_cmd_line_args_none.txt")
    );
}

#[test]
fn accept_from_matches_cobc() {
    let given = args(&["this is one cmd arg", "these", "are", "individual"]);

    assert_eq!(
        accept_from::output(&terminal(&given), &frozen()),
        include_str!("fixtures/runtime/accept_from.txt")
    );
    assert_eq!(
        accept_from::output(&terminal(&[]), &at("72")),
        include_str!("fixtures/runtime/accept_from_no_args.txt")
    );
    assert_eq!(
        accept_from::screen(&terminal(&given)),
        include_str!("fixtures/runtime/accept_from_screen.txt")
    );
}

#[test]
fn sub_program_matches_cobc() {
    assert_eq!(
        sub_program::run("hello", "world"),
        include_str!("fixtures/runtime/sub_program.txt")
    );
    assert_eq!(
        sub_program::run("abcdefghijklmnop", ""),
        include_str!("fixtures/runtime/sub_program_truncated.txt")
    );
}

#[test]
fn sub_program_values_never_change_the_headings() {
    let out = sub_program::run("at start", "");

    assert_eq!(out.matches("values at start:").count(), 6);
    assert_eq!(out.matches("values at end:").count(), 6);
    assert_eq!(out.matches("ws-test-item-1: at start").count(), 3);
    assert_eq!(out.matches("ls-test-item-1: at start").count(), 2);
}

#[test]
fn a_short_screen_only_paints_its_rows() {
    let short = Terminal {
        lines: 3,
        ..terminal(&[])
    };

    assert_eq!(accept_from::screen(&short).lines().count(), 3);
}

#[test]
fn display_timing_matches_the_cobc_harness() {
    let times = [
        ("10000000", "10000005"),
        ("10000095", "10000110"),
        ("10005950", "10010020"),
        ("10005990", "10010005"),
        ("12345678", "12345699"),
        ("10000050", "10000020"),
        ("23595999", "00000001"),
        ("10003000", "10003100"),
        ("10001010", "10001240"),
        ("10002080", "10002079"),
    ];
    let runs: Vec<_> = times
        .iter()
        .map(|(start, end)| display_timing::run(time(start), time(end)))
        .collect();

    let mut out: String = runs
        .iter()
        .map(|run| format!("start {}\nend   {}\ndiff  {}\n", run.start, run.end, run.diff))
        .collect();
    out += &display_timing::average(&runs).replace("\n\n", "\n");

    assert_eq!(out, include_str!("fixtures/runtime/display_timing_harness.txt"));
}

fn time(digits: &str) -> Time {
    let part = |range: std::ops::Range<usize>| digits[range].parse().unwrap();

    Time {
        hour: part(0..2),
        minute: part(2..4),
        second: part(4..6),
        hundredths: part(6..8),
    }
}

#[laravel::test]
async fn the_command_args_page_runs_both_programs(app: Application) {
    app.get("/examples/read-command-args?args=hello+--test+%22two+words%22")
        .await
        .assert_ok()
        .assert_see("Full command line args: hello --test two words")
        .assert_see("You entered the '--test' cmd arg!")
        .assert_see(&format!("two words{}\n", " ".repeat(90)));
}

#[laravel::test]
async fn the_accept_from_page_reads_the_clock_and_inputs(app: Application) {
    app.travel_to(frozen());

    app.get("/examples/accept-from?args=a+b&console=typed&user=erik&lines=30&columns=100")
        .await
        .assert_ok()
        .assert_see("accept from argument-number: 000000002")
        .assert_see("accept from date yyyymmdd: 20240229")
        .assert_see("accept from time: 13050909")
        .assert_see("accept from day-of-week: 4")
        .assert_see("accept from user name: erik")
        .assert_see("accept from console: typed")
        .assert_see("Num lines:   030")
        .assert_see("Num cols:    100");
}

#[laravel::test]
async fn the_accept_from_page_falls_back_to_an_80_by_24_screen(app: Application) {
    app.get("/examples/accept-from?lines=999&columns=abc")
        .await
        .assert_ok()
        .assert_see("Num lines:   024")
        .assert_see("Num cols:    080");
}

#[laravel::test]
async fn the_sub_program_page_shows_working_storage_surviving_until_cancel(app: Application) {
    app.get("/examples/sub-program?first=hello&second=world")
        .await
        .assert_ok()
        .assert_see_in_order(&[
            "Calling sub program by reference:",
            "ws-test-item-1: hello",
            "Calling sub program. WS values should be reset:",
            "Main app: replace1  replace2",
        ]);
}

#[laravel::test]
async fn the_display_timing_page_times_both_syntaxes(app: Application) {
    app.travel_to(frozen());

    app.get("/examples/display-timing")
        .await
        .assert_ok()
        .assert_see("display \"@\" at ws-screen-position")
        .assert_see("display \"@\" line ws-row-idx column ws-col-idx")
        .assert_see("13050909")
        .assert_see("00.00");
}

#[laravel::test]
async fn every_runtime_example_is_ported(app: Application) {
    for slug in ["read-command-args", "accept-from", "sub-program", "display-timing"] {
        app.get(format!("/examples/{slug}"))
            .await
            .assert_ok()
            .assert_dont_see("hasn't been ported yet");
    }
}

#[laravel::test]
async fn submitting_empty_fields_runs_every_form(app: Application) {
    for url in [
        "/examples/read-command-args?args=",
        "/examples/sub-program?first=&second=",
    ] {
        app.get(url).await.assert_ok();
    }

    app.get("/examples/accept-from?args=&console=&user=&lines=&columns=")
        .await
        .assert_ok()
        .assert_see("accept from argument-number: 000000000")
        .assert_see("accept from user name: cobol")
        .assert_see("Num lines:   024")
        .assert_see("Num cols:    080");
}

#[laravel::test]
async fn sub_program_values_keep_their_spaces(app: Application) {
    app.get("/examples/sub-program?first=+lead&second=x")
        .await
        .assert_ok()
        .assert_see("Main app:  lead     x");
}
