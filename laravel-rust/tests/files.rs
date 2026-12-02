use app::http::handlers::files::{merge_sort, report_writer};
use laravel::testing::prelude::*;

// Fixtures are the real console output and report.txt of the programs compiled with GnuCOBOL
// 3.1.2 (`cobc -x`) and run on the input each test describes.
const MERGE_SORT_OUTPUT: &str = include_str!("fixtures/files/merge-sort-output.txt");
const MERGE_SORT_CUSTOM_OUTPUT: &str = include_str!("fixtures/files/merge-sort-custom-output.txt");

const CUSTOM_FILE_1: &str = "5,dup-east,first-a,100,east-5\n2,last-2,first-2,100,east-2\n123456,big-id,first-big,777777,truncated\n0,zero,first-0,5,\n";
const CUSTOM_FILE_2: &str = "5,dup-west,first-b,100,west-5\n1,last-1,first-1,900,west-1\n2,last-2w,first-2w,5,west-2\n";

fn lines(output: &str) -> Vec<String> {
    output.lines().map(str::to_owned).collect()
}

fn customers(text: &str) -> Vec<merge_sort::Customer> {
    let mut errors = Vec::new();
    let customers = merge_sort::parse(text, "test", &mut errors);
    assert!(errors.is_empty(), "{errors:?}");
    customers
}

fn query(pairs: &[(&str, &str)]) -> String {
    let encode = |value: &str| {
        value
            .bytes()
            .map(|byte| match byte {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' => (byte as char).to_string(),
                _ => format!("%{byte:02X}"),
            })
            .collect::<String>()
    };

    pairs
        .iter()
        .map(|(key, value)| format!("{key}={}", encode(value)))
        .collect::<Vec<_>>()
        .join("&")
}

#[test]
fn merge_sort_displays_what_the_cobol_program_does() {
    let east = customers(merge_sort::TEST_FILE_1);
    let west = customers(merge_sort::TEST_FILE_2);

    assert_eq!(merge_sort::run(&east, &west).display, lines(MERGE_SORT_OUTPUT));
}

#[test]
fn merge_sort_keeps_equal_keys_in_input_order_and_truncates_numbers_to_five_digits() {
    let run = merge_sort::run(&customers(CUSTOM_FILE_1), &customers(CUSTOM_FILE_2));

    assert_eq!(run.display, lines(MERGE_SORT_CUSTOM_OUTPUT));
}

#[test]
fn merge_sort_writes_the_files_the_cobol_program_does() {
    let run = merge_sort::run(&customers(CUSTOM_FILE_1), &customers(CUSTOM_FILE_2));

    assert_eq!(
        run.test_file_1,
        lines(include_str!("fixtures/files/merge-sort-custom-test-file-1.txt"))
    );
    assert_eq!(
        run.test_file_2,
        lines(include_str!("fixtures/files/merge-sort-custom-test-file-2.txt"))
    );
    assert_eq!(
        run.merge_output,
        lines(include_str!("fixtures/files/merge-sort-custom-merge-output.txt"))
    );
    assert_eq!(
        run.sorted_contract_id,
        lines(include_str!("fixtures/files/merge-sort-custom-sorted-contract-id.txt"))
    );
}

#[test]
fn merge_sort_reports_lines_it_cannot_read() {
    let mut errors = Vec::new();
    merge_sort::parse("1,a,b,2,c\n\nx,a,b,2,c\n1,a,b\n", "test-file-1.txt", &mut errors);

    assert_eq!(
        errors,
        [
            "test-file-1.txt line 3: customer id must be a whole number",
            "test-file-1.txt line 4: expected 5 comma-separated fields",
        ]
    );
}

#[laravel::test]
async fn the_merge_sort_page_runs_the_program_on_its_test_data(app: Application) {
    app.get("/examples/merge-sort")
        .await
        .assert_ok()
        .assert_see("test-file-1.txt")
        .assert_see_in_order(&["Merging and sorting files...", "00001last-1", "00999last-999", "Done."])
        .assert_dont_see("hasn't been ported yet");
}

