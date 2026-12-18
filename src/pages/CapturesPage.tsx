import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { capturesApi } from "../api/captures";
import { settingsApi } from "../api/settings";
import { toApiError } from "../api/errors";
import type { CaptureMode, CaptureSummary } from "../api/types";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { CaptureEmptyState, CaptureNoMatches } from "../features/captures/EmptyState";
import { CaptureGrid } from "../features/captures/CaptureGrid";
import { CaptureList } from "../features/captures/CaptureList";
import { ImageLightbox } from "../features/captures/ImageLightbox";
import { CapturePreview } from "../features/captures/CapturePreview";
import { CaptureToolbar, type CaptureView } from "../features/captures/CaptureToolbar";
import { useCaptureKeyboard } from "../features/captures/useCaptureKeyboard";
import { useCaptures } from "../features/captures/useCaptures";
import { findSortOption } from "../features/captures/sortOptions";
import { useDebouncedValue, useOnVisible } from "../lib/hooks";

const VIEW_STORAGE_KEY = "shelfie.captures.view";

function readStoredView(): CaptureView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function storeView(view: CaptureView) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Storage can be unavailable; the view simply resets on next launch.
  }
}

export function CapturesPage() {
  const [view, setView] = useState<CaptureView>(readStoredView);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, 200);
  const [sortValue, setSortValue] = useState("date-desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [openPreviewAfterCapture, setOpenPreviewAfterCapture] = useState(false);
  const [capturing, setCapturing] = useState<CaptureMode | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const sort = findSortOption(sortValue);
  const query = useMemo(
    () => ({ search, sort: sort.sort, order: sort.order }),
    [search, sort.sort, sort.order],
  );
  const list = useCaptures(query);
  const { items, loading, total, error: listError, hasMore, loadMore, reload, removeLocal } = list;
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const showPreview = previewOpen && selected !== null;

  useEffect(() => {
    settingsApi
      .get()
      .then((settings) => setOpenPreviewAfterCapture(settings.afterCapture.openPreview))
      .catch(() => setOpenPreviewAfterCapture(false));
  }, []);

  useOnVisible(sentinelRef, loadMore, hasMore);

  const changeView = useCallback((next: CaptureView) => {
    setView(next);
    storeView(next);
  }, []);

  const openCapture = useCallback((id: string) => {
    setSelectedId(id);
    setPreviewOpen(true);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    setExpanded(false);
    if (selectedId) {
      document
        .querySelector<HTMLElement>(`[data-capture-id="${CSS.escape(selectedId)}"]`)
        ?.focus();
    }
  }, [selectedId]);

  const getColumns = useCallback(() => {
    const grid = gridRef.current;
    if (view !== "grid" || !grid) {
      return 1;
    }
    return Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length);
  }, [view]);

  const handleRenamed = useCallback(
    (renamed: CaptureSummary) => {
      setSelectedId(renamed.id);
      setActionError(null);
      reload();
    },
    [reload],
  );

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) {
      return;
    }
    const index = items.findIndex((item) => item.id === pendingDelete);
    const neighbour = items[index + 1] ?? items[index - 1] ?? null;
    setDeleting(true);
    try {
      await capturesApi.remove(pendingDelete);
      removeLocal(pendingDelete);
      setActionError(null);
      setSelectedId(neighbour?.id ?? null);
      if (!neighbour) {
        setPreviewOpen(false);
      }
    } catch (error) {
      setActionError(toApiError(error).message);
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }, [items, pendingDelete, removeLocal]);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  const takeCapture = useCallback(
    async (mode: CaptureMode) => {
      setCapturing(mode);
      setActionError(null);
      try {
        const captured = await capturesApi.take(mode);
        setSelectedId(captured.id);
        setPreviewOpen(openPreviewAfterCapture);
        reload();
      } catch (error) {
        setActionError(toApiError(error).message);
      } finally {
        setCapturing(null);
      }
    },
    [openPreviewAfterCapture, reload],
  );

  useCaptureKeyboard({
    enabled: pendingDelete === null && !expanded,
    ids: items.map((item) => item.id),
    selectedId,
    columns: getColumns,
    previewOpen: showPreview,
    onSelect: setSelectedId,
    onOpen: openCapture,
    onClose: closePreview,
    onDelete: setPendingDelete,
    onNearEnd: loadMore,
  });

  const isEmpty = !loading && items.length === 0;
  const errorMessage = listError ?? actionError;

  let content: ReactNode;
  if (items.length > 0) {
    content =
      view === "grid" ? (
        <CaptureGrid
          gridRef={gridRef}
          items={items}
          selectedId={selectedId}
          onOpen={openCapture}
        />
      ) : (
        <CaptureList items={items} selectedId={selectedId} onOpen={openCapture} />
      );
  } else if (isEmpty && listError) {
    content = null;
  } else if (isEmpty && search.trim() !== "") {
    content = <CaptureNoMatches search={search.trim()} onClear={() => setSearchInput("")} />;
  } else if (isEmpty) {
    content = <CaptureEmptyState />;
  } else {
    content = <p className="muted">Loading captures…</p>;
  }

  return (
    <div className="captures">
      <CaptureToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        sortValue={sortValue}
        onSortChange={setSortValue}
        view={view}
        onViewChange={changeView}
        total={total}
        capturing={capturing}
        onCapture={takeCapture}
      />

      {errorMessage ? (
        <div className="banner banner--error" role="alert">
          {errorMessage}
        </div>
      ) : null}

      <div className="captures__body">
        <div className="captures__scroller">
          {content}
          <div ref={sentinelRef} aria-hidden="true" />
        </div>

        {showPreview && selected ? (
          <CapturePreview
            key={selected.id}
            capture={selected}
            onClose={closePreview}
            onRenamed={handleRenamed}
            onRequestDelete={setPendingDelete}
            onExpand={() => setExpanded(true)}
          />
        ) : null}
      </div>

      {expanded && showPreview && selected ? (
        <ImageLightbox
          src={capturesApi.fileUrl(selected.path)}
          alt={`Preview of ${selected.id}`}
          caption={selected.id}
          onClose={() => setExpanded(false)}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          title={`Delete ${pendingDelete}?`}
          description="The file will be permanently removed from disk. This cannot be undone."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
          busy={deleting}
        />
      ) : null}
    </div>
  );
}
