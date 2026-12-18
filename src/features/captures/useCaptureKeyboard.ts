import { useEffect } from "react";

interface CaptureKeyboardOptions {
  enabled: boolean;
  ids: string[];
  selectedId: string | null;
  columns: () => number;
  previewOpen: boolean;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
  onNearEnd: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

function focusCapture(id: string) {
  document
    .querySelector<HTMLElement>(`[data-capture-id="${CSS.escape(id)}"]`)
    ?.focus();
}

export function useCaptureKeyboard({
  enabled,
  ids,
  selectedId,
  columns,
  previewOpen,
  onSelect,
  onOpen,
  onClose,
  onDelete,
  onNearEnd,
}: CaptureKeyboardOptions) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const move = (delta: number) => {
      if (ids.length === 0) {
        return;
      }
      const current = selectedId === null ? -1 : ids.indexOf(selectedId);
      if (current === -1) {
        onSelect(ids[0]);
        focusCapture(ids[0]);
        return;
      }
      const next = current + delta;
      if (next >= ids.length) {
        onNearEnd();
      }
      const clamped = Math.min(Math.max(next, 0), ids.length - 1);
      onSelect(ids[clamped]);
      focusCapture(ids[clamped]);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }
      switch (event.key) {
        case "ArrowRight":
          event.preventDefault();
          move(1);
          break;
        case "ArrowLeft":
          event.preventDefault();
          move(-1);
          break;
        case "ArrowDown":
          event.preventDefault();
          move(columns());
          break;
        case "ArrowUp":
          event.preventDefault();
          move(-columns());
          break;
        case "Enter":
          if (selectedId && !(event.target instanceof HTMLButtonElement)) {
            event.preventDefault();
            onOpen(selectedId);
          }
          break;
        case "Delete":
          if (selectedId) {
            event.preventDefault();
            onDelete(selectedId);
          }
          break;
        case "Escape":
          if (previewOpen) {
            event.preventDefault();
            onClose();
          }
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, ids, selectedId, columns, previewOpen, onSelect, onOpen, onClose, onDelete, onNearEnd]);
}
