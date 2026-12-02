use laravel::prelude::*;
use laravel::view::View;

use crate::catalog;

pub mod command_args {
    use super::*;

    #[laravel::query]
    pub struct CommandLine {
        #[default]
        args: String,
    }

    pub async fn show(Query(input): Query<CommandLine>) -> laravel::Result<View> {
        let args = split(&input.args);

        Ok(view(
            "examples.runtime.command_args",
            data! {
                example => super::example("read-command-args")?,
                command_line => input.args,
                full => full(&args),
                each => each(&args),
            },
        ))
    }

    /// The output of `read_cmd_line_args.cbl`.
    pub fn full(args: &[String]) -> String {
        let command_line = pic_x(&args.join(" "), 256);
        let mut out = String::from(" \nPass arg '--test' for special message\n");
        out += &format!("Full command line args: {command_line}\n");

        if command_line.to_lowercase().contains("--test") {
            out += "You entered the '--test' cmd arg!\n";
        }

        out + " \n"
    }

    /// The output of `read_specific_cmd_line_args.cbl`.
    pub fn each(args: &[String]) -> String {
        args.iter().map(|arg| pic_x(arg, 99) + "\n").collect()
    }
}

pub mod accept_from {
    use super::*;
    use laravel::time::ZonedDateTime;

    #[laravel::query]
    pub struct Runtime {
        #[default]
        args: String,
        #[default]
        console: String,
        user: Option<String>,
        #[default = 24]
        #[validate(min_value(1), max_value(255))]
        lines: u32,
        #[default = 80]
        #[validate(min_value(1), max_value(255))]
        columns: u32,
    }

    pub struct Terminal<'a> {
        pub args: &'a [String],
        pub console: &'a str,
        pub user: &'a str,
        pub lines: u32,
        pub columns: u32,
    }

    pub async fn show(Query(input): Query<Runtime>) -> laravel::Result<View> {
        let args = split(&input.args);
        let user = input
            .user
            .filter(|user| !user.is_empty())
            .unwrap_or_else(|| "cobol".into());
        let terminal = Terminal {
            args: &args,
            console: &input.console,
            user: &user,
            lines: input.lines,
            columns: input.columns,
        };

        Ok(view(
            "examples.runtime.accept_from",
            data! {
                example => super::example("accept-from")?,
                output => output(&terminal, &laravel::now()),
                screen => screen(&terminal),
                command_line => input.args,
                console => input.console,
                user,
                lines => input.lines,
                columns => input.columns,
            },
        ))
    }

    /// The line-mode output of `accept_from.cbl`, up to the switch into screen mode.
    pub fn output(terminal: &Terminal, now: &ZonedDateTime) -> String {
        let accepted = |label: &str, value: &str| format!("accept from {label}: {}\n", pic_x(value, 50));
        let mut out = String::from(" \nACCEPT... FROM... Example Program\n");
        out += "---------------------------------\n";
        out += "Pass command line parameters to demo that feature\n \n";

        out += &accepted("command-line", &terminal.args.join(" "));
        out += &accepted("argument-number", &format!("{:09}", terminal.args.len()));
        for arg in terminal.args {
            out += &accepted("argument-value", arg);
        }

        out += "Before environment setting set:\n";
        out += &accepted("environment", "");
        // The lookup of the unset variable raises EC-IMP-ACCEPT (0x0601)...
        out += &accepted("exception status", "000001537");
        out += "After environment setting set:\n";
        out += &accepted("environment", "NOW SET!");

        out += &accepted("date", &now.format("%y%m%d"));
        out += &accepted("date yyyymmdd", &now.format("%Y%m%d"));
        out += &accepted("day", &now.format("%y%j"));
        out += &accepted("day yyyyddd", &now.format("%Y%j"));
        let hundredths = now.subsec_nanosecond() / 10_000_000;
        out += &accepted("time", &format!("{}{hundredths:02}", now.format("%H%M%S")));
        out += &accepted("day-of-week", &now.format("%u"));
        out += &accepted("user name", terminal.user);

        out += &format!("Enter value: {}\n", terminal.console);
        out += &accepted("console", terminal.console);
        out + "Press enter to enter screen mode.\n"
    }

    /// The first six rows of the screen-mode part, which positions each value with `AT`.
    pub fn screen(terminal: &Terminal) -> String {
        let rows = [
            String::new(),
            format!("accept from lines: {}", pic_x(&format!("{:09}", terminal.lines), 50)),
            format!(
                "accept from columns: {}",
                pic_x(&format!("{:09}", terminal.columns), 50)
            ),
            "Using CBL_GET_SCR_SIZE instead: ".into(),
            format!("Num lines:   {:03}", terminal.lines),
            format!("Num cols:    {:03}", terminal.columns),
        ];

        rows.iter()
            .take(terminal.lines as usize)
            .map(|row| pic_x(row, terminal.columns as usize) + "\n")
            .collect()
    }
}

