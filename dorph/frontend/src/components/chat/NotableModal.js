import { useEffect, useMemo, useRef, useState } from 'react';
import './NotableModal.css';
import { bindFrameLocale, getLocale, postLocaleToFrame, withLang } from '../../lib/locale';
import { useT } from '../../lib/localeReact';

const NOTABLE_URL = process.env.REACT_APP_NOTABLE_URL || 'http://127.0.0.1:7021';

function notableOrigin() {
  const url = new URL(NOTABLE_URL);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    url.hostname = host;
  }
  return url.origin;
}

/** Notable notebook over the chat. Notes stay files; no Dorph session token. */
export default function NotableModal({ open, onClose }) {
  const t = useT();
  const frameRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wasOpen, setWasOpen] = useState(open);
  const src = useMemo(() => (open ? withLang(notableOrigin(), getLocale()) : ''), [open]);

  useEffect(() => {
    if (!open) return undefined;
    return bindFrameLocale(frameRef.current);
  }, [open, src]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    fetch(notableOrigin(), { mode: 'no-cors' }).catch(() => {
      if (!cancelled) {
        setFailed(true);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setLoading(true);
      setFailed(false);
    }
  }

  if (!open) return null;

  const overlayClick = (e) => {
    if (e.target === e.currentTarget) onClose?.();
  };

  return (
    <div className="app-shell-modal-overlay" role="presentation" onMouseDown={overlayClick}>
      <aside
        className="hybrid-drawer ai-tools-workspace app-shell-modal app-shell-modal--full"
        aria-labelledby="notable-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="hybrid-drawer-head hybrid-drawer-head--compact">
          <h2 id="notable-modal-title" className="hybrid-drawer-title">
            {t('notable')}
          </h2>
          <button type="button" className="hybrid-drawer-close" onClick={onClose} aria-label={t('closeNotable')}>
            ✕
          </button>
        </div>
        <div className="ai-tools-frame-wrap">
          {failed ? (
            <div className="ai-tools-state ai-tools-state--error" role="alert">
              <span>{t('notableFail', { url: notableOrigin() })}</span>
            </div>
          ) : (
            <iframe
              ref={frameRef}
              title={t('notable')}
              src={src}
              className="ai-tools-frame app-shell-modal-frame"
              onLoad={() => {
                setLoading(false);
                postLocaleToFrame(frameRef.current, getLocale());
              }}
              onError={() => {
                setLoading(false);
                setFailed(true);
              }}
            />
          )}
          {loading && !failed ? (
            <div className="ai-tools-loading" role="status" aria-live="polite">
              <span className="ai-tools-spinner" aria-hidden />
              {t('loadingNotable')}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
