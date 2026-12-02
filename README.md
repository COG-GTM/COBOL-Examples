# COBOL Examples 
This is a collection of example and test COBOL programs I've written. I'm currently in the process of updating 
each folder with a README.md file and more comments so that the examples are easier to follow along with.


All program were written using [GnuCOBOL](https://gnucobol.sourceforge.io/) in Linux.  

## Laravel for Rust port

[`laravel-rust/`](laravel-rust/) ports these programs to [Laravel for Rust](https://laravel.com/rust/docs/installation).
It is a server-rendered web app: each example gets a page that runs its Rust port in the browser once it is
ported, next to the original COBOL source. The COBOL programs in this repository stay as they are.

### Running it

Requires Rust 1.99 or later.

```sh
cd laravel-rust
cp .env.example .env
cargo run -- key:generate
cargo run
```

Then open http://localhost:8000. The index lists every example by group; each example lives at
`/examples/<slug>`, and its COBOL source at `/examples/<slug>/source`.

### Examples

| Group | Examples |
| --- | --- |
| Strings & numbers | `trim`, `unstring`, `is_numeric`, `numval_test`, `comp_test`, `display_test` |
| Records & tables | `redifines`, `search`, `json_generate`, `xml_generate` |
| Files | `merge_sort`, `report_writer` |
| Runtime | `read_command_args`, `accept` (ACCEPT FROM), `sub_program`, `display_timing` |
| Screen I/O | `accept` (screen mode and secure input), `screen_size`, `mouse` |
| SQL | `sql` |

Examples are ported one group at a time. Until an example is ported, its page links to its COBOL source instead.

### Checks

```sh
cd laravel-rust
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

Each ported example's tests compare its output with the real output of the COBOL program, compiled with
`cobc -x` and saved as fixtures under `laravel-rust/tests/fixtures/<group>/`.

See [`laravel-rust/README.md`](laravel-rust/README.md) and [`laravel-rust/AGENTS.md`](laravel-rust/AGENTS.md)
for the project layout and how to port an example.
