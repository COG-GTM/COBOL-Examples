use laravel::prelude::*;
use laravel::view::View;
use serde::Serialize;

use crate::catalog::{self, Example};

#[derive(Serialize)]
struct Field {
    name: &'static str,
    label: &'static str,
    value: String,
}

fn example(slug: &str) -> &'static Example {
    catalog::find(slug).expect("strings examples are in the catalog")
}

fn program(slug: &str, inputs: Vec<Field>, output: String) -> View {
    view(
        "examples.strings.program",
        data! { example => example(slug), inputs, output },
    )
}

/// Reads a query value exactly as typed: the global `TrimStrings` middleware would strip the
/// leading and trailing spaces that COBOL's fixed-width fields treat as data.
fn typed_input(request: &Request, name: &str, default: &str) -> String {
    let url = request.full_url();
    let query = url.split_once('?').map_or("", |(_, query)| query);

    query
        .split('&')
        .map(|pair| pair.split_once('=').unwrap_or((pair, "")))
        .find(|(key, _)| percent_decode(key) == name)
        .map_or_else(|| default.to_string(), |(_, value)| percent_decode(value))
}

fn percent_decode(component: &str) -> String {
    let bytes = component.as_bytes();
    let mut decoded = Vec::with_capacity(bytes.len());
    let mut i = 0;

    while i < bytes.len() {
        let hex = |at: usize| bytes.get(at).and_then(|&b| (b as char).to_digit(16));
        match (bytes[i], hex(i + 1), hex(i + 2)) {
            (b'+', _, _) => decoded.push(b' '),
            (b'%', Some(high), Some(low)) => {
                decoded.push((high * 16 + low) as u8);
                i += 2;
            }
            (byte, _, _) => decoded.push(byte),
        }
        i += 1;
    }

    String::from_utf8_lossy(&decoded).into_owned()
}

/// A `PIC X(width)` field: truncated on the right and padded with spaces.
fn pic_x(value: &str, width: usize) -> String {
    format!("{:<width$}", value.chars().take(width).collect::<String>())
}

/// A `PIC X(width) JUSTIFIED RIGHT` field: truncated on the left and padded with spaces.
fn pic_x_justified(value: &str, width: usize) -> String {
    let chars: Vec<char> = value.chars().collect();
    let kept: String = chars[chars.len().saturating_sub(width)..].iter().collect();
    format!("{kept:>width$}")
}

/// ACCEPT reads one line; GnuCOBOL keeps only the first `digits` characters for a `PIC 9(n)`.
fn accept_unsigned(line: &str, digits: usize) -> String {
    let kept: String = line.chars().take(digits).collect();
    move_to_unsigned(&kept, digits)
}

/// An alphanumeric MOVE into an unsigned `PIC 9(digits)`, following libcob's
/// `cob_move_alphanum_to_display`: the sign and fraction are dropped, and junk met before the
/// field is full zeroes it.
fn move_to_unsigned(value: &str, digits: usize) -> String {
    let source: Vec<char> = if value.is_empty() {
        vec![' ']
    } else {
        value.chars().collect()
    };
    let is_space = |c: char| c.is_ascii_whitespace() || c == '\u{b}';
    let zeroes = "0".repeat(digits);
    let mut target = vec!['0'; digits];

    let mut s = source.iter().position(|&c| !is_space(c)).unwrap_or(source.len());
    if matches!(source.get(s), Some('+' | '-')) {
        s += 1;
    }

    let integer_digits = source[s..]
        .iter()
        .take_while(|&&c| c != '.')
        .filter(|c| c.is_ascii_digit())
        .count();
    let mut t = digits.saturating_sub(integer_digits);
    for _ in digits..integer_digits {
        while !source[s].is_ascii_digit() {
            s += 1;
        }
        s += 1;
    }

    let mut points = 0;
    while s < source.len() && t < digits {
        match source[s] {
            c if c.is_ascii_digit() => {
                target[t] = c;
                t += 1;
            }
            '.' => {
                points += 1;
                if points > 1 {
                    return zeroes;
                }
            }
            c if is_space(c) || c == ',' => {}
            _ => return zeroes,
        }
        s += 1;
    }

    target.into_iter().collect()
}

