use laravel::db::{self, seeder};
use laravel::model::row;

use crate::http::handlers::sql::Account;

/// The fake accounts `sql/create_test_db.sql` inserts for the embedded SQL example. Like that
/// script, which drops and recreates the table, it starts from an empty table so reseeding
/// never duplicates rows.
#[seeder]
pub async fn accounts() -> laravel::Result<()> {
    let accounts = [
        ("John", "Tester", "15555550100", "123 Fake St, Nowhere", "Y"),
        ("Mike", "Tester1", "15555550121", "122 Real St, Nowhere", "Y"),
        ("Mary", "Tester2", "15555550132", "121 ABC St, Nowhere", "Y"),
        ("Jack", "Tester3", "15555550143", "120 Rock St, Nowhere", "Y"),
        ("Bob", "Tester4", "15555550154", "119 Truck St, Nowhere", "N"),
        ("Paula", "Tester5", "1555550165", "118 Car St, Nowhere", "N"),
        ("James", "Tester6", "1555550176", "117 Land St, Nowhere", "Y"),
        ("Jane", "Tester7", "1555550187", "116 Sea St, Nowhere", "Y"),
        ("Bill", "Tester8", "1555550198", "115 Dock St, Nowhere", "N"),
        ("Lucy", "Tester9", "1555550209", "114 Beach St, Nowhere", "Y"),
        ("Richard", "Tester10", "1555550210", "113 Water St, Nowhere", "Y"),
    ];

    db::table("accounts").truncate().await?;

    Account::insert(
        accounts
            .into_iter()
            .map(|(first_name, last_name, phone, address, is_enabled)| {
                row!(Account {
                    first_name,
                    last_name,
                    phone,
                    address,
                    is_enabled,
                })
            }),
    )
    .await?;

    Ok(())
}
