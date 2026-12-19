/** Save a blob as a file through a transient anchor; the object URL is revoked after the click. */
export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A file name slug from free text (a title), never empty. */
export function filenameSlug(value: string | undefined, fallback: string): string {
  const slug = (value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return slug || fallback
}

/** One RFC 4180 field: quoted when it holds a separator, a quote or a line break. */
function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/** A header row and data rows as RFC 4180 CSV (CRLF line ends, the form spreadsheets expect). */
export function toCsv(header: readonly string[], rows: readonly (readonly string[])[]): string {
  return [header, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n')
}

/** CSV with a UTF-8 byte-order mark, so spreadsheet apps read accents correctly on open. */
export function csvFileContent(csv: string): string {
  return `\ufeff${csv}`
}