fn read_line(input: &str) -> &str {
    input.split('\n').next().unwrap_or_default()
}

pub mod trim {
    use super::*;

    pub async fn show() -> View {
        program("trim", Vec::new(), run())
    }

    pub fn run() -> String {
        let string_1 = pic_x("    hello world       ", 30);
        let stars = "*".repeat(30);

        [
            format!("--{string_1}--"),
            format!("--{}--", string_1.trim_matches(' ')),
            format!("--{}--", string_1.trim_start_matches(' ')),
            format!("--{}--", string_1.trim_end_matches(' ')),
            stars.clone(),
            pic_x(&string_1, 30),
            stars.clone(),
            pic_x(string_1.trim_matches(' '), 30),
            stars.clone(),
            pic_x(string_1.trim_start_matches(' '), 30),
            stars,
            pic_x(string_1.trim_end_matches(' '), 30),
            "--    String literal    --".to_string(),
            format!("--{}--", "   String literal    ".trim_matches(' ')),
            format!("--{}--", "     String literal   ".trim_start_matches(' ')),
            format!("--{}--", "   String literal    ".trim_end_matches(' ')),
        ]
        .map(|line| line + "\n")
        .concat()
    }
}

pub mod unstring {
    use super::*;

    pub struct Delimiter {
        pub text: &'static str,
        pub all: bool,
    }

    pub struct Received {
        pub value: String,
        pub delimiter: &'static str,
        pub count: usize,
    }

    pub struct Unstrung {
        pub fields: Vec<Received>,
        pub overflow: bool,
    }

    /// UNSTRING `source` into at most `fields` receiving fields, starting at the 1-based `pointer`.
    pub fn unstring(source: &str, delimiters: &[Delimiter], fields: usize, pointer: &mut usize) -> Unstrung {
        let chars: Vec<char> = source.chars().collect();
        if *pointer < 1 || *pointer > chars.len() {
            return Unstrung {
                fields: Vec::new(),
                overflow: true,
            };
        }

        let matches = |at: usize, text: &str| {
            let text: Vec<char> = text.chars().collect();
            chars.get(at..at + text.len()) == Some(&text[..])
        };

        let mut position = *pointer - 1;
        let mut received = Vec::new();
        while received.len() < fields && position < chars.len() {
            let start = position;
            let delimiter = loop {
                if position >= chars.len() {
                    break None;
                }
                if let Some(found) = delimiters.iter().find(|d| matches(position, d.text)) {
                    break Some(found);
                }
                position += 1;
            };

            received.push(Received {
                value: chars[start..position].iter().collect(),
                delimiter: delimiter.map_or("", |d| d.text),
                count: position - start,
            });

            if let Some(delimiter) = delimiter {
                let width = delimiter.text.chars().count();
                position += width;
                while delimiter.all && matches(position, delimiter.text) {
                    position += width;
                }
            }
        }

        *pointer = position + 1;
        Unstrung {
            fields: received,
            overflow: position < chars.len(),
        }
    }

    pub async fn show() -> View {
        program("unstring", Vec::new(), run())
    }

