use laravel::db::seeder;

mod accounts;

pub use accounts::accounts;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    accounts().await?;

    Ok(())
}
