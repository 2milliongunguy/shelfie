import type { CaptureMode } from "../../api/types";
import { Icon } from "../../components/ui/Icon";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { SORT_OPTIONS } from "./sortOptions";

export type CaptureView = "grid" | "list";

interface CaptureToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  sortValue: string;
  onSortChange: (value: string) => void;
  view: CaptureView;
  onViewChange: (view: CaptureView) => void;
  total: number;
  capturing: CaptureMode | null;
  onCapture: (mode: CaptureMode) => void;
}

const VIEW_OPTIONS: { value: CaptureView; label: string; icon: "grid" | "list" }[] = [
  { value: "grid", label: "Grid view", icon: "grid" },
  { value: "list", label: "List view", icon: "list" },
];

export function CaptureToolbar({
  search,
  onSearchChange,
  sortValue,
  onSortChange,
  view,
  onViewChange,
  total,
  capturing,
  onCapture,
}: CaptureToolbarProps) {
  return (
    <div className="captures__toolbar">
      <div className="search-field">
        <Icon name="search" />
        <input
          id="captures-search"
          type="search"
          className="input input--search"
          placeholder="Search by file name"
          aria-label="Search by file name"
          value={search}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && search !== "") {
              event.preventDefault();
              onSearchChange("");
            }
          }}
        />
      </div>
      <select
        className="select"
        aria-label="Sort captures"
        value={sortValue}
        onChange={(event) => onSortChange(event.currentTarget.value)}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="captures__toolbar-spacer" />
      <button
        type="button"
        className="btn btn--primary"
        disabled={capturing !== null}
        onClick={() => onCapture("fullscreen")}
      >
        <Icon name="screen" />
        {capturing === "fullscreen" ? "Capturing…" : "Capture screen"}
      </button>
      <button
        type="button"
        className="btn"
        disabled={capturing !== null}
        onClick={() => onCapture("interactive")}
      >
        <Icon name="area" />
        {capturing === "interactive" ? "Capturing…" : "Capture area"}
      </button>
      <span className="muted" aria-live="polite">
        {total} {total === 1 ? "item" : "items"}
      </span>
      <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={onViewChange} />
    </div>
  );
}
