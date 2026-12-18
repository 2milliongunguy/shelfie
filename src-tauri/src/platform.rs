use std::{fs, path::Path};

use tauri::{AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_dialog::DialogExt;

use crate::{
    error::{AppError, AppResult},
    thumbnails,
};

pub fn sync_autostart(app: &AppHandle, enabled: bool) -> AppResult<()> {
    let manager = app.autolaunch();
    let current = manager.is_enabled().map_err(AppError::platform)?;
    if current == enabled {
        return Ok(());
    }
    let result = if enabled {
        manager.enable()
    } else {
        manager.disable()
    };
    result.map_err(AppError::platform)
}

pub fn allow_asset_dirs(app: &AppHandle, save_dir: &Path) -> AppResult<()> {
    let scope = app.asset_protocol_scope();
    if save_dir.is_dir() {
        scope
            .allow_directory(save_dir, false)
            .map_err(AppError::platform)?;
    }

    let thumbs = thumbnails::cache_dir(app)?;
    fs::create_dir_all(&thumbs)
        .map_err(|err| AppError::io("Could not create the thumbnail cache", err))?;
    scope
        .allow_directory(&thumbs, false)
        .map_err(AppError::platform)
}

pub fn pick_folder(app: &AppHandle) -> AppResult<Option<String>> {
    let Some(picked) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(AppError::platform)?;
    path.into_os_string().into_string().map(Some).map_err(|_| {
        AppError::invalid("general.saveDirectory", "This folder name cannot be stored")
    })
}
