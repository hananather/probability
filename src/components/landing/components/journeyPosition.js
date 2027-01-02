// A row shares one vertical interval. Give every card in it a distinct part of
// that interval, including the final row when it contains only one wide card.
export function journeyPosition(boxes, centre, count) {
  const rows = [];
  boxes.forEach(({ index, top, height }) => {
    const last = rows[rows.length - 1];
    if (last && Math.abs(top - last.top) < 1) {
      last.bottom = Math.max(last.bottom, top + height);
      last.indices.push(index);
    } else {
      rows.push({ top, bottom: top + height, indices: [index] });
    }
  });
  if (!rows.length || centre < rows[0].top || centre > rows[rows.length - 1].bottom) return null;

  const rowIndex = rows.findIndex((row, i) => !rows[i + 1] || centre < (row.bottom + rows[i + 1].top) / 2);
  const { top, bottom, indices } = rows[rowIndex];
  const from = rowIndex ? (rows[rowIndex - 1].bottom + top) / 2 : top;
  const next = rows[rowIndex + 1];
  const to = next ? (bottom + next.top) / 2 : bottom;
  const place = (centre - from) / Math.max(1, to - from) * indices.length;
  const section = indices[Math.min(Math.floor(place), indices.length - 1)];
  const position = indices[0] + place - .5;
  const progress = Math.max(0, Math.min(1, position / Math.max(1, count - 1)));
  return { section, progress };
}
