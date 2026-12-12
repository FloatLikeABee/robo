/** Insert AI HTML after existing note HTML. Never drops prior content. */
export function appendHtml(current: string, addition: string): string {
  const add = addition || '';
  if (!add) return current || '';
  const base = current || '';
  if (!base.trim() || base === '<p><br></p>') return add;
  return `${base}${add}`;
}

/** Replace the first occurrence of selected HTML, or append when nothing is selected. */
export function replaceSelectedHtml(current: string, selected: string, replacement: string): string {
  const add = replacement || '';
  if (!selected) return appendHtml(current, add);
  const i = (current || '').indexOf(selected);
  if (i < 0) return appendHtml(current, add);
  return current.slice(0, i) + add + current.slice(i + selected.length);
}
