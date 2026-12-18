import type { ReactNode } from "react";

export type IconName =
  | "captures"
  | "settings"
  | "grid"
  | "list"
  | "search"
  | "copy"
  | "open"
  | "reveal"
  | "folder"
  | "screen"
  | "area"
  | "expand"
  | "rename"
  | "trash"
  | "upload"
  | "close"
  | "check";

const PATHS: Record<IconName, ReactNode> = {
  captures: (
    <>
      <rect x="2" y="3" width="12" height="10" rx="1" />
      <circle cx="6" cy="6.5" r="1.2" />
      <path d="M2.5 11.5 6 8.5l2.5 2 1.5-1.5 3.5 3" />
    </>
  ),
  settings: (
    <>
      <path d="M2 4h12M2 8h12M2 12h12" />
      <circle cx="5" cy="4" r="1.6" fill="var(--color-bg)" />
      <circle cx="10.5" cy="8" r="1.6" fill="var(--color-bg)" />
      <circle cx="6" cy="12" r="1.6" fill="var(--color-bg)" />
    </>
  ),
  grid: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="0.8" />
      <rect x="9" y="2" width="5" height="5" rx="0.8" />
      <rect x="2" y="9" width="5" height="5" rx="0.8" />
      <rect x="9" y="9" width="5" height="5" rx="0.8" />
    </>
  ),
  list: (
    <>
      <path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5" />
      <path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5 14 14" />
    </>
  ),
  copy: (
    <>
      <rect x="5" y="5" width="8.5" height="8.5" rx="1" />
      <path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2H11" />
    </>
  ),
  open: (
    <>
      <path d="M9 3h4v4" />
      <path d="M13 3 7.5 8.5" />
      <path d="M11 9.5V13H3V5h3.5" />
    </>
  ),
  folder: <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.4 1.5h4.8A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />,
  reveal: (
    <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.4 1.5h4.8A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />
  ),
  rename: <path d="M10.5 2.5l3 3L6 13H3v-3z" />,
  trash: (
    <>
      <path d="M3 4.5h10M6.5 4.5V3h3v1.5" />
      <path d="M4.5 4.5l.7 8.5h5.6l.7-8.5" />
    </>
  ),
  upload: (
    <>
      <path d="M8 10V2.5M5 5.5l3-3 3 3" />
      <path d="M3 10v3.5h10V10" />
    </>
  ),
  screen: (
    <>
      <rect x="2" y="2.5" width="12" height="8.5" rx="1" />
      <path d="M6 14h4M8 11v3" />
    </>
  ),
  area: (
    <>
      <path d="M2 5.5V3.5a1 1 0 0 1 1-1h2M10.5 2.5h2a1 1 0 0 1 1 1v2M13.5 10.5v2a1 1 0 0 1-1 1h-2M5.5 13.5h-2a1 1 0 0 1-1-1v-2" />
      <rect x="5" y="5" width="6" height="6" strokeDasharray="2 1.5" />
    </>
  ),
  expand: <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  check: <path d="M3 8.5l3 3 7-7" />,
};

interface IconProps {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 16 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
