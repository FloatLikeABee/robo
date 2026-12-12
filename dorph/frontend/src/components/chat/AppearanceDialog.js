import React, { useEffect, useId } from 'react';
import AppearanceGallery from './AppearanceGallery';

export default function AppearanceDialog({ open, onClose }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="appearance-dialog-overlay" onClick={onClose}>
      <div
        className="appearance-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="appearance-dialog-bar">
          <h2 id={titleId} className="appearance-dialog-title">
            Appearance
          </h2>
          <button type="button" className="appearance-dialog-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="appearance-dialog-body">
          <AppearanceGallery />
        </div>
      </div>
    </div>
  );
}
