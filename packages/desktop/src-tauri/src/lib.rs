/// Runs the Vinkius Harness desktop application.
///
/// Frontend code lives under the same package (src/), served through the
/// Tauri webview. Commands arrive here as features need them; this shell
/// intentionally starts with no bridge surface.
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running the Vinkius Harness application")
}