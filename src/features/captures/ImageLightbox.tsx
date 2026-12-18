import { useEffect, useRef } from "react";
import { Icon } from "../../components/ui/Icon";

interface ImageLightboxProps {
  src: string;
  alt: string;
  caption: string;
  onClose: () => void;
}

export function ImageLightbox({ src, alt, caption, onClose }: ImageLightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Preview of ${caption}`}>
      <div className="lightbox__bar">
        <span className="truncate">{caption}</span>
        <button ref={closeRef} type="button" className="icon-btn" aria-label="Close expanded preview" title="Close (Esc)" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div
        className="lightbox__stage"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <img src={src} alt={alt} />
      </div>
    </div>
  );
}
