use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("accounts", |table| {
            table.id();
            table.string("first_name");
            table.string("last_name");
            table.string("phone");
            table.string("address");
            table.string("is_enabled").length(1).default("N");
            table.timestamp("create_dt").nullable().use_current();
            table.timestamp("mod_dt").nullable().use_current();
        })
        .await
}
