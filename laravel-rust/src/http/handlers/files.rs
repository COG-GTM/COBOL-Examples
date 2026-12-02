use std::collections::HashMap;

use laravel::http::Request;

// The global TrimStrings middleware would trim the fixed-width records the textareas submit, so the
// pages read their fields from the query string as the browser sent it...
fn raw_query(request: &Request) -> HashMap<String, String> {
    let decode = |text: &str| {
        let bytes = text.as_bytes();
        let mut decoded = Vec::with_capacity(bytes.len());
        let mut index = 0;
        while index < bytes.len() {
            let hex = bytes
                .get(index + 1..index + 3)
                .and_then(|hex| std::str::from_utf8(hex).ok());
            match (bytes[index], hex.and_then(|hex| u8::from_str_radix(hex, 16).ok())) {
                (b'%', Some(byte)) => {
                    decoded.push(byte);
                    index += 3;
                }
                (b'+', _) => {
                    decoded.push(b' ');
                    index += 1;
                }
                (byte, _) => {
                    decoded.push(byte);
                    index += 1;
                }
            }
        }
        String::from_utf8_lossy(&decoded).into_owned()
    };

    request
        .uri()
        .query()
        .unwrap_or_default()
        .split('&')
        .filter_map(|pair| pair.split_once('=').or(Some((pair, ""))))
        .filter(|(name, _)| !name.is_empty())
        .map(|(name, value)| (decode(name), decode(value)))
        .collect()
}

pub mod merge_sort {
    use std::cmp::Reverse;

    use laravel::http::Request;
    use laravel::prelude::*;
    use laravel::view::View;
    use serde::Serialize;

    use super::raw_query;
    use crate::catalog;

    /// The records `create-test-data` writes, one per line: id, last name, first name, contract
    /// id, comment.
    pub const TEST_FILE_1: &str = "\
1,last-1,first-1,5423,comment-1
5,last-5,first-5,12323,comment-5
10,last-10,first-10,653,comment-10
50,last-50,first-50,5050,comment-50
25,last-25,first-25,7725,comment-25
75,last-75,first-75,1175,comment-75
";

    pub const TEST_FILE_2: &str = "\
999,last-999,first-999,1610,comment-99
3,last-03,first-03,3331,comment-03
30,last-30,first-30,8765,comment-30
85,last-85,first-85,4567,comment-85
24,last-24,first-24,247,comment-24
";

    #[derive(Debug, Clone, PartialEq, Eq)]
    pub struct Customer {
        pub id: u32,
        pub last_name: String,
        pub first_name: String,
        pub contract_id: u32,
        pub comment: String,
    }

    #[derive(Debug, Serialize)]
    pub struct Run {
        pub display: Vec<String>,
        pub test_file_1: Vec<String>,
        pub test_file_2: Vec<String>,
        pub merge_output: Vec<String>,
        pub sorted_contract_id: Vec<String>,
    }

    pub async fn show(request: Request) -> View {
        let mut query = raw_query(&request);
        let (file_1, file_2) = if query.contains_key("submitted") {
            (
                query.remove("file_1").unwrap_or_default(),
                query.remove("file_2").unwrap_or_default(),
            )
        } else {
            (TEST_FILE_1.to_owned(), TEST_FILE_2.to_owned())
        };

        let mut errors = Vec::new();
        let east = parse(&file_1, "test-file-1.txt", &mut errors);
        let west = parse(&file_2, "test-file-2.txt", &mut errors);
        let run = errors.is_empty().then(|| run(&east, &west));

        view(
            "examples.files.merge_sort",
            data! { example => catalog::find("merge-sort"), file_1, file_2, errors, run },
        )
    }

    /// Runs the program with these records written to test-file-1.txt and test-file-2.txt.
    pub fn run(east: &[Customer], west: &[Customer]) -> Run {
        let merged = merge_by_id(east, west);
        let sorted = sort_by_contract_id_descending(&merged);

        let mut display = vec![
            "Creating test data files...".to_owned(),
            "Merging and sorting files...".to_owned(),
        ];
        display.extend(merged.iter().map(record));
        display.push("Sorting merged file on descending contract id....".to_owned());
        display.extend(sorted.iter().map(record));
        display.push("Done.".to_owned());

        Run {
            display,
            test_file_1: line_sequential(east),
            test_file_2: line_sequential(west),
            merge_output: line_sequential(&merged),
            sorted_contract_id: line_sequential(&sorted),
        }
    }

    // GnuCOBOL sorts the MERGE input too, keeping records with equal keys in input order
    // (file 1 before file 2) even when an input file is not in key order...
    fn merge_by_id(east: &[Customer], west: &[Customer]) -> Vec<Customer> {
        let mut merged: Vec<Customer> = east.iter().chain(west).cloned().collect();
        merged.sort_by_key(|customer| customer.id);
        merged
    }

    fn sort_by_contract_id_descending(records: &[Customer]) -> Vec<Customer> {
        let mut sorted = records.to_vec();
        sorted.sort_by_key(|customer| Reverse(customer.contract_id));
        sorted
    }

    /// The 135-character record: 9(5) x(50) x(50) 9(5) x(25).
    pub fn record(customer: &Customer) -> String {
        format!(
            "{:05}{}{}{:05}{}",
            customer.id,
            pic_x(&customer.last_name, 50),
            pic_x(&customer.first_name, 50),
            customer.contract_id,
            pic_x(&customer.comment, 25),
        )
    }

    fn line_sequential(records: &[Customer]) -> Vec<String> {
        records
            .iter()
            .map(|customer| record(customer).trim_end().to_owned())
            .collect()
    }

