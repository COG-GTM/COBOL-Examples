use std::fmt::Write;

use laravel::prelude::*;
use laravel::view::View;
use serde::{Deserialize, Serialize};

use crate::catalog;

fn page(template: &str, slug: &str, output: &[u8], form: impl Serialize) -> laravel::Result<View> {
    let Some(example) = catalog::find(slug) else {
        laravel::abort!(404);
    };
    let output = String::from_utf8_lossy(output);

    Ok(view(template, data! { example, output, form }))
}

/// Left-justifies `text` into a `PIC X(width)` field of bytes, truncating at a character
/// boundary or padding with spaces.
fn pic_x(text: &str, width: usize) -> String {
    let mut end = text.len().min(width);
    while !text.is_char_boundary(end) {
        end -= 1;
    }
    format!(
        "{:<width$}",
        &text[..end],
        width = width - (end - text[..end].chars().count())
    )
}

fn trim_spaces(field: &str) -> &str {
    field.trim_end_matches(' ')
}

pub mod redefines {
    use super::*;

    enum CustomerType {
        Person,
        Corp,
    }

    struct Customer {
        kind: CustomerType,
        /// `ws-customer-name`, also viewed as `ws-corp-name` through REDEFINES.
        name: String,
        street: &'static str,
        state: &'static str,
        zip: u32,
    }

    impl Customer {
        fn person(first: &str, last: &str, street: &'static str, state: &'static str, zip: u32) -> Self {
            Self::new(
                CustomerType::Person,
                pic_x(first, 10) + &pic_x(last, 20),
                street,
                state,
                zip,
            )
        }

        fn new(kind: CustomerType, name: String, street: &'static str, state: &'static str, zip: u32) -> Self {
            Self {
                kind,
                name: pic_x(&name, 30),
                street,
                state,
                zip,
            }
        }
    }

    pub async fn show() -> laravel::Result<View> {
        page("examples.records.redefines", "redefines", &output(), ())
    }

    pub fn output() -> Vec<u8> {
        let customers = [
            Customer::person("test-first", "test-last", "123 fake st", "NV", 12345),
            Customer::new(CustomerType::Corp, "no-name corp".into(), "567 real st", "NY", 11795),
            Customer::new(CustomerType::Person, "SET CORP VALUE".into(), "890 what st", "MA", 9345),
        ];

        let mut out = String::from(" \n");
        out += "1. Person record with first/last name entered.\n";
        out += "2. Corp record with corp name entered.\n";
        out += "3. Person record with corp name entered.\n";
        out += " \nDisplaying fake customer data:\n------------------------------\n \n";

        for customer in &customers {
            match customer.kind {
                CustomerType::Person => {
                    out += "Customer Type: PERSON\n";
                    let _ = writeln!(out, "First Name: {}", &customer.name[..10]);
                    let _ = writeln!(out, "Last Name: {}", &customer.name[10..]);
                }
                CustomerType::Corp => {
                    out += "Customer Type: CORP\n";
                    let _ = writeln!(out, "Company name: {}", customer.name);
                }
            }
            let _ = writeln!(out, "Address: \n{}", pic_x(customer.street, 20));
            let _ = writeln!(out, "{}, {:05}", customer.state, customer.zip);
            out += "------------------------------\n \n";
        }

        let display = pic_x("ABC123", 10).into_bytes();
        let comp = 12345.63_f64.to_ne_bytes();

        let mut bytes = out.into_bytes();
        bytes.extend_from_slice(b" \nRedefines with different variable types:\n");
        bytes.extend_from_slice(b"----------------------------------------\n");
        overlay(&mut bytes, "ws-data-disp-value", "ABC123", &display);
        bytes.extend_from_slice(b" \n----------------------------------------\n");
        overlay(&mut bytes, "ws-data-comp-value", "12345.63", &comp);
        bytes.extend_from_slice(b" \n");
        bytes
    }

