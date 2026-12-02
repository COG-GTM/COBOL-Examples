# COBOL Examples on Laravel for Rust

The GnuCOBOL programs in this repository, ported to [Laravel for Rust](https://laravel.com/rust/docs/installation). Each example gets a page that runs the Rust port in the browser, next to the original COBOL source.

## Running it

Requires Rust 1.99 or later.

```sh
cd laravel-rust
cp .env.example .env
cargo run -- key:generate
cargo run
```

Then open http://localhost:8000.

## Checks

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

See `AGENTS.md` for the layout and how to port an example.