    fn pic_x(value: &str, width: usize) -> String {
        format!("{:<width$}", value.chars().take(width).collect::<String>())
    }

    /// Reads one customer per non-blank line, collecting a message for each line it can't read.
    pub fn parse(text: &str, file: &str, errors: &mut Vec<String>) -> Vec<Customer> {
        text.lines()
            .enumerate()
            .filter(|(_, line)| !line.trim().is_empty())
            .filter_map(|(index, line)| {
                customer(line)
                    .map_err(|error| errors.push(format!("{file} line {}: {error}", index + 1)))
                    .ok()
            })
            .collect()
    }

    fn customer(line: &str) -> Result<Customer, String> {
        let fields: Vec<&str> = line.splitn(5, ',').map(str::trim).collect();
        let [id, last_name, first_name, contract_id, comment] = fields[..] else {
            return Err("expected 5 comma-separated fields".to_owned());
        };

        Ok(Customer {
            id: pic_9(id, "customer id")?,
            last_name: last_name.to_owned(),
            first_name: first_name.to_owned(),
            contract_id: pic_9(contract_id, "contract id")?,
            comment: comment.to_owned(),
        })
    }

    // MOVE of a larger number to PIC 9(5) keeps its last five digits...
    fn pic_9(value: &str, field: &str) -> Result<u32, String> {
        if value.is_empty() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
            return Err(format!("{field} must be a whole number"));
        }

        let last_five = &value[value.len().saturating_sub(5)..];
        Ok(last_five.parse().expect("five ASCII digits fit in u32"))
    }
}

pub mod report_writer {
    use laravel::http::Request;
    use laravel::prelude::*;
    use laravel::view::View;
    use serde::Serialize;

    use super::raw_query;
    use crate::catalog;

    pub const INPUT_TXT: &str = include_str!("../../../../report_writer/input.txt");

    /// f-test-record: student id 9(6), name x(20), major xxx, number of courses 99.
    const RECORD_LENGTH: usize = 31;
    const FIRST_DETAIL: usize = 6;
    const LAST_DETAIL: usize = 42;
    const DETAILS_PER_PAGE: usize = LAST_DETAIL - FIRST_DETAIL + 1;
    // GnuCOBOL 3.1 starts each following page on the last line (66) of the one before...
    const PAGE_ADVANCE: usize = 65;

    #[derive(Debug, Serialize)]
    pub struct Run {
        pub display: Vec<String>,
        pub report: Vec<String>,
    }

    pub async fn show(request: Request) -> View {
        let mut query = raw_query(&request);
        let input = if query.contains_key("submitted") {
            query.remove("input").unwrap_or_default()
        } else {
            INPUT_TXT.to_owned()
        };
        let run = run(&input);

        view(
            "examples.files.report_writer",
            data! { example => catalog::find("report-writer"), input, run },
        )
    }

    /// Runs the program against these contents of input.txt.
    pub fn run(input: &str) -> Run {
        let records = read_records(input);
        // The loop GENERATEs once more after AT END with the last record still in the record
        // area (spaces for an empty file), so the last line is always printed twice...
        let last = records.last().cloned().unwrap_or_else(|| " ".repeat(RECORD_LENGTH));
        let generated: Vec<String> = records.into_iter().chain([last]).collect();

        let mut display = vec![
            "Starting test report program.".to_owned(),
            "Init test report.".to_owned(),
        ];
        display.extend(generated.iter().map(|_| "Generate report line.".to_owned()));
        display.extend(["Terminate report.".to_owned(), "Done.".to_owned()]);

        Run {
            display,
            report: report(&generated),
        }
    }

    /// Reads a LINE SEQUENTIAL file: short lines are padded with spaces and long lines cut.
    pub fn read_records(text: &str) -> Vec<String> {
        text.lines()
            .map(|line| {
                format!(
                    "{:<RECORD_LENGTH$}",
                    line.chars().take(RECORD_LENGTH).collect::<String>()
                )
            })
            .collect()
    }

    /// report.txt as INITIATE, one GENERATE per record and TERMINATE write it.
    fn report(generated: &[String]) -> Vec<String> {
        let pages = generated.len().div_ceil(DETAILS_PER_PAGE).max(1);
        let mut lines = vec![String::new(); pages * PAGE_ADVANCE + 1];

        lines[0] = place_at(String::new(), 44, "Customer Order Report");
        lines[1] = place_at(place_at(String::new(), 100, "PAGE"), 105, "  1");

        for (index, record) in generated.iter().enumerate() {
            let page = index / DETAILS_PER_PAGE;
            let line = FIRST_DETAIL + index % DETAILS_PER_PAGE;
            lines[page * PAGE_ADVANCE + line - 1] = detail_line(record);
        }

        lines
    }

    /// The `report-line` detail group for one record.
    fn detail_line(record: &str) -> String {
        let field = |start: usize, end: usize| record.chars().skip(start).take(end - start).collect::<String>();

        let line = place_at(String::new(), 4, &numeric(&field(0, 6)));
        let line = place_at(line, 15, &field(6, 26));
        let line = place_at(line, 40, &field(26, 29));
        let line = place_at(line, 46, &numeric(&field(29, 31)));

        line.trim_end().to_owned()
    }

    // MOVE from an unsigned PIC 9 field to PIC 9 turns spaces into zeros and copies the rest...
    fn numeric(field: &str) -> String {
        field.replace(' ', "0")
    }

    fn place_at(line: String, column: usize, text: &str) -> String {
        format!("{line:<width$}{text}", width = column - 1)
    }
}
