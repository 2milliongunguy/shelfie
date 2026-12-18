import { useState, type KeyboardEvent } from "react";
import { acceleratorFromKeyboardEvent, formatAccelerator } from "./hotkeys";
import { validateAccelerator } from "./validation";

interface HotkeyInputProps {
  id: string;
  label: string;
  value: string;
  invalid: boolean;
  describedBy: string;
  onChange: (value: string) => void;
}

export function HotkeyInput({ id, label, value, invalid, describedBy, onChange }: HotkeyInputProps) {
  const [recording, setRecording] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!recording) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      setRecording(false);
      setRejected(null);
      return;
    }
    const candidate = acceleratorFromKeyboardEvent(event.nativeEvent);
    if (candidate === null) {
      return;
    }
    const problem = validateAccelerator(candidate);
    if (problem) {
      setRejected(problem);
      return;
    }
    onChange(candidate);
    setRecording(false);
    setRejected(null);
  }

  return (
    <button
      id={id}
      type="button"
      className="hotkey-input"
      data-recording={recording}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      onClick={() => setRecording((active) => !active)}
      onBlur={() => {
        setRecording(false);
        setRejected(null);
      }}
      onKeyDown={handleKeyDown}
    >
      {recording ? (
        <span>{rejected ?? "Press the new shortcut…"}</span>
      ) : (
        <span>
          {formatAccelerator(value).map((part, index, parts) => (
            <span key={`${part}-${index}`}>
              <kbd className="kbd">{part}</kbd>
              {index < parts.length - 1 ? " + " : null}
            </span>
          ))}
        </span>
      )}
      <span className="muted">{recording ? "Esc to cancel" : `Record ${label.toLowerCase()}`}</span>
    </button>
  );
}
