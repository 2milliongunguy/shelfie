mod capture;
mod captures;
mod commands;
mod error;
mod platform;
mod settings;
mod thumbnails;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(commands::AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::update_settings,
            commands::reset_settings,
            commands::pick_save_directory,
            commands::list_captures,
            commands::get_thumbnail,
            commands::rename_capture,
            commands::delete_capture,
            commands::reveal_capture,
            commands::open_capture,
            commands::copy_capture_to_clipboard,
            commands::take_capture,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
