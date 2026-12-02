# COBOL Examples on Laravel for Rust

The GnuCOBOL programs in this repository, ported to [Laravel for Rust](https://laravel.com/rust/docs/installation). Every example has a page that shows its original COBOL source. As each one is ported, that page runs the Rust port in the browser.

## Running it

Requires Rust 1.99 or later.

```sh
cd laravel-rust
cp .env.example .env
cargo run -- key:generate
cargo run -- migrate
cargo run -- db:seed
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