    pub fn run() -> String {
        let mut out = Vec::new();
        let section = |out: &mut Vec<String>, title: &str| {
            out.push(" ".into());
            out.push("=".repeat(49));
            out.push(title.into());
            out.push(" ".into());
        };

        let source = pic_x("Hello World", 30);
        let spaces = [Delimiter { text: " ", all: true }];

        section(&mut out, "EX 1 : SIMPLE UNSTRING");
        out.push(format!("SOURCE STRING: {source}"));
        let parts = unstring(&source, &[Delimiter { text: " ", all: false }], 2, &mut 1);
        out.push(format!("PART1: {}", pic_x(&parts.fields[0].value, 15)));
        out.push(format!("PART2: {}", pic_x(&parts.fields[1].value, 15)));

        section(&mut out, "EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.");
        out.push(format!("SOURCE STRING: {source}"));
        let mut pointer = 1;
        let mut part = pic_x("", 15);
        for _ in 0..2 {
            let parts = unstring(&source, &spaces, 1, &mut pointer);
            out.push(overflow_message(parts.overflow));
            if let Some(field) = parts.fields.first() {
                part = pic_x(&field.value, 15);
            }
            out.push(format!("PART VALUE: {part}"));
            out.push(format!("POINTER: {pointer:05}"));
        }

        section(&mut out, "EX 3 : UNSTRING INTO EXPLICIT FIELDS");
        out.push(format!("SOURCE STRING: {source}"));
        let mut pointer = 1;
        let parts = unstring(&source, &spaces, 2, &mut pointer);
        out.push(overflow_message(parts.overflow));
        out.push(format!("PART1: {}", pic_x(&parts.fields[0].value, 15)));
        out.push(format!("PART2: {}", pic_x(&parts.fields[1].value, 15)));
        out.push(format!("POINTER: {pointer:05}"));

        section(&mut out, "EX 4 : UNSTRING WITH MULTIPLE DELIMITERS ");
        let source = pic_x("A<B<CD>E%FG!HIJ|KL!MN>OP#QR!ST", 30);
        out.push(format!("SOURCE STRING: {source}"));
        let delimiters = [
            Delimiter { text: "<", all: true },
            Delimiter { text: ">", all: false },
            Delimiter { text: "!", all: false },
            Delimiter { text: "|", all: false },
        ];
        let mut pointer = 1;
        let mut fields_filled = 0;
        while pointer <= source.chars().count() {
            let parts = unstring(&source, &delimiters, 1, &mut pointer);
            fields_filled += parts.fields.len();
            let field = &parts.fields[0];
            out.push(" ".into());
            out.push(format!("VALUE: {}", pic_x(&field.value, 5)));
            out.push(format!("DELIMITER: {}", pic_x(field.delimiter, 1)));
            out.push(format!("CHAR COUNT:{}", field.count % 10));
            out.push(format!("CURRENT POINTER: {pointer:05}"));
            out.push(format!("TOTAL FIELDS FILLED: {:02}", fields_filled % 100));
            out.push("-".repeat(43));
        }

        section(
            &mut out,
            "EX 5 : UNSTRING WITH MULTIPLE DELIMITERS INTO MULTIPLE DESTINATIONS",
        );
        let source = pic_x("A<B<CD>EFG!HIJ|KLMN>O", 30);
        out.push(format!("SOURCE STRING: {source}"));
        let delimiters = [
            Delimiter { text: "<", all: true },
            Delimiter { text: ">", all: true },
            Delimiter { text: "!", all: false },
            Delimiter { text: "|", all: false },
        ];
        let parts = unstring(&source, &delimiters, 6, &mut 1);
        for (index, field) in parts.fields.iter().enumerate() {
            out.push(" ".into());
            out.push(format!("STRING NUMBER: +{:09}", index + 1));
            out.push(format!("VALUE: {}", pic_x(&field.value, 5)));
            out.push(format!("DELIMITER: {}", pic_x(field.delimiter, 1)));
            out.push(format!("CHAR COUNT:{}", field.count % 10));
            out.push("-".repeat(43));
        }
        out.push("TOTALS: ".into());
        out.push(format!("FIELDS FILLED: {:02}", parts.fields.len()));

        section(&mut out, "EX 6 : UNSTRING FORMATTED NUMBER");
        let (dollars, cents) = (123_456, 12);
        let source = format!("${},{:03}.{cents:02}", dollars / 1000, dollars % 1000);
        out.push(format!("SOURCE VALUE: {source}"));
        let delimiters = [Delimiter { text: ",", all: false }, Delimiter { text: ".", all: false }];
        let parts = unstring(&source[1..], &delimiters, 3, &mut 1);
        for (index, field) in parts.fields.iter().enumerate() {
            out.push(format!("PART {}: {}", index + 1, move_to_unsigned(&field.value, 3)));
        }
        out.push(" ".into());

        out.into_iter().map(|line| line + "\n").collect()
    }

