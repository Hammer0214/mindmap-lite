use std::sync::{Arc, Mutex};

use serde::Serialize;
use tauri::Manager;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct StartupFile {
    path: String,
    data: Vec<u8>,
}

#[derive(Clone, Default)]
struct StartupFileState(Arc<Mutex<Option<StartupFile>>>);

#[tauri::command]
fn take_startup_file(state: tauri::State<'_, StartupFileState>) -> Option<StartupFile> {
    state.0.lock().ok().and_then(|mut guard| guard.take())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(StartupFileState::default())
        .invoke_handler(tauri::generate_handler![take_startup_file])
        .setup(|app| {
            // Windows "Open with" passes the selected file as the first argument.
            // Read it once here so the webview never needs a broad filesystem scope.
            let payload = std::env::args_os().skip(1).find_map(|arg| {
                let path = std::path::PathBuf::from(arg);
                let extension = path.extension()?.to_str()?.to_ascii_lowercase();
                if !matches!(extension.as_str(), "xmind" | "mm" | "json") || !path.is_file() {
                    return None;
                }
                let data = std::fs::read(&path).ok()?;
                if data.len() > 32 * 1024 * 1024 {
                    return None;
                }
                Some(StartupFile {
                    path: path.to_string_lossy().into_owned(),
                    data,
                })
            });

            if let Some(payload) = payload {
                if let Ok(mut guard) = app.state::<StartupFileState>().0.lock() {
                    *guard = Some(payload);
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
