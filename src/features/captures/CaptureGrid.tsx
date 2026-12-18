import type { RefObject } from "react";
import type { CaptureSummary } from "../../api/types";
import { formatBytes, formatDimensions } from "../../lib/format";
import { CaptureThumb } from "./CaptureThumb";

interface CaptureViewProps {
  items: CaptureSummary[];
  selectedId: string | null;
  onOpen: (id: string) => void;
}

interface CaptureGridProps extends CaptureViewProps {
  gridRef: RefObject<HTMLDivElement | null>;
}

export function CaptureGrid({ items, selectedId, onOpen, gridRef }: CaptureGridProps) {
  const tabbableId = selectedId ?? items[0]?.id;
  return (
    <div ref={gridRef} className="capture-grid" role="listbox" aria-label="Captures">
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <div
            key={item.id}
            role="option"
            aria-selected={selected}
            aria-label={item.id}
            data-capture-id={item.id}
            tabIndex={item.id === tabbableId ? 0 : -1}
            className="capture-card"
            onClick={() => onOpen(item.id)}
          >
            <CaptureThumb id={item.id} />
            <div className="capture-card__meta">
              <span className="truncate" title={item.id}>
                {item.id}
              </span>
              <span className="muted truncate">
                {formatDimensions(item.width, item.height)} · {formatBytes(item.sizeBytes)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
