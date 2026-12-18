import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { capturesApi } from "../../api/captures";
import { toApiError } from "../../api/errors";
import type { CaptureSummary } from "../../api/types";

interface CaptureRenameFormProps {
  id: string;
  onCancel: () => void;
  onRenamed: (capture: CaptureSummary) => void;
}

export function CaptureRenameForm({ id, onCancel, onRenamed }: CaptureRenameFormProps) {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const dot = id.lastIndexOf(".");
    input.focus();
    input.setSelectionRange(0, dot > 0 ? dot : id.length);
  }, [id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onRenamed(await capturesApi.rename(id, value));
    } catch (err) {
      setError(toApiError(err).message);
      setBusy(false);
    }
  }

  return (
    <form className="rename-form" onSubmit={submit}>
      <label htmlFor={inputId} className="muted">
        New name
      </label>
      <div className="rename-form__row">
        <input
          ref={inputRef}
          id={inputId}
          className="input"
          value={value}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setValue(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onCancel();
            }
          }}
        />
      </div>
      <div className="rename-form__row">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          Save
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
