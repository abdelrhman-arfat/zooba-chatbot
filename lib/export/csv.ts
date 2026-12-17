const UTF8_BOM = "\uFEFF";

/**
 * Escapes a single CSV cell according to RFC 4180.
 * Wraps cells containing commas, double quotes, CR, or LF in double quotes and doubles internal quotes.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (/[,"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes headers and rows into a UTF-8 CSV Buffer with leading BOM for Excel/Arabic compatibility.
 */
export function toUtf8CsvBuffer(
  headers: string[],
  rows: unknown[][]
): Buffer {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  const csvContent = `${UTF8_BOM}${[headerLine, ...dataLines].join("\r\n")}\r\n`;
  return Buffer.from(csvContent, "utf8");
}
