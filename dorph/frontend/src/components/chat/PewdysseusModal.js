import { useEffect, useMemo, useRef, useState } from 'react';
import './PewdysseusModal.css';
import { bindFrameLocale, getLocale, postLocaleToFrame, withLang } from '../../lib/locale';
import { useT } from '../../lib/localeReact';

const PEWDYSSEUS_URL = process.env.REACT_APP_PEWDYSSEUS_URL || 'http://127.0.0.1:7011';

/** Same host as this page. localhost and 127.0.0.1 are different sites, so a cookie set on the other one is dropped. */
function pewdysseusOrigin() {
  const url = new URL(PEWDYSSEUS_URL);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    url.hostname = host;
  }
  return url.origin;
}

/** Pewdysseus over the chat. Separate origin, no Dorph session token. */
export default function PewdysseusModal({ open, onClose }) {
  const t = useT();
  const frameRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [wasOpen, setWasOpen] = useState(open);
  const src = useMemo(() => (open ? withLang(pewdysseusOrigin(), getLocale()) : ''), [open]);

  useEffect(() => {
    if (!open) return undefined;
    return bindFrameLocale(frameRef.current);
  }, [open, src]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    // iframe onError does not fire when the other origin is down.
    fetch(pewdysseusOrigin(), { mode: 'no-cors' }).catch(() => {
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
        aria-labelledby="pewdysseus-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="hybrid-drawer-head hybrid-drawer-head--compact">
          <h2 id="pewdysseus-modal-title" className="hybrid-drawer-title">
            {t('pewdysseus')}
          </h2>
          <button type="button" className="hybrid-drawer-close" onClick={onClose} aria-label={t('closePewdysseus')}>
            ✕
          </button>
        </div>
        <div className="ai-tools-frame-wrap">
          {failed ? (
            <div className="ai-tools-state ai-tools-state--error" role="alert">
              <span>{t('pewdysseusFail', { url: pewdysseusOrigin() })}</span>
            </div>
          ) : (
            <iframe
              ref={frameRef}
              title={t('pewdysseus')}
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
              {t('loadingPewdysseus')}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
