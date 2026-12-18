import type { CaptureSummary } from "../../api/types";
import { formatBytes, formatDate, formatDimensions } from "../../lib/format";

interface CaptureListProps {
  items: CaptureSummary[];
  selectedId: string | null;
  onOpen: (id: string) => void;
}

export function CaptureList({ items, selectedId, onOpen }: CaptureListProps) {
  const tabbableId = selectedId ?? items[0]?.id;
  return (
    <div className="capture-list">
      <div className="capture-row capture-row--head" aria-hidden="true">
        <span>Name</span>
        <span>Date</span>
        <span>Dimensions</span>
        <span className="capture-row__num">Size</span>
      </div>
      <div role="listbox" aria-label="Captures">
        {items.map((item) => (
          <div
            key={item.id}
            role="option"
            aria-selected={item.id === selectedId}
            aria-label={item.id}
            data-capture-id={item.id}
            tabIndex={item.id === tabbableId ? 0 : -1}
            className="capture-row"
            onClick={() => onOpen(item.id)}
          >
            <span className="truncate" title={item.id}>
              {item.id}
            </span>
            <span className="muted truncate">{formatDate(item.modifiedMs)}</span>
            <span className="muted truncate">{formatDimensions(item.width, item.height)}</span>
            <span className="capture-row__num muted">{formatBytes(item.sizeBytes)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
