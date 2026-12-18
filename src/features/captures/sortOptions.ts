import type { CaptureSort, SortOrder } from "../../api/types";

export interface SortOption {
  value: string;
  label: string;
  sort: CaptureSort;
  order: SortOrder;
}

export const SORT_OPTIONS: SortOption[] = [
  { value: "date-desc", label: "Date (newest)", sort: "date", order: "desc" },
  { value: "date-asc", label: "Date (oldest)", sort: "date", order: "asc" },
  { value: "name-asc", label: "Name (A–Z)", sort: "name", order: "asc" },
  { value: "name-desc", label: "Name (Z–A)", sort: "name", order: "desc" },
  { value: "size-desc", label: "Size (largest)", sort: "size", order: "desc" },
  { value: "size-asc", label: "Size (smallest)", sort: "size", order: "asc" },
];

export const DEFAULT_SORT = SORT_OPTIONS[0];

export function findSortOption(value: string): SortOption {
  return SORT_OPTIONS.find((option) => option.value === value) ?? DEFAULT_SORT;
}
