import type { ReactNode } from "react";

export function settingIds(controlId: string) {
  return {
    description: `${controlId}-description`,
    error: `${controlId}-error`,
    describedBy: `${controlId}-description ${controlId}-error`,
  };
}

interface SettingRowProps {
  controlId: string;
  label: string;
  description?: string;
  error?: string;
  badge?: string;
  children: ReactNode;
}

export function SettingRow({ controlId, label, description, error, badge, children }: SettingRowProps) {
  const ids = settingIds(controlId);
  return (
    <div className="setting-row">
      <div>
        <label className="setting-row__label" htmlFor={controlId}>
          {label}
          {badge ? <span className="badge">{badge}</span> : null}
        </label>
        {description ? (
          <p id={ids.description} className="setting-row__description">
            {description}
          </p>
        ) : null}
      </div>
      <div className="setting-row__control">
        {children}
        <p id={ids.error} className="field-error">
          {error}
        </p>
      </div>
    </div>
  );
}