    /// Shows a 10-byte `PIC X` field and the `COMP-2` that REDEFINES its first 8 bytes.
    fn overlay(out: &mut Vec<u8>, field: &str, entered: &str, stored: &[u8]) {
        let mut storage = [b' '; 10];
        storage[..stored.len()].copy_from_slice(stored);
        let comp = f64::from_ne_bytes(storage[..8].try_into().expect("8 bytes"));

        out.extend_from_slice(format!("Value entered in {field}: {entered}\n").as_bytes());
        out.extend_from_slice(b"ws-data-disp-value x(10): ");
        out.extend_from_slice(&storage);
        out.extend_from_slice(format!("\nws-data-comp-value comp-2: {}\n", display_comp2(comp)).as_bytes());
    }

    /// Formats a `COMP-2` the way GnuCOBOL's DISPLAY does: up to 16 significant digits.
    pub fn display_comp2(value: f64) -> String {
        let scientific = format!("{value:.15e}");
        let (mantissa, exponent) = scientific.split_once('e').expect("exponent");
        let exponent: i32 = exponent.parse().expect("numeric exponent");

        if (-4..16).contains(&exponent) {
            let decimals = (15 - exponent) as usize;
            trim_fraction(&format!("{value:.decimals$}"))
        } else {
            let sign = if exponent < 0 { '-' } else { '+' };
            format!("{}E{sign}{}", trim_fraction(mantissa), exponent.abs())
        }
    }

    fn trim_fraction(number: &str) -> String {
        if number.contains('.') {
            number.trim_end_matches('0').trim_end_matches('.').to_string()
        } else {
            number.to_string()
        }
    }
}

pub mod search {
    use super::*;

    struct Item {
        id_1: u32,
        id_2: u32,
        id_3: u32,
        name: &'static str,
        date: &'static str,
    }

    /// Sorted ascending on id-1 and id-2, descending on id-3, as `SEARCH ALL` requires.
    const ITEMS: [Item; 3] = [
        Item {
            id_1: 1,
            id_2: 101,
            id_3: 500,
            name: "test item 1",
            date: "2021/01/01",
        },
        Item {
            id_1: 2,
            id_2: 102,
            id_3: 499,
            name: "test item 2",
            date: "2021/02/02",
        },
        Item {
            id_1: 3,
            id_2: 103,
            id_3: 498,
            name: "test item 3",
            date: "2021/03/03",
        },
    ];

    const UNKEYED: [(u32, &str); 3] = [(2, "Value of id 2."), (3, "Value of id 3."), (1, "Value of id 1.")];

    const RULE: &str = "==================================================\n";

    #[laravel::query]
    pub struct Lookup {
        id_1: Option<String>,
        id_2: Option<String>,
        id_3: Option<String>,
        id: Option<String>,
        unkeyed_id: Option<String>,
    }

