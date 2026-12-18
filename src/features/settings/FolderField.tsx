import { useState } from "react";
import { settingsApi } from "../../api/settings";
import { toApiError } from "../../api/errors";
import { Icon } from "../../components/ui/Icon";

interface FolderFieldProps {
  id: string;
  value: string;
  invalid: boolean;
  describedBy: string;
  onChange: (path: string) => void;
}

export function FolderField({ id, value, invalid, describedBy, onChange }: FolderFieldProps) {
  const [pickError, setPickError] = useState<string | null>(null);

  async function browse() {
    setPickError(null);
    try {
      const picked = await settingsApi.pickSaveDirectory();
      if (picked) {
        onChange(picked);
      }
    } catch (error) {
      setPickError(toApiError(error).message);
    }
  }

  return (
    <>
      <div className="folder-field">
        <input
          id={id}
          className="input"
          value={value}
          readOnly
          aria-invalid={invalid}
          aria-describedby={describedBy}
          title={value}
        />
        <button type="button" className="btn" onClick={browse}>
          <Icon name="folder" />
          Browse…
        </button>
      </div>
      {pickError ? (
        <p className="field-error" role="alert">
          {pickError}
        </p>
      ) : null}
    </>
  );
}
