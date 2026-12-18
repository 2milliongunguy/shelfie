import { useId, type ReactNode } from "react";
import type { Settings } from "../../api/types";
import type { FieldErrors } from "./validation";
import type { PatchSettings } from "./useSettings";

export interface SectionProps {
  settings: Settings;
  errors: FieldErrors;
  patch: PatchSettings;
}

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const headingId = useId();
  return (
    <section className="settings-section" aria-labelledby={headingId}>
      <header className="settings-section__header">
        <h2 id={headingId} className="settings-section__title">
          {title}
        </h2>
        {description ? <p className="settings-section__description">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}
