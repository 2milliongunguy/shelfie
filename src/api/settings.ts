import { call } from "./invoke";
import type { Settings } from "./types";

export const settingsApi = {
  get: () => call("get_settings"),
  update: (settings: Settings) => call("update_settings", { settings }),
  reset: () => call("reset_settings"),
  pickSaveDirectory: () => call("pick_save_directory"),
};
