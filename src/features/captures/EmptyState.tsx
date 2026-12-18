import { Icon } from "../../components/ui/Icon";

export function CaptureEmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <Icon name="captures" size={32} />
      </div>
      <p className="empty-state__title">No captures yet</p>
      <p className="empty-state__text">
        Use Capture screen or Capture area above. Your captures will appear here.
      </p>
    </div>
  );
}

interface NoMatchesProps {
  search: string;
  onClear: () => void;
}

export function CaptureNoMatches({ search, onClear }: NoMatchesProps) {
  return (
    <div className="empty-state">
      <p className="empty-state__title">No matches</p>
      <p className="empty-state__text">Nothing matches “{search}”.</p>
      <button type="button" className="btn" onClick={onClear}>
        Clear search
      </button>
    </div>
  );
}
