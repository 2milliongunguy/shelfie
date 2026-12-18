use std::sync::{Arc, Mutex};

use tauri::{AppHandle, State};

use crate::{
    capture::{self, CaptureMode},
    captures::{self, CapturePage, CaptureQuery, CaptureSummary},
    error::{AppError, AppResult},
    platform,
    settings::{self, Settings},
    thumbnails,
};

#[derive(Default)]
pub struct AppState {
    settings_lock: Arc<Mutex<()>>,
    thumbnail_lock: Arc<Mutex<()>>,
}

async fn blocking<T, F>(job: F) -> AppResult<T>
where
    F: FnOnce() -> AppResult<T> + Send + 'static,
    T: Send + 'static,
{
    tauri::async_runtime::spawn_blocking(job)
        .await
        .map_err(AppError::platform)?
}

#[tauri::command]
pub async fn get_settings(app: AppHandle) -> AppResult<Settings> {
    blocking(move || settings::load(&app)).await
}

#[tauri::command]
pub async fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: Settings,
) -> AppResult<Settings> {
    let lock = state.settings_lock.clone();
    blocking(move || settings::update(&app, &lock, settings)).await
}

#[tauri::command]
pub async fn reset_settings(app: AppHandle, state: State<'_, AppState>) -> AppResult<Settings> {
    let lock = state.settings_lock.clone();
    blocking(move || {
        let defaults = settings::defaults(&app)?;
        settings::update(&app, &lock, defaults)
    })
    .await
}

#[tauri::command]
pub async fn pick_save_directory(app: AppHandle) -> AppResult<Option<String>> {
    blocking(move || platform::pick_folder(&app)).await
}

#[tauri::command]
pub async fn list_captures(app: AppHandle, query: CaptureQuery) -> AppResult<CapturePage> {
    blocking(move || captures::list(&app, query)).await
}

#[tauri::command]
pub async fn get_thumbnail(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> AppResult<String> {
    let lock = state.thumbnail_lock.clone();
    blocking(move || {
        let source = captures::resolve(&app, &id)?;
        let thumbnail = thumbnails::ensure(&app, &lock, &source)?;
        Ok(thumbnail.to_string_lossy().into_owned())
    })
    .await
}

#[tauri::command]
pub async fn rename_capture(
    app: AppHandle,
    id: String,
    new_name: String,
) -> AppResult<CaptureSummary> {
    blocking(move || captures::rename(&app, &id, &new_name)).await
}

#[tauri::command]
pub async fn delete_capture(app: AppHandle, id: String) -> AppResult<()> {
    blocking(move || captures::delete(&app, &id)).await
}

#[tauri::command]
pub async fn reveal_capture(app: AppHandle, id: String) -> AppResult<()> {
    blocking(move || captures::reveal(&app, &id)).await
}

#[tauri::command]
pub async fn open_capture(app: AppHandle, id: String) -> AppResult<()> {
    blocking(move || captures::open(&app, &id)).await
}

#[tauri::command]
pub async fn copy_capture_to_clipboard(app: AppHandle, id: String) -> AppResult<()> {
    blocking(move || captures::copy_to_clipboard(&app, &id)).await
}

#[tauri::command]
pub async fn take_capture(app: AppHandle, mode: CaptureMode) -> AppResult<CaptureSummary> {
    capture::take(app, mode).await
}
