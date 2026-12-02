use serde::Serialize;

pub const EXIT_WAIT_MESSAGE: &str = "end of program, please press a key to exit";

/// A curses-style terminal: DISPLAY ... AT writes text at a 1-based line and column, wrapping at the
/// right edge and dropping anything past the last line.
#[derive(Debug, Clone)]
pub struct Screen {
    lines: usize,
    columns: usize,
    cells: Vec<Cell>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Style {
    pub background: Option<u8>,
    pub foreground: Option<u8>,
    pub highlight: bool,
}

#[derive(Debug, Clone, Copy)]
struct Cell {
    ch: char,
    style: Style,
}

/// A run of neighbouring cells that share a style, as the views render them.
#[derive(Debug, Clone, Serialize)]
pub struct Run {
    pub text: String,
    pub class: String,
}

impl Screen {
    pub fn new(lines: usize, columns: usize) -> Self {
        let blank = Cell {
            ch: ' ',
            style: Style::default(),
        };

        Self {
            lines,
            columns,
            cells: vec![blank; lines * columns],
        }
    }

    pub fn display(&mut self, line: usize, column: usize, text: &str) {
        self.display_styled(line, column, text, Style::default());
    }

    pub fn display_styled(&mut self, line: usize, column: usize, text: &str, style: Style) {
        let start = (line - 1) * self.columns + (column - 1);

        for (offset, ch) in text.chars().enumerate() {
            let Some(cell) = self.cells.get_mut(start + offset) else {
                break;
            };
            *cell = Cell { ch, style };
        }
    }

    /// The screen as `tmux capture-pane` prints it: trailing spaces and trailing blank lines dropped.
    pub fn text(&self) -> String {
        let rows: Vec<String> = self
            .cells
            .chunks(self.columns)
            .map(|row| {
                row.iter()
                    .map(|cell| cell.ch)
                    .collect::<String>()
                    .trim_end()
                    .to_string()
            })
            .collect();

        let used = rows.iter().rposition(|row| !row.is_empty()).map_or(0, |last| last + 1);

        rows[..used].join("\n")
    }

    pub fn rows(&self) -> Vec<Vec<Run>> {
        self.cells.chunks(self.columns).map(runs).collect()
    }

    pub fn lines(&self) -> usize {
        self.lines
    }
}

fn runs(row: &[Cell]) -> Vec<Run> {
    let mut runs: Vec<(Style, String)> = Vec::new();

    for cell in row {
        match runs.last_mut() {
            Some((style, text)) if *style == cell.style => text.push(cell.ch),
            _ => runs.push((cell.style, cell.ch.to_string())),
        }
    }

    runs.into_iter()
        .map(|(style, text)| Run {
            text,
            class: style_class(style),
        })
        .collect()
}

pub fn style_class(style: Style) -> String {
    let mut classes = Vec::new();

    if let Some(color) = style.background {
        classes.push(format!("bg-{color}"));
    }
    if let Some(color) = style.foreground {
        classes.push(format!("fg-{color}"));
    }
    if style.highlight {
        classes.push("hl".to_string());
    }

    classes.join(" ")
}

/// MOVE to a PIC X(n) field: cut to n characters, then pad with spaces.
pub fn pic_x(value: &str, width: usize) -> String {
    format!("{:<width$}", value.chars().take(width).collect::<String>())
}

/// Typing into a screen field: once the cursor reaches the field's last position it stays there,
/// so every extra character overwrites that position.
pub fn typed_into_field(typed: &str, width: usize) -> String {
    let chars: Vec<char> = typed.chars().collect();

    if chars.len() <= width {
        return pic_x(typed, width);
    }

    chars[..width - 1].iter().chain(chars.last()).collect()
}

/// PIC ZZ9: leading zeros become spaces, keeping the last digit.
pub fn pic_zz9(value: u32) -> String {
    format!("{:>3}", value % 1000)
}

pub mod accept {
    use laravel::prelude::*;
    use laravel::view::View;
    use serde::Serialize;

    use super::{EXIT_WAIT_MESSAGE, Run, Screen, pic_x, typed_into_field};

