import { useCallback, useEffect, useRef, useState } from "react";
import { capturesApi } from "../../api/captures";
import { toApiError } from "../../api/errors";
import type { CaptureQuery, CaptureSummary } from "../../api/types";

const PAGE_SIZE = 60;

interface ListState {
  items: CaptureSummary[];
  total: number;
  loading: boolean;
  error: string | null;
}

export interface CaptureList extends ListState {
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
  removeLocal: (id: string) => void;
}

/** Paged capture list. Changing `query` or calling `reload` starts again from the first page. */
export function useCaptures(query: CaptureQuery): CaptureList {
  const [state, setState] = useState<ListState>({
    items: [],
    total: 0,
    loading: true,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    generation.current += 1;
    const current = generation.current;
    setState((prev) => ({ ...prev, loading: true }));
    capturesApi
      .list({ ...query, offset: 0, limit: PAGE_SIZE })
      .then((page) => {
        if (current === generation.current) {
          setState({ items: page.items, total: page.total, loading: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (current === generation.current) {
          setState((prev) => ({ ...prev, loading: false, error: toApiError(error).message }));
        }
      });
  }, [query, reloadToken]);

  const loadedCount = state.items.length;
  const { total, loading } = state;

  const loadMore = useCallback(() => {
    if (loading || loadedCount >= total) {
      return;
    }
    const current = generation.current;
    setState((prev) => ({ ...prev, loading: true }));
    capturesApi
      .list({ ...query, offset: loadedCount, limit: PAGE_SIZE })
      .then((page) => {
        if (current === generation.current) {
          setState((prev) => ({
            items: [...prev.items, ...page.items],
            total: page.total,
            loading: false,
            error: null,
          }));
        }
      })
      .catch((error: unknown) => {
        if (current === generation.current) {
          setState((prev) => ({ ...prev, loading: false, error: toApiError(error).message }));
        }
      });
  }, [query, loadedCount, total, loading]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const removeLocal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
      total: Math.max(0, prev.total - 1),
    }));
  }, []);

  return {
    ...state,
    hasMore: state.items.length < state.total,
    loadMore,
    reload,
    removeLocal,
  };
}
