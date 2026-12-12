import { useCallback, useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { tranApi, tranEndpoints } from '../../api/tranClient';
import { darkPreviewIframeSx, withDarkPreviewSrcDoc } from '../../lib/darkPreviewSrcDoc';
import {
  acceptAnnotationMessage,
  createSticky,
  deleteMark,
  migrateLineCommentsToStickies,
  stickyUnderButton,
  withSingleSticky,
} from '../../lib/readingAnnotations';

export function AnnotatedHtmlFrame({ title, html, surface, recordId, stickyWorkspace, bindApi }) {
  const [marks, setMarks] = useState([]);
  const [focusId, setFocusId] = useState('');
  const marksRef = useRef([]);
  const iframeRef = useRef(null);
  const ready = recordId !== undefined && recordId !== null && String(recordId) !== '';

  useEffect(() => {
    marksRef.current = marks;
  }, [marks]);

  const persist = useCallback(
    (next) => {
      marksRef.current = next;
      setMarks(next);
      if (!ready) return;
      tranApi
        .put(tranEndpoints.readingAnnotations, {
          surface,
          record_id: String(recordId),
          marks: next,
        })
        .catch(() => {
          tranApi
            .get(tranEndpoints.readingAnnotations, { params: { surface, record_id: String(recordId) } })
            .then((res) => setMarks(Array.isArray(res.data?.marks) ? res.data.marks : []))
            .catch(() => setMarks([]));
        });
    },
    [ready, surface, recordId]
  );

  useEffect(() => {
    if (!ready) {
      setMarks([]);
      return undefined;
    }
    let cancelled = false;
    tranApi
      .get(tranEndpoints.readingAnnotations, { params: { surface, record_id: String(recordId) } })
      .then((res) => {
        if (cancelled) return;
        const loaded = Array.isArray(res.data?.marks) ? res.data.marks : [];
        if (stickyWorkspace) {
          const { marks: migrated, changed } = migrateLineCommentsToStickies(loaded);
          setMarks(migrated);
          if (changed) {
            tranApi
              .put(tranEndpoints.readingAnnotations, {
                surface,
                record_id: String(recordId),
                marks: migrated,
              })
              .catch(() => setMarks(loaded));
          }
          return;
        }
        setMarks(loaded);
      })
      .catch(() => {
        if (!cancelled) setMarks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, surface, recordId, stickyWorkspace]);

  useEffect(() => {
    if (!ready) return undefined;
    const onMsg = (event) => {
      if (event.data?.type === 'dorph-ann-focus' && String(event.data.recordId) === String(recordId)) {
        setFocusId(String(event.data.id || ''));
        return;
      }
      const next = acceptAnnotationMessage(event, recordId);
      if (!next) return;
      persist(next);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [ready, surface, recordId, persist]);

  const addSticky = useCallback(
    (color, anchorEl) => {
      const frame = iframeRef.current;
      const win = frame?.contentWindow;
      const doc = win?.document;
      const anchor = anchorEl?.getBoundingClientRect?.();
      const frameRect = frame?.getBoundingClientRect?.();
      let x = 32;
      let y = (win?.scrollY || 0) + 8;
      if (anchor && frameRect && frame) {
        const placed = stickyUnderButton({
          anchorLeft: anchor.left,
          anchorBottom: anchor.bottom,
          frameLeft: frameRect.left,
          frameTop: frameRect.top,
          scrollX: win?.scrollX || 0,
          scrollY: win?.scrollY || 0,
          contentWidth: Math.max(doc?.documentElement?.scrollWidth || 0, frame.clientWidth),
          contentHeight: Math.max(doc?.documentElement?.scrollHeight || 0, frame.clientHeight),
        });
        x = placed.x;
        y = placed.y;
      }
      const sticky = createSticky({ color: color || 'amber', x, y });
      setFocusId(sticky.id);
      persist(withSingleSticky(marksRef.current, sticky));
    },
    [persist]
  );

  const deleteFocused = useCallback(() => {
    const id = focusId || marksRef.current.filter((m) => m.kind === 'sticky').slice(-1)[0]?.id;
    if (!id) return;
    persist(deleteMark(marksRef.current, id));
    setFocusId('');
  }, [focusId, persist]);

  useEffect(() => {
    if (!bindApi) return undefined;
    bindApi({ addSticky, deleteFocused });
    return () => bindApi(null);
  }, [bindApi, addSticky, deleteFocused]);

  useEffect(() => {
    if (!stickyWorkspace || !ready || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: 'dorph-ann-sync', recordId: String(recordId), marks },
      '*'
    );
  }, [marks, stickyWorkspace, ready, recordId]);

  return (
    <Box
      component="iframe"
      ref={iframeRef}
      title={title}
      srcDoc={withDarkPreviewSrcDoc(
        html || '<p>No HTML</p>',
        ready
          ? {
              marks: stickyWorkspace ? [] : marks,
              recordId: String(recordId),
              surface,
              stickyWorkspace: Boolean(stickyWorkspace),
            }
          : undefined
      )}
      onLoad={() => {
        if (!stickyWorkspace || !iframeRef.current?.contentWindow) return;
        iframeRef.current.contentWindow.postMessage(
          { type: 'dorph-ann-sync', recordId: String(recordId), marks: marksRef.current },
          '*'
        );
      }}
      sx={darkPreviewIframeSx}
    />
  );
}