    fn overflow_message(overflow: bool) -> String {
        if overflow {
            "ERROR: OVERFLOW".into()
        } else {
            "Successfully unstrung.".into()
        }
    }
}

pub mod is_numeric {
    use super::*;

    pub async fn show(request: Request) -> View {
        let plain = typed_input(&request, "plain", "123");
        let justified = typed_input(&request, "justified", "123");
        let trimmed = typed_input(&request, "trimmed", "123");
        let output = run(&plain, &justified, &trimmed);

        let inputs = vec![
            Field {
                name: "plain",
                label: "(plain) Enter a value",
                value: plain,
            },
            Field {
                name: "justified",
                label: "(right justify, zero fill) Enter another value",
                value: justified,
            },
            Field {
                name: "trimmed",
                label: "(trim) Enter a third value",
                value: trimmed,
            },
        ];
        program("is-numeric", inputs, output)
    }

    pub fn run(plain: &str, justified: &str, trimmed: &str) -> String {
        let plain = pic_x(read_line(plain), 10);

        let justified = pic_x_justified(read_line(justified), 10);
        let leading = justified.len() - justified.trim_start_matches(' ').len();
        let justified = "0".repeat(leading) + &justified[leading..];

        let field = pic_x(read_line(trimmed), 10);
        let trimmed = field.trim_matches(' ');

        format!(
            "(plain) Enter a value: {plain}{}\n\
             (right justify, zero fill) Enter another value: {justified}{}\n\
             (trim) Enter a third value: {trimmed}{}\n",
            verdict(&plain),
            verdict(&justified),
            verdict(trimmed),
        )
    }

    fn verdict(value: &str) -> &'static str {
        if value.chars().all(|c| c.is_ascii_digit()) {
            " is numeric!"
        } else {
            " is not numeric."
        }
    }
}

pub mod numval {
    use super::*;

    pub async fn show(request: Request) -> View {
        let first = typed_input(&request, "first", "12.5");
        let second = typed_input(&request, "second", "7");
        let output = run(&first, &second);

        let inputs = vec![
            Field {
                name: "first",
                label: "Enter first number",
                value: first,
            },
            Field {
                name: "second",
                label: "Enter second number",
                value: second,
            },
        ];
        program("numval", inputs, output)
    }

    pub fn run(first: &str, second: &str) -> String {
        let x_val = pic_x(read_line(first), 10);
        let nine_val: i128 = accept_unsigned(read_line(second), 10)
            .parse()
            .expect("PIC 9 holds digits");

        let (mantissa, scale) = numval(&x_val).unwrap_or((0, 0));
        let total = mantissa + nine_val * 10_i128.pow(scale);

        format!(
            "Enter first number: Enter second number: Total: {}\n",
            display_comp_2(to_comp_2(total, scale))
        )
    }

