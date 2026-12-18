import { useState } from "react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { AfterCaptureSection } from "../features/settings/AfterCaptureSection";
import { BehaviorSection } from "../features/settings/BehaviorSection";
import { GeneralSection } from "../features/settings/GeneralSection";
import { HotkeysSection } from "../features/settings/HotkeysSection";
import { useSettings, type SaveStatus } from "../features/settings/useSettings";

function statusText(status: SaveStatus, hasErrors: boolean, saveError: string | null): string {
  if (hasErrors) {
    return "Fix the highlighted fields to save";
  }
  switch (status) {
    case "loading":
      return "Loading…";
    case "saving":
      return "Saving…";
    case "error":
      return `Couldn’t save: ${saveError ?? "unknown error"}`;
    case "saved":
      return "All changes saved";
  }
}

export function SettingsPage() {
  const { settings, loadError, errors, hasErrors, status, saveError, patch, reset } = useSettings();
  const [confirmReset, setConfirmReset] = useState(false);

  if (loadError) {
    return (
      <div className="settings">
        <header className="page-header">
          <h1 className="page-title">Settings</h1>
        </header>
        <div className="banner banner--error" role="alert">
          {loadError}
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="settings">
        <header className="page-header">
          <h1 className="page-title">Settings</h1>
        </header>
        <div className="settings__scroll">
          <p className="muted">Loading settings…</p>
        </div>
      </div>
    );
  }

  const sectionProps = { settings, errors, patch };
  const text = statusText(status, hasErrors, saveError);

  return (
    <div className="settings">
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
        <div className="settings__actions">
          <span
            className="settings__status"
            role="status"
            aria-live="polite"
            data-tone={status === "error" || hasErrors ? "error" : undefined}
          >
            {text}
          </span>
          <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
            Reset to defaults
          </button>
        </div>
      </header>

      <div className="settings__scroll">
        <div className="settings__inner">
          <p className="settings__notice muted">
            Captures are taken from the Captures page for now. Hotkeys are saved but not active
            yet. Copy to clipboard and open preview apply after each capture.
          </p>
          <GeneralSection {...sectionProps} />
          <HotkeysSection {...sectionProps} />
          <AfterCaptureSection {...sectionProps} />
          <BehaviorSection {...sectionProps} />
        </div>
      </div>

      {confirmReset ? (
        <ConfirmDialog
          title="Reset all settings?"
          description="Every setting goes back to its default value."
          confirmLabel="Reset"
          onConfirm={() => {
            setConfirmReset(false);
            void reset();
          }}
          onCancel={() => setConfirmReset(false)}
        />
      ) : null}
    </div>
  );
}