pub mod sub_program {
    use super::*;

    #[laravel::query]
    pub struct Values {
        #[default]
        first: String,
        #[default]
        second: String,
    }

    pub async fn show(Query(input): Query<Values>) -> laravel::Result<View> {
        Ok(view(
            "examples.runtime.sub_program",
            data! {
                example => super::example("sub-program")?,
                output => run(&input.first, &input.second),
                first => input.first,
                second => input.second,
            },
        ))
    }

    /// `sub-app`, whose WORKING-STORAGE lives until it is cancelled.
    #[derive(Default)]
    struct SubApp {
        working_storage: [String; 2],
    }

    impl SubApp {
        fn new() -> Self {
            Self {
                working_storage: [pic_x("", 10), pic_x("", 10)],
            }
        }

        fn call(&mut self, linkage: &mut [String; 2], out: &mut String) {
            let local_storage = [pic_x("", 10), pic_x("", 10)];
            *out += &format!("In sub program: {} {}\n \n", linkage[0], linkage[1]);
            *out += &storage("working-storage", "start", "ws", &self.working_storage);
            *out += &storage("local-storage", "start", "ls", &local_storage);
            *out += "Moving linkage section values to ws and ls vars..\n";

            self.working_storage = linkage.clone();
            let local_storage = linkage.clone();

            *out += "setting input variables to new value...\n";
            *linkage = [pic_x("replace1", 10), pic_x("replace2", 10)];

            *out += " \n";
            *out += &storage("working-storage", "end", "ws", &self.working_storage);
            *out += &storage("local-storage", "end", "ls", &local_storage);
            *out += &format!("Exit sub program: {} {}\n", linkage[0], linkage[1]);
        }
    }

    /// The output of `main_app.cbl` and `sub.cbl`, with the typed values echoed as on a terminal.
    pub fn run(first: &str, second: &str) -> String {
        let mut items = [pic_x(first, 10), pic_x(second, 10)];
        let mut sub_app = SubApp::new();
        let mut out = format!(" \nEnter value for #1: {first}\nEnter value for #2: {second}\n");
        message(&items, &mut out);

        out += "Calling sub program by content:\n";
        sub_app.call(&mut items.clone(), &mut out);
        message(&items, &mut out);

        out += "Second call of sub program should retain WS values.\n";
        out += "Calling sub program by reference:\n";
        sub_app.call(&mut items, &mut out);
        message(&items, &mut out);

        out += "Cancelling sub program\n";
        sub_app = SubApp::new();
        out += "Calling sub program. WS values should be reset:\n";
        sub_app.call(&mut items, &mut out);
        message(&items, &mut out);

        out
    }

    fn message(items: &[String; 2], out: &mut String) {
        *out += " \n-----------------------------------------------\n";
        *out += &format!("Main app: {}{}\n", items[0], items[1]);
    }

    fn storage(section: &str, moment: &str, prefix: &str, items: &[String; 2]) -> String {
        format!(
            "{section} values at {moment}:\n{prefix}-test-item-1: {}\n{prefix}-test-item-2: {}\n \n",
            items[0], items[1]
        )
    }
}

pub mod display_timing {
    use super::*;
    use serde::Serialize;
    use std::hint::black_box;

    const ROWS: usize = 20;
    const COLUMNS: usize = 80;
    const RUNS: usize = 10;
    const REFRESHES: usize = 100;

    /// An `ACCEPT ... FROM TIME` value: hhmmss plus hundredths.
    #[derive(Debug, Clone, Copy, PartialEq, Serialize)]
    pub struct Time {
        pub hour: u32,
        pub minute: u32,
        pub second: u32,
        pub hundredths: u32,
    }

    #[derive(Debug, Serialize)]
    pub struct Run {
        pub start: String,
        pub end: String,
        pub diff: String,
        #[serde(skip)]
        seconds: u32,
        #[serde(skip)]
        hundredths: u32,
    }

    #[derive(Debug, Serialize)]
    pub struct Timing {
        pub syntax: &'static str,
        pub runs: Vec<Run>,
        pub screen: String,
    }