    const FIELD_WIDTH: usize = 16;

    #[laravel::input]
    #[validate(anyone)]
    #[derive(Default, Serialize)]
    pub struct AcceptInput {
        #[validate(max_length(255))]
        pub simple: Option<String>,
        #[validate(max_length(255))]
        pub timeout: Option<String>,
        #[validate(max_length(16))]
        pub auto_skip: Option<String>,
        #[validate(max_length(255))]
        pub no_echo: Option<String>,
        #[validate(max_length(255))]
        pub upper: Option<String>,
    }

    pub async fn create() -> View {
        view(
            "examples.screen.accept",
            data! { input => AcceptInput::default(), console => (), rows => () },
        )
    }

    pub async fn store(Valid(input): Valid<AcceptInput>) -> View {
        let console = console(&input);
        let rows: Vec<Vec<Run>> = screen(&input).rows();

        view("examples.screen.accept", data! { input, console, rows })
    }

    /// The program's line-mode half, before ACCEPT OMITTED switches it to screen mode.
    pub fn console(input: &AcceptInput) -> Vec<String> {
        let typed = input.simple.as_deref().unwrap_or_default();

        vec![
            format!("Simple accept. Enter a value: {typed}"),
            format!("You entered: {}", pic_x(typed, FIELD_WIDTH)),
            "Press any key to enter screen mode.".to_string(),
        ]
    }

    /// The program's screen-mode half. A blank timeout field stands for letting the 3 seconds run out,
    /// which leaves the field blank.
    pub fn screen(input: &AcceptInput) -> Screen {
        let mut screen = Screen::new(24, 80);

        let timed = field(&input.timeout);
        screen.display(1, 1, "Enter value or wait 3 seconds: ");
        screen.display(1, 32, &timed);
        screen.display(2, 1, "You entered: ");
        screen.display(2, 14, &timed);

        let skipped = pic_x(input.auto_skip.as_deref().unwrap_or_default(), FIELD_WIDTH);
        screen.display(3, 1, "Enter 16 chars to auto skip: ");
        screen.display(3, 30, &skipped);
        screen.display(4, 1, "You entered: ");
        screen.display(4, 14, &skipped);

        screen.display(5, 1, "Enter a value (no echo): ");
        screen.display(6, 1, "You entered: ");
        screen.display(6, 14, &field(&input.no_echo));

        let upper = field(&input.upper).to_uppercase();
        screen.display(7, 1, "Enter a value: ");
        screen.display(7, 16, &upper);
        screen.display(8, 1, "You entered: ");
        screen.display(8, 14, &upper);

        screen.display(9, 1, EXIT_WAIT_MESSAGE);

        screen
    }

    fn field(typed: &Option<String>) -> String {
        typed_into_field(typed.as_deref().unwrap_or_default(), FIELD_WIDTH)
    }
}

pub mod accept_secure {
    use laravel::prelude::*;
    use laravel::view::View;

    use super::{EXIT_WAIT_MESSAGE, Screen, typed_into_field};

    #[laravel::input]
    #[validate(anyone)]
    pub struct SecureInput {
        #[validate(max_length(255))]
        pub password: Option<String>,
    }

    pub async fn create() -> View {
        view("examples.screen.accept_secure", data! { rows => () })
    }

    pub async fn store(Valid(input): Valid<SecureInput>) -> View {
        let rows = screen(input.password.as_deref().unwrap_or_default()).rows();

        view("examples.screen.accept_secure", data! { rows })
    }

    pub fn screen(typed: &str) -> Screen {
        let password = typed_into_field(typed, 16);
        let masked = "*".repeat(typed.chars().count().min(16));

        let mut screen = Screen::new(24, 80);
        screen.display(1, 1, "Enter password: ");
        screen.display(1, 17, &masked);
        screen.display(2, 4, "You entered: ");
        screen.display(2, 17, &password);
        screen.display(3, 1, EXIT_WAIT_MESSAGE);

        screen
    }
}

pub mod screen_size {
    use laravel::prelude::*;
    use laravel::view::View;
    use serde::Serialize;

    use super::{EXIT_WAIT_MESSAGE, Screen, pic_zz9};

