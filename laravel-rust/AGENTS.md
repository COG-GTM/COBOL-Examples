# Laravel for Rust Application

This is a Laravel for Rust application that ports the GnuCOBOL programs in this repository to Rust, with server-rendered MiniJinja pages (no Node frontend).

## Project Layout

- `src/app.rs` — Application configuration (`Application::configure()`), migrations and routing.
- `src/catalog/` — The examples index: one file per group, each example listing its original COBOL sources.
- `src/routes/` — Route definitions (`web.rs`, `api.rs`), plus one file per group in `src/routes/examples/`.
- `src/http/handlers/` — Request handlers organized by resource.
- `src/config/` — Application configuration structs.
- `src/console/` — Console commands.
- `database/migrations/` — Rust migration files (`.rs`), one per migration; plain `.sql` files are ignored.
- `resources/views/` — MiniJinja views; group pages go in `resources/views/examples/<group>/`.
- `public/app.css` — The only stylesheet.
- `tests/` — Feature and direct component tests (`#[laravel::test]`).

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.

## Porting an example

Each group owns its own files, so groups can be ported in parallel without touching shared code:

- `src/catalog/<group>.rs` — set `ported: true` on an example once its page works.
- `src/routes/examples/<group>.rs` — routes for the group's pages, under `/examples/<slug>`.
- `src/http/handlers/<group>.rs` — handlers and the Rust port of each program's logic.
- `resources/views/examples/<group>/` — the group's views, extending `layouts.app`.
- `tests/<group>.rs` and `tests/fixtures/<group>/` — tests, pinned to real `cobc -x` output saved as fixtures.

Groups: `strings`, `records`, `files`, `runtime`, `screen`, `sql`. A ported example's own route replaces the generic `/examples/<slug>` placeholder page, so register it with the same path.
