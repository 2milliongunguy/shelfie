use std::{
    ffi::OsStr,
    fs, io,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_opener::OpenerExt;

use crate::{
    error::{AppError, AppResult},
    platform, settings, thumbnails,
};

const SUPPORTED_EXTENSIONS: [&str; 4] = ["png", "jpg", "jpeg", "webp"];
const DEFAULT_PAGE_SIZE: usize = 60;
const MAX_PAGE_SIZE: usize = 200;
const MAX_NAME_LEN: usize = 200;
const UNSAFE_NAME_CHARS: [char; 9] = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];

#[derive(Debug, Clone, Copy, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CaptureSort {
    #[default]
    Date,
    Name,
    Size,
}

#[derive(Debug, Clone, Copy, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SortOrder {
    Asc,
    #[default]
    Desc,
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct CaptureQuery {
    pub search: String,
    pub sort: CaptureSort,
    pub order: SortOrder,
    pub offset: usize,
    pub limit: Option<usize>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CaptureSummary {
    pub id: String,
    pub path: String,
    pub size_bytes: u64,
    pub modified_ms: Option<u64>,
    pub width: Option<u32>,
    pub height: Option<u32>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CapturePage {
    pub items: Vec<CaptureSummary>,
    pub total: usize,
}

struct Entry {
    id: String,
    path: PathBuf,
    size: u64,
    modified: Option<SystemTime>,
}

impl Entry {
    fn read(path: PathBuf, id: String) -> AppResult<Self> {
        let meta =
            fs::metadata(&path).map_err(|err| AppError::io("Could not read capture", err))?;
        Ok(Self {
            id,
            path,
            size: meta.len(),
            modified: meta.modified().ok(),
        })
    }

    fn into_summary(self) -> CaptureSummary {
        let (width, height) = image_dimensions(&self.path).unzip();
        CaptureSummary {
            id: self.id,
            path: self.path.to_string_lossy().into_owned(),
            size_bytes: self.size,
            modified_ms: self.modified.and_then(epoch_millis),
            width,
            height,
        }
    }
}

pub fn has_unsafe_name_chars(text: &str) -> bool {
    text.chars()
        .any(|c| UNSAFE_NAME_CHARS.contains(&c) || c.is_control())
}

pub fn list(app: &AppHandle, query: CaptureQuery) -> AppResult<CapturePage> {
    let dir = captures_dir(app)?;
    platform::allow_asset_dirs(app, &dir)?;
    let mut entries = scan(&dir)?;

    let needle = query.search.trim().to_lowercase();
    if !needle.is_empty() {
        entries.retain(|entry| entry.id.to_lowercase().contains(&needle));
    }
    sort_entries(&mut entries, query.sort, query.order);

    let total = entries.len();
    let limit = query
        .limit
        .unwrap_or(DEFAULT_PAGE_SIZE)
        .clamp(1, MAX_PAGE_SIZE);
    let items = entries
        .into_iter()
        .skip(query.offset)
        .take(limit)
        .map(Entry::into_summary)
        .collect();
    Ok(CapturePage { items, total })
}

pub fn resolve(app: &AppHandle, id: &str) -> AppResult<PathBuf> {
    validate_name(id, "id")?;
    let dir = canonical(&captures_dir(app)?)?;
    let path = canonical(&dir.join(id))?;
    if path.parent() != Some(dir.as_path()) || !is_supported_image(&path) || !path.is_file() {
        return Err(not_found());
    }
    Ok(path)
}

pub fn rename(app: &AppHandle, id: &str, new_name: &str) -> AppResult<CaptureSummary> {
    let from = resolve(app, id)?;
    let to_name = with_original_extension(&from, new_name.trim())?;
    let to = from.with_file_name(&to_name);
    if to == from {
        return Ok(Entry::read(from, id.to_owned())?.into_summary());
    }
    if to.exists() {
        return Err(AppError::Conflict {
            message: format!("A capture named {to_name} already exists"),
        });
    }
    thumbnails::forget(app, &from);
    fs::rename(&from, &to).map_err(|err| AppError::io("Could not rename capture", err))?;
    Ok(Entry::read(to, to_name)?.into_summary())
}

pub fn summary(app: &AppHandle, id: &str) -> AppResult<CaptureSummary> {
    let path = resolve(app, id)?;
    Ok(Entry::read(path, id.to_owned())?.into_summary())
}

pub fn delete(app: &AppHandle, id: &str) -> AppResult<()> {
    let path = resolve(app, id)?;
    thumbnails::forget(app, &path);
    fs::remove_file(&path).map_err(|err| AppError::io("Could not delete capture", err))
}

pub fn reveal(app: &AppHandle, id: &str) -> AppResult<()> {
    let path = resolve(app, id)?;
    app.opener()
        .reveal_item_in_dir(&path)
        .map_err(AppError::platform)
}

pub fn open(app: &AppHandle, id: &str) -> AppResult<()> {
    let path = resolve(app, id)?;
    app.opener()
        .open_path(path.to_string_lossy(), None::<&str>)
        .map_err(AppError::platform)
}

pub fn copy_to_clipboard(app: &AppHandle, id: &str) -> AppResult<()> {
    let path = resolve(app, id)?;
    let rgba = image::open(&path)
        .map_err(|err| AppError::io("Could not decode capture", io::Error::other(err)))?
        .into_rgba8();
    let (width, height) = rgba.dimensions();
    let image = tauri::image::Image::new_owned(rgba.into_raw(), width, height);
    app.clipboard()
        .write_image(&image)
        .map_err(AppError::platform)
}

fn captures_dir(app: &AppHandle) -> AppResult<PathBuf> {
    Ok(PathBuf::from(settings::load(app)?.general.save_directory))
}

fn scan(dir: &Path) -> AppResult<Vec<Entry>> {
    let read_dir = match fs::read_dir(dir) {
        Ok(read_dir) => read_dir,
        Err(err) if err.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(err) => return Err(AppError::io("Could not read the captures folder", err)),
    };

    let mut entries = Vec::new();
    for item in read_dir.flatten() {
        let is_regular_file = item.file_type().is_ok_and(|kind| kind.is_file());
        let path = item.path();
        if !is_regular_file || !is_supported_image(&path) {
            continue;
        }
        let Some(id) = path.file_name().and_then(OsStr::to_str).map(str::to_owned) else {
            continue;
        };
        if let Ok(entry) = Entry::read(path, id) {
            entries.push(entry);
        }
    }
    Ok(entries)
}

fn sort_entries(entries: &mut [Entry], sort: CaptureSort, order: SortOrder) {
    entries.sort_by(|a, b| {
        let by_field = match sort {
            CaptureSort::Date => a.modified.cmp(&b.modified),
            CaptureSort::Name => a.id.to_lowercase().cmp(&b.id.to_lowercase()),
            CaptureSort::Size => a.size.cmp(&b.size),
        };
        let ordering = by_field.then_with(|| a.id.cmp(&b.id));
        match order {
            SortOrder::Asc => ordering,
            SortOrder::Desc => ordering.reverse(),
        }
    });
}

fn with_original_extension(from: &Path, requested: &str) -> AppResult<String> {
    validate_name(requested, "newName")?;
    let extension = from.extension().and_then(OsStr::to_str).unwrap_or_default();
    let suffix = format!(".{extension}");
    let name = if requested
        .to_ascii_lowercase()
        .ends_with(&suffix.to_ascii_lowercase())
    {
        requested.to_owned()
    } else {
        format!("{requested}{suffix}")
    };
    if name.len() <= suffix.len() {
        return Err(AppError::invalid("newName", "Enter a name"));
    }
    validate_name(&name, "newName")?;
    Ok(name)
}

fn validate_name(name: &str, field: &str) -> AppResult<()> {
    let invalid = name.is_empty()
        || name == "."
        || name == ".."
        || name.chars().count() > MAX_NAME_LEN
        || has_unsafe_name_chars(name);
    if invalid {
        return Err(AppError::invalid(field, "Enter a valid file name"));
    }
    Ok(())
}

fn canonical(path: &Path) -> AppResult<PathBuf> {
    fs::canonicalize(path).map_err(|err| match err.kind() {
        io::ErrorKind::NotFound => not_found(),
        _ => AppError::io("Could not access capture", err),
    })
}

fn not_found() -> AppError {
    AppError::NotFound {
        message: "This capture no longer exists".to_owned(),
    }
}

fn is_supported_image(path: &Path) -> bool {
    path.extension().and_then(OsStr::to_str).is_some_and(|ext| {
        SUPPORTED_EXTENSIONS
            .iter()
            .any(|supported| ext.eq_ignore_ascii_case(supported))
    })
}

fn image_dimensions(path: &Path) -> Option<(u32, u32)> {
    image::ImageReader::open(path)
        .ok()?
        .with_guessed_format()
        .ok()?
        .into_dimensions()
        .ok()
}

fn epoch_millis(time: SystemTime) -> Option<u64> {
    u64::try_from(time.duration_since(UNIX_EPOCH).ok()?.as_millis()).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rename_keeps_the_original_extension() {
        let from = Path::new("/captures/shot.png");
        assert_eq!(with_original_extension(from, "login").unwrap(), "login.png");
        assert_eq!(
            with_original_extension(from, "login.png").unwrap(),
            "login.png"
        );
        assert_eq!(
            with_original_extension(from, "login.PNG").unwrap(),
            "login.PNG"
        );
    }

    #[test]
    fn rename_rejects_empty_stem_and_unsafe_names() {
        let from = Path::new("/captures/shot.png");
        assert!(with_original_extension(from, "").is_err());
        assert!(with_original_extension(from, ".png").is_err());
        assert!(with_original_extension(from, "../escape").is_err());
        assert!(with_original_extension(from, "a/b").is_err());
        assert!(with_original_extension(from, "..").is_err());
    }

    #[test]
    fn only_supported_images_are_listed() {
        assert!(is_supported_image(Path::new("a.PNG")));
        assert!(is_supported_image(Path::new("a.webp")));
        assert!(!is_supported_image(Path::new("a.txt")));
        assert!(!is_supported_image(Path::new("a")));
    }
}