    /// The five lines typed at the program's ACCEPT prompts, in order.
    #[derive(Serialize)]
    pub struct Input<'a> {
        pub id: &'a str,
        pub id_1: &'a str,
        pub id_2: &'a str,
        pub id_3: &'a str,
        pub unkeyed_id: &'a str,
    }

    impl Input<'static> {
        pub const SAMPLE: Self = Self {
            id: "3",
            id_1: "2",
            id_2: "102",
            id_3: "499",
            unkeyed_id: "1",
        };
    }

    pub async fn show(Query(lookup): Query<Lookup>) -> laravel::Result<View> {
        let fields = [&lookup.id, &lookup.id_1, &lookup.id_2, &lookup.id_3, &lookup.unkeyed_id];
        let input = if fields.iter().all(|field| field.is_none()) {
            Input::SAMPLE
        } else {
            Input {
                id: lookup.id.as_deref().unwrap_or(""),
                id_1: lookup.id_1.as_deref().unwrap_or(""),
                id_2: lookup.id_2.as_deref().unwrap_or(""),
                id_3: lookup.id_3.as_deref().unwrap_or(""),
                unkeyed_id: lookup.unkeyed_id.as_deref().unwrap_or(""),
            }
        };
        let output = output(&input);

        page("examples.records.search", "search", output.as_bytes(), &input)
    }

    pub fn output(input: &Input) -> String {
        let mut out = format!(" \n{RULE}Searching keyed table using binary search.\nEnter id-1 to search for: ");
        let id = accept_numeric(input.id, 4);
        found_item(&mut out, ITEMS.binary_search_by(|item| item.id_1.cmp(&id)).ok());

        out += &format!(" \n{RULE}Searching again with all required ids matching.\n");
        out += "Enter id-1 to search for: Enter id-2 to search for: Enter id-3 to search for: ";
        let key = (
            accept_numeric(input.id_1, 4),
            accept_numeric(input.id_2, 4),
            accept_numeric(input.id_3, 4),
        );
        let position = ITEMS.binary_search_by(|item| {
            item.id_1
                .cmp(&key.0)
                .then(item.id_2.cmp(&key.1))
                .then(key.2.cmp(&item.id_3))
        });
        found_item(&mut out, position.ok());

        out += &format!(" \n{RULE}Searching not keyed table using sequential search.\nEnter id: ");
        let id = accept_numeric(input.unkeyed_id, 4);
        match UNKEYED.iter().find(|(key, _)| *key == id) {
            Some((key, value)) => {
                out += " Record found:\n---------------\n";
                let _ = writeln!(out, "   ws-no-key-id: {key:04}");
                let _ = writeln!(out, "ws-no-key-value: {}\n ", pic_x(value, 25));
            }
            None => out += "Item not found.\n",
        }
        out += " \n";
        out
    }

    fn found_item(out: &mut String, position: Option<usize>) {
        let Some(item) = position.map(|index| &ITEMS[index]) else {
            *out += "Item not found.\n";
            return;
        };
        *out += " Record found:\n----------------\n";
        let _ = writeln!(out, "Item id-1: {:04}", item.id_1);
        let _ = writeln!(out, "Item id-2: {:04}", item.id_2);
        let _ = writeln!(out, "Item id-3: {:04}", item.id_3);
        let _ = writeln!(out, "Item Name: {}", pic_x(item.name, 16));
        let _ = writeln!(out, "Item Date: {}\n ", item.date);
    }

    /// GnuCOBOL 3.1.2's ACCEPT into `PIC 9(digits)`: reads the first `digits` characters,
    /// skips one sign plus spaces, tabs and commas, stops at `.`, and yields 0 when junk
    /// precedes a digit.
    pub fn accept_numeric(typed: &str, digits: usize) -> u32 {
        let mut value = 0;
        let mut signed = false;
        let mut digit_seen = false;
        let mut junk = false;

        for byte in typed.bytes().take(digits) {
            match byte {
                b'0'..=b'9' if junk => return 0,
                b'0'..=b'9' => {
                    value = value * 10 + u32::from(byte - b'0');
                    digit_seen = true;
                }
                b'+' | b'-' if !signed && !digit_seen => signed = true,
                b' ' | b'\t' | b',' => {}
                b'.' => break,
                _ => junk = true,
            }
        }
        value
    }
}

/// The `ws-record` group shared by the JSON GENERATE and XML GENERATE programs.
pub struct Record {
    name: String,
    value: String,
    blank: String,
    flag: String,
}

#[derive(Serialize, Deserialize, Enum, Clone, Copy, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Flag {
    True,
    False,
}

/// A record typed into the form; without `flag` the page shows the program's own record.
#[laravel::query]
pub struct RecordForm {
    #[default]
    name: String,
    #[default]
    value: String,
    #[default]
    blank: String,
    flag: Option<Flag>,
}

impl Record {
    pub fn new(name: &str, value: &str, blank: &str, enabled: bool) -> Self {
        Self {
            name: pic_x(name, 10),
            value: pic_x(value, 10),
            blank: pic_x(blank, 10),
            flag: pic_x(if enabled { "true" } else { "false" }, 5),
        }
    }

    pub fn sample() -> Self {
        Self::new("Test Name", "Test Value", "", true)
    }

    fn from_form(form: &RecordForm) -> Self {
        match form.flag {
            Some(flag) => Self::new(&form.name, &form.value, &form.blank, flag == Flag::True),
            None => Self::sample(),
        }
    }

    fn display(&self) -> String {
        format!("{}{}{}{}", self.name, self.value, self.blank, self.flag)
    }

    fn form(&self) -> RecordFields<'_> {
        RecordFields {
            name: trim_spaces(&self.name),
            value: trim_spaces(&self.value),
            blank: trim_spaces(&self.blank),
            enabled: trim_spaces(&self.flag) == "true",
        }
    }
}

