# Changelog

All notable changes to Shelfie are documented in this file.

## [0.1.0] - 2026-12-18

First public preview of Shelfie, a compact, utilitarian screenshot manager. Dark theme by default. Linux only.

### Captures
- Browse captures in a grid with lazily loaded thumbnails, or in a list with name, date, dimensions, and size. The chosen view is remembered.
- Search by file name. Press Esc in the search box to clear it.
- Sort by date, name, or size, in either direction.
- Preview panel shows the image and its details: type, dimensions, size, modified date, and location.
- Preview actions: copy to clipboard, open, show in folder, rename (the file extension is kept), and delete (asks for confirmation).
- Expanded preview: click the image or the expand button to view it full-screen. Close with Esc, the close button, or a click on the backdrop.
- Keyboard: arrow keys to move between captures, Enter to open, Delete to remove, Esc to close the preview.
- Empty and no-match states explain what to do next.

### Capture
- Capture screen takes a full-screen screenshot.
- Capture area opens the desktop's screenshot picker.
- Both use the `xdg-desktop-portal` Screenshot API, so they work on Wayland. The Shelfie window is hidden while the capture is taken.
- Captures are saved to the save folder using the filename pattern, in PNG, JPG, or WebP.
- After each capture, the image can be copied to the clipboard and its preview opened, depending on settings.

### Settings
- General: save folder (with a folder picker), filename pattern with `{date}`, `{time}`, and `{n}` tokens and a live example, image format, and JPG quality.
- Hotkeys: press keys to record the capture shortcuts. Duplicates and shortcuts without a modifier are rejected.
- After capture: copy to clipboard and open preview.
- Behavior: start with the system.
- Changes save automatically, with inline validation errors. Reset to defaults is available.

### Platform
- Built with Tauri 2, React 19, and Rust.
- Settings are stored in `~/.config/com.tiagodevs.shelfie/settings.json`. Thumbnails are cached in `~/.cache/com.tiagodevs.shelfie/thumbs`. Captures go to `~/Pictures/shelfie` by default.

### Known issues
- Hotkeys are not active. Their settings are saved, but global shortcut registration is not implemented yet. Use the capture buttons.
- Save to disk is labeled "Not active yet." Captures are always saved.
- Not yet implemented: upload, system tray, and notifications.
- Capture area relies on the desktop's picker to offer windows. Shelfie has no separate active-window mode.
- WebP output is always lossless, so the quality setting only applies to JPG.
- File name dates use UTC.
- Delete is permanent. Files do not go to the trash.
- Not yet verified end to end on a real desktop. Builds and automated checks pass, but capture has not been run on a live session.
- Linux bundles are unsigned, so some systems will show a warning on first launch.