    pub async fn show() -> laravel::Result<View> {
        let timings = [
            measure("display \"@\" at ws-screen-position"),
            measure("display \"@\" line ws-row-idx column ws-col-idx"),
        ];

        Ok(view(
            "examples.runtime.display_timing",
            data! { example => super::example("display-timing")?, timings },
        ))
    }

    fn measure(syntax: &'static str) -> Timing {
        let mut screen = [['\0'; COLUMNS]; ROWS];
        let runs = (0..RUNS)
            .map(|_| {
                let start = Time::now();
                for _ in 0..REFRESHES {
                    paint(black_box(&mut screen));
                }
                run(start, Time::now())
            })
            .collect::<Vec<_>>();

        Timing {
            syntax,
            screen: average(&runs),
            runs,
        }
    }

    fn paint(screen: &mut [[char; COLUMNS]; ROWS]) {
        for row in screen.iter_mut() {
            for cell in row.iter_mut() {
                *cell = '@';
            }
        }
    }

    impl Time {
        fn now() -> Self {
            let now = laravel::now();

            Self {
                hour: now.hour() as u32,
                minute: now.minute() as u32,
                second: now.second() as u32,
                hundredths: now.subsec_nanosecond() as u32 / 10_000_000,
            }
        }

        fn digits(&self) -> String {
            format!(
                "{:02}{:02}{:02}{:02}",
                self.hour, self.minute, self.second, self.hundredths
            )
        }
    }

    /// `compute-and-display-diff`, minutes ignored and borrow quirks included.
    pub fn run(start: Time, end: Time) -> Run {
        let mut end_second = end.second;
        let mut end_hundredths = end.hundredths;

        if start.hundredths > end_hundredths {
            end_hundredths += 100;
            // PIC 999 is unsigned, so 0 - 1 is stored as 1...
            end_second = end_second.abs_diff(1);
        }
        let hundredths = (end_hundredths - start.hundredths) % 100;

        if start.second > end_second {
            end_second += 60;
        }
        let seconds = end_second.abs_diff(start.second) % 100;

        Run {
            start: start.digits(),
            end: end.digits(),
            diff: format!("0000{seconds:02}{hundredths:02}"),
            seconds,
            hundredths,
        }
    }

    /// The screen `compute-and-display-average` paints on rows 1 to 14.
    pub fn average(runs: &[Run]) -> String {
        let total_seconds = runs.iter().map(|run| run.seconds).sum::<u32>() % 1000;
        let total_hundredths = runs.iter().map(|run| run.hundredths).sum::<u32>() % 1000;
        let average_seconds = total_seconds / RUNS as u32;
        let average_hundredths = total_hundredths / RUNS as u32;

        let mut screen: String = runs.iter().map(|run| format!("{}\n", run.diff)).collect();
        screen += "\n";
        screen += &format!("000000{total_seconds:03}{total_hundredths:03}\n");
        screen += &format!("000000{average_seconds:03}{average_hundredths:03}\n");
        screen += &format!("{:02}.{:02}\n", average_seconds % 100, average_hundredths % 100);
        screen
    }
}

fn example(slug: &str) -> laravel::Result<&'static catalog::Example> {
    let Some(example) = catalog::find(slug) else {
        laravel::abort!(404);
    };

    Ok(example)
}

/// Splits a typed command line into arguments the way a shell would, honouring quotes.
pub fn split(command_line: &str) -> Vec<String> {
    let mut args = Vec::new();
    let mut arg = String::new();
    let mut quote = None;
    let mut started = false;
    let mut escaped = false;

    for c in command_line.chars() {
        if escaped {
            if quote.is_some() && !matches!(c, '"' | '\\' | '$' | '`') {
                arg.push('\\');
            }
            arg.push(c);
            escaped = false;
            continue;
        }
        match (quote, c) {
            (None | Some('"'), '\\') => {
                escaped = true;
                started = true;
            }
            (Some(q), c) if c == q => quote = None,
            (Some(_), c) => arg.push(c),
            (None, '"' | '\'') => {
                quote = Some(c);
                started = true;
            }
            (None, ' ' | '\t' | '\n') => {
                if started {
                    args.push(std::mem::take(&mut arg));
                    started = false;
                }
            }
            (None, c) => {
                arg.push(c);
                started = true;
            }
        }
    }
    if escaped {
        arg.push('\\');
    }
    if started {
        args.push(arg);
    }

    args
}

/// Moves a value into a `PIC X(width)` field: truncated or padded with spaces.
fn pic_x(value: &str, width: usize) -> String {
    format!("{:<width$.width$}", value)
}
