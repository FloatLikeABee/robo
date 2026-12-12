export function stickPageSize(width) {
  return Number(width) <= 390 ? 10 : 20;
}

export function stickColumns(width) {
  return Number(width) <= 390 ? 2 : 4;
}

export function stickPage(notes, page, size) {
  const list = notes || [];
  const n = Math.max(1, Number(size) || 1);
  const pages = Math.max(1, Math.ceil(list.length / n));
  const current = Math.min(Math.max(0, page), pages - 1);
  const start = current * n;
  return { page: current, pages, items: list.slice(start, start + n) };
}
