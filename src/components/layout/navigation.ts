import type { IconName } from "../ui/Icon";

export type Page = "captures" | "settings";

export interface NavEntry {
  page: Page;
  label: string;
  icon: IconName;
}

export const NAV_ENTRIES: NavEntry[] = [
  { page: "captures", label: "Captures", icon: "captures" },
  { page: "settings", label: "Settings", icon: "settings" },
];