    pub const READS_PER_METHOD: u8 = 3;
    pub const DONE: u8 = READS_PER_METHOD * 2 + 1;

    const HEADER_ACCEPT: &str = "Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:";
    const HEADER_CALL: &str = "Using 'CBL_GET_SCR_SIZE' to get screen size:";

    #[laravel::query]
    #[derive(Serialize)]
    pub struct Terminal {
        #[default = 24]
        #[validate(between(10, 300))]
        pub lines: u16,
        #[default = 80]
        #[validate(between(40, 300))]
        pub columns: u16,
        #[default = 1]
        #[validate(between(1, 7))]
        pub read: u8,
    }

    pub async fn show(Query(terminal): Query<Terminal>) -> View {
        let rows = screen(&terminal).rows();
        let done = terminal.read >= DONE;
        let method = if terminal.read <= READS_PER_METHOD {
            "ACCEPT ... FROM LINES / COLUMNS"
        } else {
            "CBL_GET_SCR_SIZE"
        };

        view(
            "examples.screen.screen_size",
            data! { terminal, rows, done, method, last_read => DONE - 1 },
        )
    }

    /// The terminal after the program's `read`-th size read; read 7 is the Enter that ends it.
    pub fn screen(terminal: &Terminal) -> Screen {
        let mut screen = Screen::new(terminal.lines.into(), terminal.columns.into());
        let (lines, columns) = sizes(terminal);

        let header = if terminal.read <= READS_PER_METHOD {
            HEADER_ACCEPT
        } else {
            HEADER_CALL
        };
        screen.display(1, 1, header);
        screen.display(2, 1, &"-".repeat(61));
        screen.display(3, 1, "Current screen size: ");
        screen.display(4, 1, &format!("Columns: {}", pic_zz9(columns)));
        screen.display(5, 1, &format!("  Lines: {}", pic_zz9(lines)));
        screen.display(7, 1, "Resize and press enter to continue");

        if terminal.read >= DONE {
            screen.display(9, 1, "Done.");
            screen.display(10, 1, EXIT_WAIT_MESSAGE);
        }

        screen
    }

    /// ACCEPT FROM LINES/COLS lands in a PIC ZZ9 field, while CBL_GET_SCR_SIZE fills a BINARY-CHAR
    /// UNSIGNED one, which wraps past 255.
    fn sizes(terminal: &Terminal) -> (u32, u32) {
        let (lines, columns) = (u32::from(terminal.lines), u32::from(terminal.columns));

        if terminal.read <= READS_PER_METHOD {
            (lines, columns)
        } else {
            (lines % 256, columns % 256)
        }
    }
}

pub mod mouse {
    use laravel::prelude::*;
    use laravel::validation::invalid;
    use laravel::view::View;
    use serde::Serialize;

    use super::{Screen, Style};

    pub const LINES: usize = 24;
    pub const COLUMNS: usize = 80;
    pub const CANVAS_LINES: usize = 18;
    pub const MAX_COLOR: u8 = 7;

    const HELP: &str = "Esc to exit. Number keys to change cursor draw color. Left mouse down to draw current color.";

    #[laravel::input]
    #[validate(anyone)]
    pub struct PaintEvent {
        #[validate(required, min_length(1440), max_length(1440))]
        pub canvas: String,
        #[validate(between(0, 7))]
        pub color: u8,
        #[validate(max_length(1))]
        pub key: Option<String>,
        #[validate(max_length(5))]
        pub cell: Option<String>,
        pub escape: Option<String>,
    }

    /// The program's state between passes of its PERFORM UNTIL ws-exit loop.
    #[derive(Debug, Clone, PartialEq, Eq)]
    pub struct Paint {
        pub canvas: Vec<Option<u8>>,
        pub color: u8,
        pub stopped: bool,
    }

    #[derive(Debug, Clone, Copy)]
    pub enum Event {
        Key(char),
        Escape,
        Click { line: usize, column: usize },
    }

    #[derive(Serialize)]
    struct CanvasCell {
        line: usize,
        column: usize,
        class: String,
    }

