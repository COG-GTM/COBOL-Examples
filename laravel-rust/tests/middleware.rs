use laravel::prelude::*;
use laravel::testing::prelude::*;

#[laravel::input]
struct Field {
    value: String,
}

async fn echo(request: Request) -> laravel::Result<String> {
    let field: Field = request.parse()?;
    Ok(format!("[{}]", field.value))
}

fn app_with_echo() -> Application {
    app::testing::configure()
        .with_routing(|routing, _| {
            routing.api(|route: &mut Router| {
                route.post("/echo", echo);
            });
        })
        .create()
}

#[laravel::test(app = app_with_echo)]
async fn form_input_keeps_its_leading_and_trailing_spaces(app: Application) {
    app.post("/api/echo")
        .form([("value", "  HELLO  ")])
        .await
        .assert_ok()
        .assert_see("[  HELLO  ]");
}

#[laravel::test(app = app_with_echo)]
async fn an_empty_form_field_stays_an_empty_string(app: Application) {
    app.post("/api/echo")
        .form([("value", "")])
        .await
        .assert_ok()
        .assert_see("[]");
}
