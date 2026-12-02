//! A port of `sql/sql_example.cbl`: open one of three cursors over `accounts`, fetch every row,
//! and display them in the program's fixed-width table.

use laravel::model::model;
use laravel::prelude::*;
use laravel::stream::TryStreamExt;
use laravel::time::Timestamp;
use laravel::view::View;
use serde::{Deserialize, Serialize};

use crate::catalog;

/// `ws-account-record` holds at most 100 fetched accounts.
const MAX_ACCOUNTS: usize = 100;
/// `ws-search-string` is `pic x(48)` and `ws-search-value-text` is `pic x(50)`.
const SEARCH_STRING_LEN: usize = 48;
const SEARCH_VALUE_LEN: usize = 50;

#[model]
pub struct Account {
    pub id: i64,
    pub first_name: String,
    pub last_name: String,
    pub phone: String,
    pub address: String,
    #[default]
    pub is_enabled: String,
    pub create_dt: Option<Timestamp>,
    pub mod_dt: Option<Timestamp>,
}

/// The program's menu: list all accounts, list disabled accounts, or query accounts.
#[derive(Clone, Copy, Serialize, Deserialize, Enum, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Cursor {
    All,
    Disabled,
    Query,
}

#[laravel::query]
pub struct AccountFilters {
    cursor: Option<Cursor>,
    #[default]
    search: String,
}

pub async fn index(Query(filters): Query<AccountFilters>) -> laravel::Result<View> {
    let example = catalog::find("sql-example");
    let output = match filters.cursor {
        Some(cursor) => Some(run(cursor, &filters.search).await?),
        None => None,
    };

    Ok(view(
        "examples.sql.index",
        data! {
            example,
            cursor => filters.cursor,
            search => filters.search,
            output,
        },
    ))
}

/// Open the chosen cursor, fetch every row until there are none left, and render what the
/// COBOL program displays.
pub async fn run(cursor: Cursor, search: &str) -> laravel::Result<String> {
    let mut output = String::new();
    let query = Account::query().order_by(Account::id);
    let query = match cursor {
        Cursor::All => query,
        Cursor::Disabled => query.filter(Account::is_enabled.eq("N")),
        Cursor::Query => {
            let pattern = search_value(search);
            output.push_str(&format!("Search value: {pattern:<SEARCH_VALUE_LEN$}\n"));
            output.push_str(&format!("Length: {:+06}\n", pattern.chars().count()));
            query.filter(
                Account::first_name.like_case_sensitive(&pattern)
                    | Account::last_name.like_case_sensitive(&pattern)
                    | Account::phone.like_case_sensitive(&pattern)
                    | Account::address.like_case_sensitive(&pattern),
            )
        }
    };

    let mut accounts = Vec::new();
    let mut rows = query.cursor();
    while let Some(account) = rows.try_next().await? {
        if accounts.len() == MAX_ACCOUNTS {
            break;
        }
        accounts.push(account);
    }

    output.push_str(&display_account_results(&accounts));

    Ok(output)
}

/// `'%' function trim(ws-search-string) '%'`, after `accept` cuts the input to 48 characters.
pub fn search_value(search: &str) -> String {
    let search: String = search.chars().take(SEARCH_STRING_LEN).collect();

    format!("%{}%", search.trim_matches(' '))
        .chars()
        .take(SEARCH_VALUE_LEN)
        .collect()
}

/// The `display-account-results` paragraph.
pub fn display_account_results(accounts: &[Account]) -> String {
    let mut lines = vec![
        " ".to_owned(),
        "ACCOUNTS:".to_owned(),
        " ".to_owned(),
        " ID   | First    | Last     | Phone      | Address                | Enabled ".to_owned(),
        "------|----------|----------|------------|------------------------|---------".to_owned(),
    ];
    lines.extend(accounts.iter().map(|account| {
        format!(
            "{:05} | {} | {} | {} | {} | {}",
            account.id.rem_euclid(100_000),
            pic_x(&account.first_name, 8),
            pic_x(&account.last_name, 8),
            pic_x(&account.phone, 10),
            pic_x(&account.address, 22),
            pic_x(&account.is_enabled, 1),
        )
    }));

    lines.iter().map(|line| format!("{line}\n")).collect()
}

/// Move text into a `pic x(len)` field: cut it to `len` characters, or pad it with spaces.
fn pic_x(text: &str, len: usize) -> String {
    let text: String = text.chars().take(len).collect();

    format!("{text:<len$}")
}
