import { Toggle } from "../../components/ui/Toggle";
import { SettingRow } from "./SettingRow";
import { SettingsSection, type SectionProps } from "./SettingsSection";

export function BehaviorSection({ settings, patch }: SectionProps) {
  const { behavior } = settings;
  return (
    <SettingsSection title="Behavior" description="How shelfie runs in the background.">
      <SettingRow
        controlId="behavior-start-with-system"
        label="Start with system"
        description="Launch shelfie when you sign in."
      >
        <Toggle
          id="behavior-start-with-system"
          label="Start with system"
          checked={behavior.startWithSystem}
          onChange={(startWithSystem) => patch("behavior", { startWithSystem })}
        />
      </SettingRow>
      <SettingRow
        controlId="behavior-minimize-to-tray"
        label="Minimize to tray"
        description="Keep shelfie in the system tray when the window is closed."
        badge="Not active yet"
      >
        <Toggle
          id="behavior-minimize-to-tray"
          label="Minimize to tray"
          checked={behavior.minimizeToTray}
          onChange={(minimizeToTray) => patch("behavior", { minimizeToTray })}
        />
      </SettingRow>
      <SettingRow
        controlId="behavior-notifications"
        label="Notifications"
        description="Show a notification after each capture."
        badge="Not active yet"
      >
        <Toggle
          id="behavior-notifications"
          label="Notifications"
          checked={behavior.notifications}
          onChange={(notifications) => patch("behavior", { notifications })}
        />
      </SettingRow>
    </SettingsSection>
  );
}
