import { Toggle } from "../../components/ui/Toggle";
import { SettingRow } from "./SettingRow";
import { SettingsSection, type SectionProps } from "./SettingsSection";
import type { AfterCaptureSettings } from "../../api/types";

const TOGGLES: {
  key: keyof AfterCaptureSettings;
  label: string;
  description: string;
  badge?: string;
}[] = [
  {
    key: "copyToClipboard",
    label: "Copy to clipboard",
    description: "Put the image on the clipboard.",
  },
  {
    key: "saveToDisk",
    label: "Save to disk",
    description: "Write the capture to the save directory.",
    badge: "Not active yet",
  },
  {
    key: "openPreview",
    label: "Open preview",
    description: "Show the capture in the Captures page.",
  },
  {
    key: "upload",
    label: "Upload",
    description: "Upload the capture after it is taken.",
    badge: "Coming soon",
  },
];

export function AfterCaptureSection({ settings, patch }: SectionProps) {
  return (
    <SettingsSection title="After capture" description="What happens when a capture is taken.">
      {TOGGLES.map((toggle) => {
        const id = `after-${toggle.key}`;
        return (
          <SettingRow
            key={toggle.key}
            controlId={id}
            label={toggle.label}
            description={toggle.description}
            badge={toggle.badge}
          >
            <Toggle
              id={id}
              label={toggle.label}
              checked={settings.afterCapture[toggle.key]}
              onChange={(checked) => patch("afterCapture", { [toggle.key]: checked })}
            />
          </SettingRow>
        );
      })}
    </SettingsSection>
  );
}
