import type { ImageFormat, Settings } from "../../api/types";

export type FieldErrors = Record<string, string>;

const FILENAME_TOKENS = ["date", "time", "n"];
const MAX_PATTERN_LENGTH = 100;
const UNSAFE_FILENAME_CHARS = /[<>:"/\\|?*\u0000-\u001f\u007f]/;
const KEY_PATTERN = /^[A-Za-z0-9]+$/;
const FUNCTION_KEY_PATTERN = /^F\d{1,2}$/i;
const MODIFIERS = ["Ctrl", "Alt", "Shift", "Super", "CmdOrCtrl"];
const ACCELERATOR_MESSAGE = "Use optional Ctrl, Alt, Shift or Super modifiers followed by one key";
const MODIFIER_REQUIRED_MESSAGE = "Add a modifier such as Ctrl, Alt or Shift";
const BRACE_MESSAGE = "Check the braces in the pattern";

export function validateFilenamePattern(raw: string): string | null {
  const pattern = raw.trim();
  if (pattern === "") {
    return "Enter a filename pattern";
  }
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return `Use at most ${MAX_PATTERN_LENGTH} characters`;
  }
  if (UNSAFE_FILENAME_CHARS.test(pattern)) {
    return "The pattern contains characters that are not allowed in file names";
  }

  let inToken = false;
  let name = "";
  for (const ch of pattern) {
    if (ch === "{") {
      if (inToken) {
        return BRACE_MESSAGE;
      }
      inToken = true;
      name = "";
    } else if (ch === "}") {
      if (!inToken) {
        return BRACE_MESSAGE;
      }
      if (!FILENAME_TOKENS.includes(name)) {
        return `Unknown token {${name}}. Use {date}, {time} or {n}`;
      }
      inToken = false;
    } else if (inToken) {
      name += ch;
    }
  }
  return inToken ? BRACE_MESSAGE : null;
}

export function validateAccelerator(value: string): string | null {
  const parts = value.split("+");
  const key = parts[parts.length - 1];
  const modifiers = parts.slice(0, -1);
  if (key === "" || !KEY_PATTERN.test(key) || MODIFIERS.includes(key)) {
    return ACCELERATOR_MESSAGE;
  }
  const seen = new Set<string>();
  for (const modifier of modifiers) {
    if (!MODIFIERS.includes(modifier) || seen.has(modifier)) {
      return ACCELERATOR_MESSAGE;
    }
    seen.add(modifier);
  }
  const standaloneOk = key.toLowerCase() === "printscreen" || FUNCTION_KEY_PATTERN.test(key);
  if (modifiers.length === 0 && !standaloneOk) {
    return MODIFIER_REQUIRED_MESSAGE;
  }
  return null;
}

/** Same normalization as the backend, so "Shift+Ctrl+S" and "Ctrl+Shift+S" count as one shortcut. */
export function normalizeAccelerator(value: string): string {
  const parts = value.split("+");
  const key = parts.pop() ?? "";
  return [...parts.sort(), key].join("+").toUpperCase();
}

export function validateSettings(settings: Settings): FieldErrors {
  const errors: FieldErrors = {};
  const { general, hotkeys } = settings;

  if (general.saveDirectory.trim() === "") {
    errors["general.saveDirectory"] = "Choose a folder";
  }
  const pattern = validateFilenamePattern(general.filenamePattern);
  if (pattern) {
    errors["general.filenamePattern"] = pattern;
  }
  if (!Number.isInteger(general.quality) || general.quality < 1 || general.quality > 100) {
    errors["general.quality"] = "Quality must be between 1 and 100";
  }

  const seen = new Map<string, string>();
  const fields: [string, string][] = [
    ["hotkeys.captureRegion", hotkeys.captureRegion],
    ["hotkeys.captureFullscreen", hotkeys.captureFullscreen],
    ["hotkeys.captureActiveWindow", hotkeys.captureActiveWindow],
  ];
  for (const [field, value] of fields) {
    const invalid = validateAccelerator(value);
    if (invalid) {
      errors[field] = invalid;
      continue;
    }
    const normalized = normalizeAccelerator(value);
    if (seen.has(normalized)) {
      errors[field] = "This shortcut is already used by another capture hotkey";
    } else {
      seen.set(normalized, field);
    }
  }
  return errors;
}

const FORMAT_EXTENSIONS: Record<ImageFormat, string> = { png: "png", jpg: "jpg", webp: "webp" };

/** Example output for the filename pattern. Dates and times are UTC, matching the backend. */
export function previewFilename(pattern: string, format: ImageFormat, now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
  const time = `${pad(now.getUTCHours())}-${pad(now.getUTCMinutes())}-${pad(now.getUTCSeconds())}`;
  const stem = pattern.trim().replace(/\{date\}/g, date).replace(/\{time\}/g, time).replace(/\{n\}/g, "1");
  return `${stem}.${FORMAT_EXTENSIONS[format]}`;
}
