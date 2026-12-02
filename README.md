# COBOL Examples 
This is a collection of example and test COBOL programs I've written. I'm currently in the process of updating 
each folder with a README.md file and more comments so that the examples are easier to follow along with.


All program were written using [GnuCOBOL](https://gnucobol.sourceforge.io/) in Linux.  

## Laravel for Rust port

[`laravel-rust/`](laravel-rust/) ports these programs to [Laravel for Rust](https://laravel.com/rust/docs/installation).
It is a server-rendered web app: once an example is ported, its page runs the Rust port on the server and
shows the output next to the original COBOL source. The COBOL programs in this repository stay as they are.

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

| Group | Example slugs |
| --- | --- |
| Strings & numbers | `trim`, `unstring`, `is-numeric`, `numval`, `comp-test`, `display-test` |
| Records & tables | `redefines`, `search`, `json-generate`, `xml-generate` |
| Files | `merge-sort`, `report-writer` |
| Runtime | `read-command-args`, `accept-from`, `sub-program`, `display-timing` |
| Screen I/O | `accept`, `accept-secure`, `screen-size`, `mouse` |
| SQL | `sql-example` |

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
