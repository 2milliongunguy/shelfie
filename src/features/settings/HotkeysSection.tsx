import type { HotkeySettings } from "../../api/types";
import { HotkeyInput } from "./HotkeyInput";
import { SettingRow, settingIds } from "./SettingRow";
import { SettingsSection, type SectionProps } from "./SettingsSection";

const HOTKEYS: {
  key: keyof HotkeySettings;
  field: string;
  label: string;
  description: string;
}[] = [
  {
    key: "captureRegion",
    field: "hotkeys.captureRegion",
    label: "Capture region",
    description: "Select an area of the screen.",
  },
  {
    key: "captureFullscreen",
    field: "hotkeys.captureFullscreen",
    label: "Capture fullscreen",
    description: "Capture the whole screen.",
  },
  {
    key: "captureActiveWindow",
    field: "hotkeys.captureActiveWindow",
    label: "Capture active window",
    description: "Capture the window that has focus.",
  },
];

export function HotkeysSection({ settings, errors, patch }: SectionProps) {
  return (
    <SettingsSection
      title="Hotkeys"
      description="Click a shortcut, then press the new keys. Each shortcut must be unique."
    >
      {HOTKEYS.map((hotkey) => {
        const id = `hotkey-${hotkey.key}`;
        const error = errors[hotkey.field];
        return (
          <SettingRow
            key={hotkey.key}
            controlId={id}
            label={hotkey.label}
            description={hotkey.description}
            error={error}
          >
            <HotkeyInput
              id={id}
              label={hotkey.label}
              value={settings.hotkeys[hotkey.key]}
              invalid={Boolean(error)}
              describedBy={settingIds(id).describedBy}
              onChange={(value) => patch("hotkeys", { [hotkey.key]: value })}
            />
          </SettingRow>
        );
      })}
    </SettingsSection>
  );
}
