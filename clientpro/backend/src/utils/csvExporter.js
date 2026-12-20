const escapeCsvValue = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Convert an array of objects to CSV string with explicit column definitions.
 * @param {Array<Object>} rows
 * @param {Array<{label: string, key: string, transform?: Function}>} columns
 * @returns {string}
 */
const toCsv = (rows, columns) => {
  const header = columns.map((col) => escapeCsvValue(col.label)).join(',');
  const lines = rows.map((row) =>
    columns
      .map((col) => {
        const raw = col.key.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), row);
        const val = col.transform ? col.transform(raw, row) : raw;
        return escapeCsvValue(val);
      })
      .join(',')
  );
  return [header, ...lines].join('\r\n');
};

module.exports = { toCsv };
