import { invoke } from "@tauri-apps/api/core";
import { toApiError } from "./errors";
import type {
  CaptureMode,
  CapturePage,
  CaptureQuery,
  CaptureSummary,
  Settings,
} from "./types";

interface CommandMap {
  get_settings: { args: undefined; result: Settings };
  update_settings: { args: { settings: Settings }; result: Settings };
  reset_settings: { args: undefined; result: Settings };
  pick_save_directory: { args: undefined; result: string | null };
  list_captures: { args: { query: CaptureQuery }; result: CapturePage };
  get_thumbnail: { args: { id: string }; result: string };
  rename_capture: { args: { id: string; newName: string }; result: CaptureSummary };
  delete_capture: { args: { id: string }; result: void };
  reveal_capture: { args: { id: string }; result: void };
  open_capture: { args: { id: string }; result: void };
  copy_capture_to_clipboard: { args: { id: string }; result: void };
  take_capture: { args: { mode: CaptureMode }; result: CaptureSummary };
}

export type CommandName = keyof CommandMap;

export async function call<K extends CommandName>(
  command: K,
  args?: CommandMap[K]["args"],
): Promise<CommandMap[K]["result"]> {
  try {
    return await invoke<CommandMap[K]["result"]>(command, args);
  } catch (error) {
    throw toApiError(error);
  }
}
