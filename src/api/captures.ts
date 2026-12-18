import { convertFileSrc } from "@tauri-apps/api/core";
import { call } from "./invoke";
import type { CaptureMode, CaptureQuery } from "./types";

const thumbnailUrls = new Map<string, Promise<string>>();

function forgetThumbnail(id: string) {
  thumbnailUrls.delete(id);
}

export const capturesApi = {
  list: (query: CaptureQuery) => call("list_captures", { query }),

  take: (mode: CaptureMode) => call("take_capture", { mode }),

  thumbnailUrl(id: string): Promise<string> {
    let url = thumbnailUrls.get(id);
    if (!url) {
      url = call("get_thumbnail", { id }).then((path) => convertFileSrc(path));
      url.catch(() => thumbnailUrls.delete(id));
      thumbnailUrls.set(id, url);
    }
    return url;
  },

  fileUrl: (path: string) => convertFileSrc(path),

  async rename(id: string, newName: string) {
    const summary = await call("rename_capture", { id, newName });
    forgetThumbnail(id);
    return summary;
  },

  async remove(id: string) {
    await call("delete_capture", { id });
    forgetThumbnail(id);
  },

  reveal: (id: string) => call("reveal_capture", { id }),
  open: (id: string) => call("open_capture", { id }),
  copyToClipboard: (id: string) => call("copy_capture_to_clipboard", { id }),
};