    /// FUNCTION NUMVAL as libcob's `cob_check_numval` and `numval` implement it, returning the
    /// value as a mantissa and decimal scale, or `None` when the argument is invalid.
    pub fn numval(field: &str) -> Option<(i128, u32)> {
        if !is_valid(field) {
            return None;
        }

        let bytes = field.as_bytes();
        let mut digits = String::new();
        let mut scale = 0;
        let mut negative = false;
        let mut decimal_seen = false;

        for (i, &byte) in bytes.iter().enumerate() {
            let before_last_two = i + 2 < bytes.len();
            if before_last_two && matches!(&bytes[i..i + 2], b"CR" | b"DB") {
                negative = true;
                break;
            }
            match byte {
                b'-' => negative = true,
                b'.' => decimal_seen = true,
                b'0'..=b'9' => {
                    digits.push(byte as char);
                    if decimal_seen {
                        scale += 1;
                    }
                }
                _ => {}
            }
        }

        let magnitude: i128 = digits.parse().unwrap_or(0);
        Some((if negative { -magnitude } else { magnitude }, scale))
    }

    fn is_valid(field: &str) -> bool {
        let bytes = field.as_bytes();
        let Some(start) = bytes.iter().position(|&b| b != b' ' && b != b'+' && b != b'-') else {
            return false;
        };
        let leading_signs = bytes[..start].iter().filter(|&&b| b != b' ').count();
        if leading_signs > 1 || !matches!(bytes[start], b'0'..=b'9' | b'.') {
            return false;
        }

        let mut sign_seen = leading_signs == 1;
        let (mut digits, mut decimal_seen, mut space_seen) = (0, false, false);
        let mut i = start;
        while i < bytes.len() {
            match bytes[i] {
                b'0'..=b'9' if !space_seen => digits += 1,
                b'.' if !decimal_seen && !space_seen => decimal_seen = true,
                b' ' => space_seen = true,
                b'+' | b'-' if !sign_seen => sign_seen = true,
                b'C' | b'D' if !sign_seen => {
                    let pair = if bytes[i] == b'C' { b'R' } else { b'B' };
                    if bytes.get(i + 1) != Some(&pair) {
                        return false;
                    }
                    sign_seen = true;
                    i += 1;
                }
                _ => return false,
            }
            i += 1;
        }

        digits > 0
    }

    /// libcob stores a decimal into COMP-2 through GMP's `mpf_get_d`, which truncates toward zero
    /// instead of rounding to the nearest double.
    pub fn to_comp_2(mantissa: i128, scale: u32) -> f64 {
        if mantissa == 0 {
            return 0.0;
        }

        let magnitude = mantissa.unsigned_abs();
        let nearest: f64 = format!("{magnitude}e-{scale}").parse().expect("a decimal");
        let truncated = if exceeds(nearest, magnitude, scale) {
            nearest.next_down()
        } else {
            nearest
        };

        if mantissa < 0 { -truncated } else { truncated }
    }

    /// Whether the positive double `value` is larger than `magnitude / 10^scale`.
    fn exceeds(value: f64, magnitude: u128, scale: u32) -> bool {
        let bits = value.to_bits();
        let exponent = ((bits >> 52) & 0x7ff) as i32;
        let fraction = u128::from(bits & ((1 << 52) - 1));
        let (significand, power) = if exponent == 0 {
            (fraction, -1074)
        } else {
            (fraction | (1 << 52), exponent - 1075)
        };

        let decimal = 10_u128.pow(scale);
        if power >= 0 {
            (significand << power) * decimal > magnitude
        } else {
            significand * decimal > magnitude << -power
        }
    }

    /// GnuCOBOL DISPLAYs COMP-2 as C's `%.16G`, dropping one leading zero from the exponent.
    pub fn display_comp_2(value: f64) -> String {
        if value == 0.0 {
            return "0".into();
        }

        let scientific = format!("{value:.15e}");
        let (mantissa, exponent) = scientific.split_once('e').expect("scientific notation");
        let exponent: i32 = exponent.parse().expect("an exponent");

        if !(-4..16).contains(&exponent) {
            let sign = if exponent < 0 { '-' } else { '+' };
            format!("{}E{sign}{}", strip_zeroes(mantissa), exponent.abs())
        } else {
            let decimals = (15 - exponent) as usize;
            strip_zeroes(&format!("{value:.decimals$}")).to_string()
        }
    }

