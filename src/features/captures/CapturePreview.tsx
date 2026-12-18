import { useState } from "react";
import { capturesApi } from "../../api/captures";
import { toApiError } from "../../api/errors";
import type { CaptureSummary } from "../../api/types";
import { IconButton } from "../../components/ui/IconButton";
import { Icon } from "../../components/ui/Icon";
import { extensionOf, formatBytes, formatDate, formatDimensions } from "../../lib/format";
import { CaptureRenameForm } from "./CaptureRenameForm";

interface CapturePreviewProps {
  capture: CaptureSummary;
  onClose: () => void;
  onRenamed: (capture: CaptureSummary) => void;
  onRequestDelete: (id: string) => void;
  onExpand: () => void;
}

interface Status {
  tone: "success" | "error";
  text: string;
}

export function CapturePreview({
  capture,
  onClose,
  onRenamed,
  onRequestDelete,
  onExpand,
}: CapturePreviewProps) {
  const [renaming, setRenaming] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  async function run(action: () => Promise<unknown>, success?: string) {
    setStatus(null);
    try {
      await action();
      if (success) {
        setStatus({ tone: "success", text: success });
      }
    } catch (error) {
      setStatus({ tone: "error", text: toApiError(error).message });
    }
  }

  return (
    <aside className="captures-preview" aria-label="Capture details">
      <div className="captures-preview__header">
        <h2 className="truncate" title={capture.id}>
          {capture.id}
        </h2>
        <div className="captures-preview__header-actions">
          <IconButton icon="expand" label="Expand preview" onClick={onExpand} />
          <IconButton icon="close" label="Close preview" onClick={onClose} />
        </div>
      </div>

      <button
        type="button"
        className="captures-preview__image"
        aria-label="Expand preview"
        onClick={onExpand}
      >
        <img src={capturesApi.fileUrl(capture.path)} alt={`Preview of ${capture.id}`} />
      </button>

      <p className="captures-preview__status" role="status" data-tone={status?.tone}>
        {status?.text}
      </p>

      <div className="preview-actions">
        <button
          type="button"
          className="btn"
          onClick={() => run(() => capturesApi.copyToClipboard(capture.id), "Copied to clipboard")}
        >
          <Icon name="copy" />
          Copy
        </button>
        <button type="button" className="btn" onClick={() => run(() => capturesApi.open(capture.id))}>
          <Icon name="open" />
          Open
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => run(() => capturesApi.reveal(capture.id))}
        >
          <Icon name="reveal" />
          Show in folder
        </button>
        <button type="button" className="btn" onClick={() => setRenaming(true)}>
          <Icon name="rename" />
          Rename
        </button>
        <button
          type="button"
          className="btn"
          disabled
          title="Uploads are not available yet"
        >
          <Icon name="upload" />
          Upload
          <span className="badge">Soon</span>
        </button>
        <button type="button" className="btn btn--danger" onClick={() => onRequestDelete(capture.id)}>
          <Icon name="trash" />
          Delete
        </button>
      </div>

      {renaming ? (
        <CaptureRenameForm
          id={capture.id}
          onCancel={() => setRenaming(false)}
          onRenamed={(renamed) => {
            setRenaming(false);
            onRenamed(renamed);
          }}
        />
      ) : null}

      <dl className="meta-list">
        <dt>Type</dt>
        <dd>{extensionOf(capture.id) || "—"}</dd>
        <dt>Dimensions</dt>
        <dd>{formatDimensions(capture.width, capture.height)}</dd>
        <dt>Size</dt>
        <dd>{formatBytes(capture.sizeBytes)}</dd>
        <dt>Modified</dt>
        <dd>{formatDate(capture.modifiedMs)}</dd>
        <dt>Location</dt>
        <dd>{capture.path}</dd>
      </dl>
    </aside>
  );
}
