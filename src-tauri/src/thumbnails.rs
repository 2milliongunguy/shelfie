use std::{
    collections::hash_map::DefaultHasher,
    fs,
    hash::{Hash, Hasher},
    io,
    path::{Path, PathBuf},
    sync::Mutex,
    time::UNIX_EPOCH,
};

use image::ImageFormat;
use tauri::{AppHandle, Manager};

use crate::error::{AppError, AppResult};

const THUMBNAIL_SIZE: u32 = 320;

pub fn cache_dir(app: &AppHandle) -> AppResult<PathBuf> {
    let dir = app.path().app_cache_dir().map_err(AppError::platform)?;
    Ok(dir.join("thumbs"))
}

pub fn ensure(app: &AppHandle, lock: &Mutex<()>, source: &Path) -> AppResult<PathBuf> {
    let dir = cache_dir(app)?;
    let target = cache_file(&dir, source)?;
    if target.is_file() {
        return Ok(target);
    }

    let _guard = lock.lock().map_err(AppError::platform)?;
    if target.is_file() {
        return Ok(target);
    }
    fs::create_dir_all(&dir)
        .map_err(|err| AppError::io("Could not create the thumbnail cache", err))?;

    let image = image::open(source)
        .map_err(|err| AppError::io("Could not decode capture", io::Error::other(err)))?;
    let thumbnail = image.thumbnail(THUMBNAIL_SIZE, THUMBNAIL_SIZE);

    let tmp = target.with_extension("tmp");
    thumbnail
        .save_with_format(&tmp, ImageFormat::Png)
        .map_err(|err| AppError::io("Could not write thumbnail", io::Error::other(err)))?;
    fs::rename(&tmp, &target).map_err(|err| AppError::io("Could not write thumbnail", err))?;
    Ok(target)
}

pub fn forget(app: &AppHandle, source: &Path) {
    let Ok(dir) = cache_dir(app) else {
        return;
    };
    let Ok(target) = cache_file(&dir, source) else {
        return;
    };
    let _ = fs::remove_file(target);
}

fn cache_file(dir: &Path, source: &Path) -> AppResult<PathBuf> {
    let meta = fs::metadata(source).map_err(|err| AppError::io("Could not read capture", err))?;
    let modified = meta
        .modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_nanos());

    let mut hasher = DefaultHasher::new();
    source.hash(&mut hasher);
    meta.len().hash(&mut hasher);
    modified.hash(&mut hasher);
    Ok(dir.join(format!("{:016x}.png", hasher.finish())))
}
