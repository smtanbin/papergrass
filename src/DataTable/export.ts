/* CSV and PDF export without dependencies. */

export interface ExportData {
  /** Column headings. */ headers: string[];
  /** Cell text, row by row. */ rows: string[][];
  /** Heading printed on the PDF. */ title?: string }

/** Text that a spreadsheet would run as a formula gets a leading quote. Plain numbers stay numbers. */
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) && !/^[+-]?\d+(\.\d+)?$/.test(v) ? `'${v}` : v);
const quote = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function toCSV({ headers, rows }: ExportData): string {
  return [headers, ...rows].map(line => line.map(v => quote(safe(v))).join(',')).join('\r\n');
}

/* A4 landscape, in points. */
const PAGE = { w: 842, h: 595, margin: 36, row: 18, size: 9 };
interface Text {
  /** Left edge in points. */ x: number;
  /** Distance from the top in points. */ y: number;
  /** Space for the text. */ width: number;
  /** The words. */ text: string;
  /** Heavier weight. */ bold?: boolean;
  /** Font size. */ size: number }
interface Rule {
  /** Distance from the top in points. */ y: number;
  /** Thicker accent line. */ heavy?: boolean }
interface Page {
  /** Text on the page. */ texts: Text[];
  /** Lines on the page. */ rules: Rule[] }

/** Lays the table out as pages; `y` is measured from the top. */
export function paginate({ headers, rows, title }: ExportData): Page[] {
  const { w, h, margin, row, size } = PAGE;
  const inner = w - margin * 2;
  // Share the width by the longest value in each column, within limits.
  const weight = headers.map((head, i) => Math.min(40, Math.max(6, head.length, ...rows.map(r => r[i]?.length ?? 0))));
  const total = weight.reduce((a, b) => a + b, 0) || 1;
  const widths = weight.map(x => (x / total) * inner);
  const fit = (text: string, width: number) => {
    const max = Math.max(1, Math.floor((width - 8) / (size * 0.52)));
    const line = text.replace(/\s+/g, ' ');
    return line.length > max ? `${line.slice(0, Math.max(0, max - 3))}...` : line;
  };
  const top = margin + (title ? 28 : 0);
  const perPage = Math.max(1, Math.floor((h - margin - top - row - 16) / row));
  const count = Math.max(1, Math.ceil(rows.length / perPage));
  return Array.from({ length: count }, (_, p) => {
    const page: Page = { texts: [], rules: [] };
    if (title) page.texts.push({ x: margin, y: margin + 10, width: inner, text: title, bold: true, size: 14 });
    const line = (cells: string[], y: number, bold?: boolean) => {
      let x = margin;
      cells.forEach((cell, i) => { page.texts.push({ x: x + 4, y, width: widths[i] - 8, text: fit(cell, widths[i]), bold, size }); x += widths[i]; });
    };
    line(headers, top + 12, true);
    page.rules.push({ y: top + row, heavy: true });
    rows.slice(p * perPage, (p + 1) * perPage).forEach((cells, i) => {
      line(cells, top + row + i * row + 12);
      page.rules.push({ y: top + row + (i + 1) * row });
    });
    page.texts.push({ x: w - margin - 60, y: h - margin + 14, width: 60, text: `${p + 1} / ${count}`, size: 8 });
    return page;
  });
}

/* Characters the built-in PDF fonts can draw (Windows-1252). */
const extra: Record<string, number> = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 };
const code = (ch: string) => extra[ch] ?? (ch.charCodeAt(0) < 128 || (ch.charCodeAt(0) >= 160 && ch.charCodeAt(0) < 256) ? ch.charCodeAt(0) : -1);
export const isLatin = (data: ExportData) => [data.title ?? '', ...data.headers, ...data.rows.flat()].every(s => Array.from(s.replace(/\s/g, ' ')).every(c => code(c) >= 0));

const bytes = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0) & 255);

/** Assembles numbered objects (1 = catalog, 2 = page tree) with a cross-reference table. */
function assemble(objects: Uint8Array[][]): Uint8Array<ArrayBuffer> {
  const chunks: Uint8Array[] = [bytes('%PDF-1.4\n')];
  let length = chunks[0].length;
  const push = (c: Uint8Array) => { chunks.push(c); length += c.length; };
  const offsets = objects.map((body, i) => {
    const at = length;
    push(bytes(`${i + 1} 0 obj\n`)); body.forEach(push); push(bytes('\nendobj\n'));
    return at;
  });
  const xref = length;
  push(bytes(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
  const out = new Uint8Array(length);
  chunks.reduce((at, c) => { out.set(c, at); return at + c.length; }, 0);
  return out;
}
const stream = (dict: string, data: Uint8Array) => [bytes(`<< ${dict} /Length ${data.length} >>\nstream\n`), data, bytes('\nendstream')];

/** A PDF with selectable text, or, for other scripts (Bengali, Arabic, ...), pages drawn by the browser. */
export function toPDF(data: ExportData): Uint8Array<ArrayBuffer> {
  const pages = paginate(data);
  const latin = isLatin(data);
  const { w, h, margin } = PAGE;
  const objects: Uint8Array[][] = [[bytes('<< /Type /Catalog /Pages 2 0 R >>')], []];
  const add = (body: Uint8Array[]) => objects.push(body);
  const fonts = latin
    ? [add([bytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')]), add([bytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')])]
    : [];
  const kids = pages.map(page => {
    let content: number, resources: string;
    if (latin) {
      const esc = (s: string) => Array.from(s.replace(/\s/g, ' '), c => String.fromCharCode(code(c))).join('').replace(/[\\()]/g, '\\$&');
      const ops = [
        ...page.rules.map(r => `${r.heavy ? '0.004 0.604 0.384 RG 1.2 w' : '0.85 0.86 0.84 RG 0.6 w'} ${margin} ${h - r.y} m ${w - margin} ${h - r.y} l S`),
        '0.08 0.1 0.09 rg',
        ...page.texts.map(t => `BT /F${t.bold ? 2 : 1} ${t.size} Tf ${t.x.toFixed(2)} ${(h - t.y).toFixed(2)} Td (${esc(t.text)}) Tj ET`),
      ].join('\n');
      content = add(stream('', bytes(ops)));
      resources = `<< /Font << /F1 ${fonts[0]} 0 R /F2 ${fonts[1]} 0 R >> >>`;
    } else {
      const canvas = document.createElement('canvas');
      const scale = 2;
      canvas.width = w * scale; canvas.height = h * scale;
      const g = canvas.getContext('2d');
      if (!g) throw new Error('This browser cannot draw the PDF pages.');
      g.scale(scale, scale);
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (const r of page.rules) { g.fillStyle = r.heavy ? '#019a62' : '#d8dbd6'; g.fillRect(margin, r.y, w - margin * 2, r.heavy ? 1.2 : 0.6); }
      g.fillStyle = '#141a17';
      for (const t of page.texts) { g.font = `${t.bold ? '600 ' : ''}${t.size}px system-ui, sans-serif`; g.fillText(t.text, t.x, t.y, t.width); }
      const jpeg = bytes(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]));
      const image = add(stream(`/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpeg));
      content = add(stream('', bytes(`q ${w} 0 0 ${h} 0 0 cm /P Do Q`)));
      resources = `<< /XObject << /P ${image} 0 R >> >>`;
    }
    return add([bytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources ${resources} /Contents ${content} 0 R >>`)]);
  });
  objects[1] = [bytes(`<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`)];
  return assemble(objects);
}

export function download(fileName: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
