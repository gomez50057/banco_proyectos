import { saveAs } from 'file-saver';

const encoder = new TextEncoder();

const escapeXml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const normalizeValue = (value) => {
  if (Array.isArray(value)) return value.join(', ');
  if (value === null || value === undefined || value === '') return 'N/A';
  return String(value);
};

const toCsvValue = (value) => {
  const text = normalizeValue(value);
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

const columnName = (index) => {
  let name = '';
  let nextIndex = index + 1;

  while (nextIndex > 0) {
    const remainder = (nextIndex - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    nextIndex = Math.floor((nextIndex - 1) / 26);
  }

  return name;
};

let crcTable;

const getCrcTable = () => {
  if (crcTable) return crcTable;

  crcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let crc = index;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    crcTable[index] = crc >>> 0;
  }
  return crcTable;
};

const crc32 = (bytes) => {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (const byte of bytes) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const dosDateTime = () => {
  const date = new Date();
  return {
    date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
  };
};

const writeUint16 = (view, offset, value) => {
  view.setUint16(offset, value, true);
  return offset + 2;
};

const writeUint32 = (view, offset, value) => {
  view.setUint32(offset, value, true);
  return offset + 4;
};

const concatBytes = (parts, totalSize) => {
  const output = new Uint8Array(totalSize);
  let offset = 0;
  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });
  return output;
};

const zipStore = (files) => {
  const { date, time } = dosDateTime();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach(({ name, content }) => {
    const nameBytes = encoder.encode(name);
    const contentBytes = encoder.encode(content);
    const checksum = crc32(contentBytes);
    const local = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(local.buffer);
    let localOffset = 0;

    localOffset = writeUint32(localView, localOffset, 0x04034b50);
    localOffset = writeUint16(localView, localOffset, 20);
    localOffset = writeUint16(localView, localOffset, 0);
    localOffset = writeUint16(localView, localOffset, 0);
    localOffset = writeUint16(localView, localOffset, time);
    localOffset = writeUint16(localView, localOffset, date);
    localOffset = writeUint32(localView, localOffset, checksum);
    localOffset = writeUint32(localView, localOffset, contentBytes.length);
    localOffset = writeUint32(localView, localOffset, contentBytes.length);
    localOffset = writeUint16(localView, localOffset, nameBytes.length);
    localOffset = writeUint16(localView, localOffset, 0);
    local.set(nameBytes, localOffset);

    localParts.push(local, contentBytes);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    let centralOffset = 0;

    centralOffset = writeUint32(centralView, centralOffset, 0x02014b50);
    centralOffset = writeUint16(centralView, centralOffset, 20);
    centralOffset = writeUint16(centralView, centralOffset, 20);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, time);
    centralOffset = writeUint16(centralView, centralOffset, date);
    centralOffset = writeUint32(centralView, centralOffset, checksum);
    centralOffset = writeUint32(centralView, centralOffset, contentBytes.length);
    centralOffset = writeUint32(centralView, centralOffset, contentBytes.length);
    centralOffset = writeUint16(centralView, centralOffset, nameBytes.length);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint16(centralView, centralOffset, 0);
    centralOffset = writeUint32(centralView, centralOffset, 0);
    centralOffset = writeUint32(centralView, centralOffset, offset);
    central.set(nameBytes, centralOffset);

    centralParts.push(central);
    offset += local.length + contentBytes.length;
  });

  const centralSize = centralParts.reduce((size, part) => size + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  let endOffset = 0;

  endOffset = writeUint32(endView, endOffset, 0x06054b50);
  endOffset = writeUint16(endView, endOffset, 0);
  endOffset = writeUint16(endView, endOffset, 0);
  endOffset = writeUint16(endView, endOffset, files.length);
  endOffset = writeUint16(endView, endOffset, files.length);
  endOffset = writeUint32(endView, endOffset, centralSize);
  endOffset = writeUint32(endView, endOffset, offset);
  writeUint16(endView, endOffset, 0);

  return concatBytes([...localParts, ...centralParts, end], offset + centralSize + end.length);
};

const rowsToWorksheet = (rows) => {
  const headers = Object.keys(rows[0] || {});
  const allRows = [headers, ...rows.map((row) => headers.map((header) => normalizeValue(row[header])))];
  const cells = allRows.flatMap((row, rowIndex) => row.map((value, columnIndex) => {
    const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
    return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(value)}</t></is></c>`;
  }).join(''));

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${allRows.map((row, index) => `<row r="${index + 1}">${cells[index]}</row>`).join('')}</sheetData></worksheet>`;
};

export const saveRowsAsCsv = (rows, filename) => {
  const headers = Object.keys(rows[0] || {});
  const csvContent = [
    headers.map(toCsvValue).join(','),
    ...rows.map((row) => headers.map((header) => toCsvValue(row[header])).join(',')),
  ].join('\r\n');
  saveAs(new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8' }), filename);
};

export const saveRowsAsXlsx = (rows, filename, sheetName = 'Proyectos') => {
  const files = [
    {
      name: '[Content_Types].xml',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    },
    {
      name: '_rels/.rels',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    },
    {
      name: 'xl/workbook.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escapeXml(sheetName).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    },
    {
      name: 'xl/worksheets/sheet1.xml',
      content: rowsToWorksheet(rows),
    },
  ];

  saveAs(new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
};