#[derive(Serialize)]
struct RecordFields<'a> {
    name: &'a str,
    value: &'a str,
    blank: &'a str,
    enabled: bool,
}

/// Mimics the program's trailing-space trimming, which keeps one space for an all-space field.
fn trim_field(field: &str) -> &str {
    match trim_spaces(field) {
        "" => &field[..field.len().min(1)],
        trimmed => trimmed,
    }
}

fn generated(label: &str, shown_as: &str, record: &Record, document: &str) -> String {
    let count = document.len();
    format!(
        "{label} document successfully generated.\nGenerated {shown_as} for record: {}\n\
         ----------------------------\n{document}\n----------------------------\n\
         {label} output character count: {count:04}\nDone.\n",
        record.display()
    )
}

pub mod json_generate {
    use super::*;

    pub async fn show(Query(form): Query<RecordForm>) -> laravel::Result<View> {
        let record = Record::from_form(&form);
        page(
            "examples.records.generate",
            "json-generate",
            output(&record).as_bytes(),
            record.form(),
        )
    }

    pub fn output(record: &Record) -> String {
        generated("JSON", "JSON", record, &document(record))
    }

    pub fn document(record: &Record) -> String {
        format!(
            r#"{{"ws-record":{{"name":"{}","value":"{}","ws-record-blank":"{}","enabled":"{}"}}}}"#,
            escape(trim_field(&record.name)),
            escape(trim_field(&record.value)),
            escape(trim_field(&record.blank)),
            escape(trim_field(&record.flag)),
        )
    }

    /// json-c's string escaping, which also escapes `/`.
    fn escape(text: &str) -> String {
        let mut escaped = String::new();
        for c in text.chars() {
            match c {
                '"' => escaped += "\\\"",
                '\\' => escaped += "\\\\",
                '/' => escaped += "\\/",
                '\u{8}' => escaped += "\\b",
                '\u{c}' => escaped += "\\f",
                '\n' => escaped += "\\n",
                '\r' => escaped += "\\r",
                '\t' => escaped += "\\t",
                c if c < ' ' => {
                    let _ = write!(escaped, "\\u{:04x}", c as u32);
                }
                c => escaped.push(c),
            }
        }
        escaped
    }
}

pub mod xml_generate {
    use super::*;

    pub async fn show(Query(form): Query<RecordForm>) -> laravel::Result<View> {
        let record = Record::from_form(&form);
        page(
            "examples.records.generate",
            "xml-generate",
            output(&record).as_bytes(),
            record.form(),
        )
    }

    pub fn output(record: &Record) -> String {
        let document = document(record);
        // The program generates into a PIC X(256) buffer; libxml2 reports 400 when it overflows.
        if document.len() > 256 {
            return "Error generating xml error +000000400\n".into();
        }
        generated("XML", "xml", record, &document)
    }

    pub fn document(record: &Record) -> String {
        let mut elements = String::new();
        for (element, field) in [
            ("name", &record.name),
            ("value", &record.value),
            ("ws-record-blank", &record.blank),
        ] {
            // libxml2 can't write these characters, so GnuCOBOL hex-encodes the whole field.
            if field.bytes().any(|b| b < 0x20 && !matches!(b, b'\t' | b'\n' | b'\r')) {
                let hex: String = field.bytes().map(|b| format!("{b:02x}")).collect();
                let _ = write!(elements, "<hex.{element}>{hex}</hex.{element}>");
            } else if !trim_spaces(field).is_empty() {
                let _ = write!(elements, "<{element}>{}</{element}>", escape(trim_field(field)));
            }
        }
        let root = format!(
            "<?xml version=\"1.0\"?>\n<ws-record enabled=\"{}\"",
            trim_field(&record.flag)
        );
        // libxml2 self-closes the root when every element was suppressed.
        if elements.is_empty() {
            root + "/>"
        } else {
            format!("{root}>{elements}</ws-record>")
        }
    }

    fn escape(text: &str) -> String {
        text.replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('>', "&gt;")
            .replace('"', "&quot;")
            .replace('\r', "&#13;")
    }
}