    pub async fn show() -> View {
        render(Paint::start())
    }

    pub async fn update(Valid(form): Valid<PaintEvent>) -> laravel::Result<View> {
        let Some(canvas) = decode_canvas(&form.canvas) else {
            invalid!(canvas => "The canvas is not a valid drawing.");
        };
        let Some(event) = event(&form) else {
            invalid!(cell => "Pick a cell, a number key or Esc.");
        };

        let paint = Paint {
            canvas,
            color: form.color,
            stopped: false,
        }
        .step(event);

        Ok(render(paint))
    }

    impl Paint {
        pub fn start() -> Self {
            Self {
                canvas: vec![None; CANVAS_LINES * COLUMNS],
                color: 1,
                stopped: false,
            }
        }

        /// One pass of the loop: a left click is the press and release that a mouse event ends the
        /// ACCEPT with, so it paints the clicked cell in the current color.
        pub fn step(mut self, event: Event) -> Self {
            match event {
                Event::Key(key) => match key.to_ascii_uppercase() {
                    'Q' => self.stopped = true,
                    digit @ '0'..='9' => self.color = (digit as u8 - b'0').min(MAX_COLOR),
                    _ => {}
                },
                Event::Escape => self.stopped = true,
                Event::Click { line, column } => {
                    if (1..=CANVAS_LINES).contains(&line) && (1..=COLUMNS).contains(&column) {
                        self.canvas[(line - 1) * COLUMNS + column - 1] = Some(self.color);
                    }
                }
            }

            self
        }

        pub fn screen(&self) -> Screen {
            let mut screen = Screen::new(LINES, COLUMNS);

            for (index, color) in self.canvas.iter().enumerate() {
                if let Some(color) = color {
                    let style = Style {
                        background: Some(*color),
                        ..Style::default()
                    };
                    screen.display_styled(index / COLUMNS + 1, index % COLUMNS + 1, " ", style);
                }
            }

            screen.display(19, 1, "Current Draw color:");
            let help = Style {
                background: Some(1),
                foreground: Some(7),
                highlight: true,
            };
            screen.display_styled(20, 1, HELP, help);
            screen.display_styled(
                19,
                21,
                " ",
                Style {
                    background: Some(self.color),
                    ..Style::default()
                },
            );

            screen
        }

        pub fn encode_canvas(&self) -> String {
            self.canvas
                .iter()
                .map(|color| color.map_or('.', |color| char::from(b'0' + color)))
                .collect()
        }
    }

    pub fn decode_canvas(encoded: &str) -> Option<Vec<Option<u8>>> {
        encoded
            .chars()
            .map(|ch| match ch {
                '.' => Some(None),
                '0'..='7' => Some(Some(ch as u8 - b'0')),
                _ => None,
            })
            .collect::<Option<Vec<_>>>()
            .filter(|canvas| canvas.len() == CANVAS_LINES * COLUMNS)
    }

    fn event(form: &PaintEvent) -> Option<Event> {
        if form.escape.is_some() {
            return Some(Event::Escape);
        }
        if let Some(key) = form.key.as_deref().and_then(|key| key.chars().next()) {
            return Some(Event::Key(key));
        }

        let (line, column) = form.cell.as_deref()?.split_once('-')?;

        Some(Event::Click {
            line: line.parse().ok()?,
            column: column.parse().ok()?,
        })
    }

    fn render(paint: Paint) -> View {
        let screen = paint.screen();
        let rows = screen.rows();
        let canvas: Vec<Vec<CanvasCell>> = (1..=CANVAS_LINES)
            .map(|line| {
                (1..=COLUMNS)
                    .map(|column| CanvasCell {
                        line,
                        column,
                        class: paint.canvas[(line - 1) * COLUMNS + column - 1]
                            .map_or(String::new(), |color| format!("bg-{color}")),
                    })
                    .collect()
            })
            .collect();

        view(
            "examples.screen.mouse",
            data! {
                canvas,
                status => rows[CANVAS_LINES..].to_vec(),
                rows,
                encoded => paint.encode_canvas(),
                color => paint.color,
                stopped => paint.stopped,
            },
        )
    }
}
