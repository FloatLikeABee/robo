export function draftReady(text, file) {
  return Boolean(String(text || '').trim() || file);
}

export function holdDraft(text, file) {
  if (!draftReady(text, file)) return null;
  return { text: String(text || ''), file: file || null };
}

export function cancelHeld(slot, fieldText, fieldFile) {
  if (draftReady(fieldText, fieldFile)) {
    return { text: fieldText, file: fieldFile || null, send: false };
  }
  return { text: slot?.text || '', file: slot?.file || null, send: false };
}

export function joinInterrupt(previous, draft) {
  const prev = String(previous || '').trim();
  const next = String(draft || '').trim();
  if (!prev) return next;
  if (!next) return prev;
  return `${prev}\n\n${next}`;
}

export function escapeKeepsDraft(key, loading, draft) {
  if (!loading || key !== 'Escape') return { cancel: false, draft };
  return { cancel: true, draft };
}

export function isRequestCancelled(error, finishKind) {
  return (
    finishKind === 'cancel' ||
    finishKind === 'interrupt' ||
    error?.name === 'AbortError' ||
    error?.name === 'CanceledError' ||
    error?.code === 'ERR_CANCELED'
  );
}

export function dropEmptyAssistant(messages) {
  const last = messages[messages.length - 1];
  if (
    last &&
    last.type === 'assistant' &&
    !String(last.content || '').trim() &&
    !String(last.reasoning || '').trim()
  ) {
    return messages.slice(0, -1);
  }
  return messages;
}
