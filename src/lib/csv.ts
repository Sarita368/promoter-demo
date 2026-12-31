type Cell = string | number | boolean | null | undefined;

/**
 * Turn rows into CSV text.
 * - Quotes cells that contain commas, quotes or new lines.
 * - Guards against "CSV injection": a cell starting with = + - @ could run as a
 *   formula when opened in Excel, so it gets a leading apostrophe.
 */
export function toCsv(rows: Cell[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let s = cell === null || cell === undefined ? "" : String(cell);
          // Phone numbers like +447700900001 are safe, so they keep their "+"
          if (/^[=+\-@\t\r]/.test(s) && !/^\+[0-9]{9,15}$/.test(s)) s = `'${s}`;
          if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
          return s;
        })
        .join(",")
    )
    .join("\r\n");
}

export function downloadCsv(filename: string, rows: Cell[][]) {
  // BOM so Excel opens accented characters correctly
  const blob = new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