#[laravel::test]
async fn the_merge_sort_page_runs_the_program_on_edited_records(app: Application) {
    let url = format!(
        "/examples/merge-sort?{}",
        query(&[
            ("submitted", "true"),
            ("file_1", CUSTOM_FILE_1),
            ("file_2", CUSTOM_FILE_2)
        ])
    );

    app.get(url).await.assert_ok().assert_see_in_order(&[
        "Sorting merged file",
        "23456big-id",
        "00005dup-east",
        "00005dup-west",
    ]);
}

#[laravel::test]
async fn the_merge_sort_page_shows_errors_instead_of_running(app: Application) {
    let url = format!(
        "/examples/merge-sort?{}",
        query(&[("submitted", "true"), ("file_1", "one,a,b,2,c")])
    );

    app.get(url)
        .await
        .assert_ok()
        .assert_see("test-file-1.txt line 1: customer id must be a whole number")
        .assert_dont_see("Done.");
}

#[test]
fn report_writer_prints_and_writes_what_the_cobol_program_does() {
    let run = report_writer::run(report_writer::INPUT_TXT);

    assert_eq!(
        run.display,
        lines(include_str!("fixtures/files/report-writer-output.txt"))
    );
    assert_eq!(
        run.report,
        lines(include_str!("fixtures/files/report-writer-report.txt"))
    );
}

#[test]
fn report_writer_continues_on_a_second_page_after_37_detail_lines() {
    let run = report_writer::run(include_str!("fixtures/files/report-writer-two-pages-input.txt"));

    assert_eq!(
        run.display,
        lines(include_str!("fixtures/files/report-writer-two-pages-output.txt"))
    );
    assert_eq!(
        run.report,
        lines(include_str!("fixtures/files/report-writer-two-pages-report.txt"))
    );
}

#[test]
fn report_writer_pads_cuts_and_zero_fills_irregular_lines() {
    let run = report_writer::run(include_str!("fixtures/files/report-writer-irregular-input.txt"));

    assert_eq!(
        run.display,
        lines(include_str!("fixtures/files/report-writer-irregular-output.txt"))
    );
    assert_eq!(
        run.report,
        lines(include_str!("fixtures/files/report-writer-irregular-report.txt"))
    );
}

#[test]
fn report_writer_generates_one_blank_line_for_an_empty_input_file() {
    let run = report_writer::run("");

    assert_eq!(
        run.display,
        lines(include_str!("fixtures/files/report-writer-empty-output.txt"))
    );
    assert_eq!(
        run.report,
        lines(include_str!("fixtures/files/report-writer-empty-report.txt"))
    );
}

#[laravel::test]
async fn the_report_writer_page_runs_the_program_on_input_txt(app: Application) {
    app.get("/examples/report-writer")
        .await
        .assert_ok()
        .assert_see_in_order(&[
            "Starting test report program.",
            "Terminate report.",
            "Customer Order Report",
            "PAGE   1",
        ])
        .assert_see("   003345     Test Name2               PHY   12")
        .assert_dont_see("hasn't been ported yet");
}

#[laravel::test]
async fn the_report_writer_page_keeps_edited_input_untrimmed(app: Application) {
    let url = format!(
        "/examples/report-writer?{}",
        query(&[("submitted", "true"), ("input", " 1 2 3Al                  M  1 \n")])
    );

    app.get(url).await.assert_ok().assert_see("   010203     Al");
}

#[laravel::test]
async fn the_report_writer_page_runs_an_empty_input_file(app: Application) {
    app.get("/examples/report-writer?submitted=true&input=")
        .await
        .assert_ok()
        .assert_see("   000000                                    00")
        .assert_dont_see("003345");
}

#[laravel::test]
async fn the_report_writer_page_keeps_a_leading_blank_line_in_the_editor(app: Application) {
    app.get("/examples/report-writer?submitted=true&input=%0A000001Al")
        .await
        .assert_ok()
        .assert_see("spellcheck=\"false\">\n\n000001Al");
}
