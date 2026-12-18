import { useCallback, useEffect, useRef, useState } from "react";
import { capturesApi } from "../../api/captures";
import { useOnVisible } from "../../lib/hooks";

interface CaptureThumbProps {
  id: string;
}

export function CaptureThumb({ id }: CaptureThumbProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [requested, setRequested] = useState(false);

  const request = useCallback(() => setRequested(true), []);
  useOnVisible(ref, request, !requested);

  useEffect(() => {
    if (!requested) {
      return;
    }
    let cancelled = false;
    capturesApi
      .thumbnailUrl(id)
      .then((url) => {
        if (!cancelled) {
          setSrc(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, requested]);

  return (
    <div ref={ref} className="capture-thumb">
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : null}
      {failed ? <span>Preview unavailable</span> : null}
    </div>
  );
}
