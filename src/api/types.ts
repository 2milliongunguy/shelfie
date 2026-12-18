export type ImageFormat = "png" | "jpg" | "webp";

export interface GeneralSettings {
  saveDirectory: string;
  filenamePattern: string;
  format: ImageFormat;
  quality: number;
}

export interface HotkeySettings {
  captureRegion: string;
  captureFullscreen: string;
  captureActiveWindow: string;
}

export interface AfterCaptureSettings {
  copyToClipboard: boolean;
  saveToDisk: boolean;
  openPreview: boolean;
  upload: boolean;
}

export interface BehaviorSettings {
  startWithSystem: boolean;
  minimizeToTray: boolean;
  notifications: boolean;
}

export interface Settings {
  general: GeneralSettings;
  hotkeys: HotkeySettings;
  afterCapture: AfterCaptureSettings;
  behavior: BehaviorSettings;
}

export type CaptureMode = "fullscreen" | "interactive";

export type CaptureSort = "date" | "name" | "size";
export type SortOrder = "asc" | "desc";

export interface CaptureQuery {
  search?: string;
  sort?: CaptureSort;
  order?: SortOrder;
  offset?: number;
  limit?: number;
}

export interface CaptureSummary {
  id: string;
  path: string;
  sizeBytes: number;
  modifiedMs: number | null;
  width: number | null;
  height: number | null;
}

export interface CapturePage {
  items: CaptureSummary[];
  total: number;
}

export type AppErrorPayload =
  | { kind: "invalid"; field: string | null; message: string }
  | { kind: "notFound"; message: string }
  | { kind: "conflict"; message: string }
  | { kind: "io"; message: string }
  | { kind: "platform"; message: string };
