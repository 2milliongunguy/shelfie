use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::Mutex,
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::{
    captures::has_unsafe_name_chars,
    error::{AppError, AppResult},
    platform,
};

const SETTINGS_FILE: &str = "settings.json";
const CAPTURES_FOLDER: &str = "shelfie";
const DEFAULT_FILENAME_PATTERN: &str = "shelfie-{date}-{time}";
const MAX_FILENAME_PATTERN_LEN: usize = 100;
const FILENAME_TOKENS: [&str; 3] = ["date", "time", "n"];
const MODIFIERS: [&str; 5] = ["Ctrl", "Alt", "Shift", "Super", "CmdOrCtrl"];

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub general: GeneralSettings,
    pub hotkeys: HotkeySettings,
    pub after_capture: AfterCaptureSettings,
    pub behavior: BehaviorSettings,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct GeneralSettings {
    pub save_directory: String,
    pub filename_pattern: String,
    pub format: ImageFormat,
    pub quality: u8,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ImageFormat {
    #[default]
    Png,
    Jpg,
    Webp,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct HotkeySettings {
    pub capture_region: String,
    pub capture_fullscreen: String,
    pub capture_active_window: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AfterCaptureSettings {
    pub copy_to_clipboard: bool,
    pub save_to_disk: bool,
    pub open_preview: bool,
    pub upload: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct BehaviorSettings {
    pub start_with_system: bool,
    pub minimize_to_tray: bool,
    pub notifications: bool,
}

impl Default for GeneralSettings {
    fn default() -> Self {
        Self {
            save_directory: String::new(),
            filename_pattern: DEFAULT_FILENAME_PATTERN.to_owned(),
            format: ImageFormat::default(),
            quality: 90,
        }
    }
}

impl Default for HotkeySettings {
    fn default() -> Self {
        Self {
            capture_region: "PrintScreen".to_owned(),
            capture_fullscreen: "Ctrl+PrintScreen".to_owned(),
            capture_active_window: "Alt+PrintScreen".to_owned(),
        }
    }
}

impl Default for AfterCaptureSettings {
    fn default() -> Self {
        Self {
            copy_to_clipboard: true,
            save_to_disk: true,
            open_preview: true,
            upload: false,
        }
    }
}

impl Default for BehaviorSettings {
    fn default() -> Self {
        Self {
            start_with_system: false,
            minimize_to_tray: false,
            notifications: true,
        }
    }
}

impl Settings {
    pub fn validate(&self) -> AppResult<()> {
        self.general.validate()?;
        self.hotkeys.validate()
    }
}

impl GeneralSettings {
    fn validate(&self) -> AppResult<()> {
        if !Path::new(&self.save_directory).is_absolute() {
            return Err(AppError::invalid(
                "general.saveDirectory",
                "Choose a folder",
            ));
        }
        validate_filename_pattern(&self.filename_pattern)?;
        if !(1..=100).contains(&self.quality) {
            return Err(AppError::invalid(
                "general.quality",
                "Quality must be between 1 and 100",
            ));
        }
        Ok(())
    }
}

impl HotkeySettings {
    fn validate(&self) -> AppResult<()> {
        let fields = [
            ("hotkeys.captureRegion", &self.capture_region),
            ("hotkeys.captureFullscreen", &self.capture_fullscreen),
            ("hotkeys.captureActiveWindow", &self.capture_active_window),
        ];
        let mut seen: Vec<String> = Vec::with_capacity(fields.len());
        for (field, value) in fields {
            let normalized = normalize_accelerator(field, value)?;
            if seen.contains(&normalized) {
                return Err(AppError::invalid(
                    field,
                    "This shortcut is already used by another capture hotkey",
                ));
            }
            seen.push(normalized);
        }
        Ok(())
    }
}

fn validate_filename_pattern(pattern: &str) -> AppResult<()> {
    const FIELD: &str = "general.filenamePattern";
    let pattern = pattern.trim();
    if pattern.is_empty() {
        return Err(AppError::invalid(FIELD, "Enter a filename pattern"));
    }
    if pattern.chars().count() > MAX_FILENAME_PATTERN_LEN {
        return Err(AppError::invalid(
            FIELD,
            format!("Use at most {MAX_FILENAME_PATTERN_LEN} characters"),
        ));
    }
    if has_unsafe_name_chars(pattern) {
        return Err(AppError::invalid(
            FIELD,
            "The pattern contains characters that are not allowed in file names",
        ));
    }

    let unmatched = || AppError::invalid(FIELD, "Check the braces in the pattern");
    let mut in_token = false;
    let mut name = String::new();
    for ch in pattern.chars() {
        match ch {
            '{' if in_token => return Err(unmatched()),
            '{' => in_token = true,
            '}' if !in_token => return Err(unmatched()),
            '}' => {
                if !FILENAME_TOKENS.contains(&name.as_str()) {
                    return Err(AppError::invalid(
                        FIELD,
                        format!("Unknown token {{{name}}}. Use {{date}}, {{time}} or {{n}}"),
                    ));
                }
                in_token = false;
                name.clear();
            }
            _ if in_token => name.push(ch),
            _ => {}
        }
    }
    if in_token {
        return Err(unmatched());
    }
    Ok(())
}

fn normalize_accelerator(field: &str, value: &str) -> AppResult<String> {
    let invalid = || {
        AppError::invalid(
            field,
            "Use optional Ctrl, Alt, Shift or Super modifiers followed by one key",
        )
    };
    let parts: Vec<&str> = value.split('+').collect();
    let (key, modifiers) = parts.split_last().ok_or_else(invalid)?;
    if key.is_empty() || !key.chars().all(|c| c.is_ascii_alphanumeric()) || MODIFIERS.contains(key)
    {
        return Err(invalid());
    }

    let mut used: Vec<&str> = Vec::with_capacity(modifiers.len() + 1);
    for modifier in modifiers {
        if !MODIFIERS.contains(modifier) || used.contains(modifier) {
            return Err(invalid());
        }
        used.push(*modifier);
    }
    let standalone_ok = key.eq_ignore_ascii_case("PrintScreen") || is_function_key(key);
    if used.is_empty() && !standalone_ok {
        return Err(AppError::invalid(
            field,
            "Add a modifier such as Ctrl, Alt or Shift",
        ));
    }
    used.sort_unstable();
    used.push(*key);
    Ok(used.join("+").to_ascii_uppercase())
}

fn is_function_key(key: &str) -> bool {
    let mut chars = key.chars();
    chars.next().is_some_and(|c| c.eq_ignore_ascii_case(&'F'))
        && (1..=2).contains(&chars.as_str().len())
        && chars.all(|c| c.is_ascii_digit())
}

pub fn settings_path(app: &AppHandle) -> AppResult<PathBuf> {
    let dir = app.path().app_config_dir().map_err(AppError::platform)?;
    Ok(dir.join(SETTINGS_FILE))
}

pub fn defaults(app: &AppHandle) -> AppResult<Settings> {
    let pictures = app.path().picture_dir().map_err(AppError::platform)?;
    Ok(Settings {
        general: GeneralSettings {
            save_directory: pictures
                .join(CAPTURES_FOLDER)
                .to_string_lossy()
                .into_owned(),
            ..GeneralSettings::default()
        },
        ..Settings::default()
    })
}

pub fn load(app: &AppHandle) -> AppResult<Settings> {
    let path = settings_path(app)?;
    let mut settings = match fs::read(&path) {
        Ok(bytes) => match serde_json::from_slice::<Settings>(&bytes) {
            Ok(settings) => settings,
            Err(_) => {
                let _ = fs::rename(&path, path.with_extension("json.bak"));
                defaults(app)?
            }
        },
        Err(err) if err.kind() == io::ErrorKind::NotFound => defaults(app)?,
        Err(err) => return Err(AppError::io("Could not read settings", err)),
    };
    if settings.general.save_directory.trim().is_empty() {
        settings.general.save_directory = defaults(app)?.general.save_directory;
    }
    Ok(settings)
}

pub fn update(app: &AppHandle, lock: &Mutex<()>, next: Settings) -> AppResult<Settings> {
    next.validate()?;
    let _guard = lock.lock().map_err(AppError::platform)?;

    let save_dir = PathBuf::from(&next.general.save_directory);
    fs::create_dir_all(&save_dir).map_err(|err| {
        AppError::invalid(
            "general.saveDirectory",
            format!("Cannot use this folder: {err}"),
        )
    })?;

    platform::sync_autostart(app, next.behavior.start_with_system)?;
    write(app, &next)?;
    platform::allow_asset_dirs(app, &save_dir)?;
    Ok(next)
}

fn write(app: &AppHandle, settings: &Settings) -> AppResult<()> {
    let path = settings_path(app)?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)
            .map_err(|err| AppError::io("Could not create the settings folder", err))?;
    }
    let bytes = serde_json::to_vec_pretty(settings)
        .map_err(|err| AppError::io("Could not encode settings", io::Error::other(err)))?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, bytes).map_err(|err| AppError::io("Could not write settings", err))?;
    fs::rename(&tmp, &path).map_err(|err| AppError::io("Could not save settings", err))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_hotkeys_are_valid() {
        assert!(HotkeySettings::default().validate().is_ok());
    }

    #[test]
    fn duplicate_hotkeys_are_rejected_with_field() {
        let hotkeys = HotkeySettings {
            capture_fullscreen: "PrintScreen".to_owned(),
            ..HotkeySettings::default()
        };
        match hotkeys.validate() {
            Err(AppError::Invalid { field, .. }) => {
                assert_eq!(field.as_deref(), Some("hotkeys.captureFullscreen"));
            }
            other => panic!("expected invalid field error, got {other:?}"),
        }
    }

    #[test]
    fn accelerator_modifier_order_does_not_create_false_conflicts() {
        let a = normalize_accelerator("f", "Ctrl+Shift+S").unwrap();
        let b = normalize_accelerator("f", "Shift+Ctrl+s").unwrap();
        assert_eq!(a, b);
    }

    #[test]
    fn invalid_accelerators_are_rejected() {
        for value in [
            "",
            "Ctrl+",
            "Foo+S",
            "Ctrl+Ctrl+S",
            "Ctrl",
            "Ctrl+S-x",
            "A",
            "5",
        ] {
            assert!(
                normalize_accelerator("f", value).is_err(),
                "{value} should fail"
            );
        }
    }

    #[test]
    fn bare_print_screen_and_function_keys_are_allowed() {
        for value in ["PrintScreen", "F5", "F12"] {
            assert!(
                normalize_accelerator("f", value).is_ok(),
                "{value} should pass"
            );
        }
    }

    #[test]
    fn filename_pattern_accepts_known_tokens() {
        assert!(validate_filename_pattern("shelfie-{date}-{time}-{n}").is_ok());
        assert!(validate_filename_pattern(DEFAULT_FILENAME_PATTERN).is_ok());
    }

    #[test]
    fn filename_pattern_rejects_bad_input() {
        for value in [
            "", "   ", "a{foo}", "a{date", "a}b", "a/b", "a:b", "{{date}}",
        ] {
            assert!(
                validate_filename_pattern(value).is_err(),
                "{value} should fail"
            );
        }
    }

    #[test]
    fn quality_must_be_in_range() {
        let mut general = GeneralSettings {
            save_directory: "/tmp/shelfie".to_owned(),
            ..GeneralSettings::default()
        };
        assert!(general.validate().is_ok());
        general.quality = 0;
        assert!(general.validate().is_err());
        general.quality = 101;
        assert!(general.validate().is_err());
    }

    #[test]
    fn save_directory_must_be_absolute() {
        let general = GeneralSettings {
            save_directory: "relative/path".to_owned(),
            ..GeneralSettings::default()
        };
        assert!(general.validate().is_err());
    }
}
