import { Icon } from "../ui/Icon";
import { NAV_ENTRIES, type Page } from "./navigation";

interface SidebarProps {
  page: Page;
  onNavigate: (page: Page) => void;
}

export function Sidebar({ page, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">shelfie</div>
      <nav aria-label="Main">
        {NAV_ENTRIES.map((entry) => (
          <button
            key={entry.page}
            type="button"
            className="nav-item"
            aria-current={entry.page === page ? "page" : undefined}
            onClick={() => onNavigate(entry.page)}
          >
            <Icon name={entry.icon} />
            <span>{entry.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