    fn strip_zeroes(number: &str) -> &str {
        if number.contains('.') {
            number.trim_end_matches('0').trim_end_matches('.')
        } else {
            number
        }
    }
}

pub mod comp {
    use super::*;

    pub async fn show(request: Request) -> View {
        let input = typed_input(&request, "input", "5");
        let output = run(&input);

        let inputs = vec![Field {
            name: "input",
            label: "INPUT",
            value: input,
        }];
        program("comp-test", inputs, output)
    }

    pub fn run(input: &str) -> String {
        let comp_val = 12 * 2;
        let input = accept_unsigned(read_line(input), 3);

        format!(
            "COMP: {comp_val:03}\nDISP:{comp_val:03}\nDYNA:{comp_val:>3}\n\
             INPUT: INPUT: {input}\nCOMP: {input}\n"
        )
    }
}

pub mod display {
    use super::*;

    const LINES: usize = 24;
    const COLUMNS: usize = 80;

    /// GnuCOBOL's screen colors 0-7.
    const COLORS: [&str; 8] = [
        "#000000", "#0037da", "#13a10e", "#3a96dd", "#c50f1f", "#881798", "#c19c00", "#cccccc",
    ];

    struct Statement {
        text: &'static str,
        line: usize,
        column: usize,
        blank_line: bool,
        erase_eol: bool,
        bell: bool,
        colors: Option<(usize, usize)>,
    }

    const fn at(text: &'static str, line: usize, column: usize) -> Statement {
        Statement {
            text,
            line,
            column,
            blank_line: false,
            erase_eol: false,
            bell: false,
            colors: None,
        }
    }

    #[derive(Clone, Copy, PartialEq)]
    struct Cell {
        character: char,
        colors: Option<(usize, usize)>,
    }

    const BLANK: Cell = Cell {
        character: ' ',
        colors: None,
    };

    #[derive(Serialize)]
    pub struct Span {
        text: String,
        color: Option<&'static str>,
        background: Option<&'static str>,
    }

    pub async fn show() -> View {
        let (rows, bells) = run();
        view(
            "examples.strings.display",
            data! { example => example("display-test"), rows, bells },
        )
    }

    pub fn run() -> (Vec<Vec<Span>>, usize) {
        let program = [
            at("hello world", 5, 5),
            at("hello world", 6, 5),
            Statement {
                blank_line: true,
                ..at("hello world", 7, 5)
            },
            Statement {
                erase_eol: true,
                ..at("hello world", 8, 5)
            },
            Statement {
                bell: true,
                ..at("hello world", 9, 5)
            },
            Statement {
                colors: Some((6, 3)),
                ..at("hello world", 10, 5)
            },
        ];

        let mut screen = [[BLANK; COLUMNS]; LINES];
        let mut bells = 0;
        for statement in &program {
            let row = &mut screen[statement.line - 1];
            if statement.blank_line {
                *row = [BLANK; COLUMNS];
            }
            let start = statement.column - 1;
            let end = (start + statement.text.chars().count()).min(COLUMNS);
            for (cell, character) in row[start..end].iter_mut().zip(statement.text.chars()) {
                *cell = Cell {
                    character,
                    colors: statement.colors,
                };
            }
            if statement.erase_eol {
                row[end..].fill(BLANK);
            }
            bells += usize::from(statement.bell);
        }

        let rows = screen.iter().map(|row| spans(row)).collect();
        (rows, bells)
    }

    fn spans(row: &[Cell]) -> Vec<Span> {
        row.chunk_by(|a, b| a.colors == b.colors)
            .map(|cells| Span {
                text: cells.iter().map(|cell| cell.character).collect(),
                color: cells[0].colors.map(|(foreground, _)| COLORS[foreground]),
                background: cells[0].colors.map(|(_, background)| COLORS[background]),
            })
            .collect()
    }
}
