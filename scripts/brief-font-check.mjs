import { readFileSync } from 'node:fs';

// TrueType directory, names, weight and Unicode coverage. No dependency on a font engine.
export function inspectOnest(bytes, expectedWeight) {
  const b = Buffer.from(bytes);
  const fail = reason => { throw new Error(`Onest ${expectedWeight}: ${reason}`); };
  const bounds = (offset, size, limit = b.length) => {
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || offset < 0 || size < 0 || offset + size > limit) fail('invalid table bounds');
  };
  bounds(0, 12);
  if (b.readUInt32BE(0) !== 0x00010000) fail('expected static TrueType (.ttf)');
  const count = b.readUInt16BE(4);
  bounds(12, count * 16);
  const tables = new Map();
  for (let i = 0; i < count; i++) {
    const p = 12 + i * 16;
    const tag = b.toString('ascii', p, p + 4);
    const offset = b.readUInt32BE(p + 8), size = b.readUInt32BE(p + 12);
    bounds(offset, size);
    tables.set(tag, b.subarray(offset, offset + size));
  }
  if (tables.has('fvar')) fail('variable font is not supported by the PDF renderer');
  const os = tables.get('OS/2'), name = tables.get('name'), cmap = tables.get('cmap');
  if (!os || os.length < 10 || !name || name.length < 6 || !cmap || cmap.length < 4 || !tables.has('glyf')) fail('required TrueType tables missing');
  const weight = os.readUInt16BE(4);
  if (weight !== expectedWeight) fail(`wrong weight: ${weight}`);
  const names = [];
  const nCount = name.readUInt16BE(2), nBase = name.readUInt16BE(4);
  bounds(6, nCount * 12, name.length);
  for (let i = 0; i < nCount; i++) {
    const p = 6 + i * 12, platform = name.readUInt16BE(p), id = name.readUInt16BE(p + 6);
    if (![1, 4, 6, 16].includes(id)) continue;
    const len = name.readUInt16BE(p + 8), start = nBase + name.readUInt16BE(p + 10);
    bounds(start, len, name.length);
    const data = name.subarray(start, start + len);
    if (platform === 0 || platform === 3) {
      if (len % 2 === 0) names.push(Buffer.from(data).swap16().toString('utf16le'));
    } else if (platform === 1) names.push(data.toString('latin1'));
  }
  if (!names.some(n => /^Onest(?:\b|-)/i.test(n))) fail('font family is not Onest');
  // Check actual mapped glyphs in Unicode cmap format 4/12, not just language flags.
  const cCount = cmap.readUInt16BE(2);
  bounds(4, cCount * 8, cmap.length);
  const unicode = [];
  for (let i = 0; i < cCount; i++) {
    const p = 4 + i * 8, platform = cmap.readUInt16BE(p), encoding = cmap.readUInt16BE(p + 2);
    if (!(platform === 0 || platform === 3 && [1, 10].includes(encoding))) continue;
    const off = cmap.readUInt32BE(p + 4);
    bounds(off, 2, cmap.length);
    const format = cmap.readUInt16BE(off);
    if (format === 4) {
      bounds(off, 14, cmap.length);
      const len = cmap.readUInt16BE(off + 2), segCount = cmap.readUInt16BE(off + 6) / 2;
      bounds(off, len, cmap.length);
      const t = cmap.subarray(off, off + len);
      if (!Number.isInteger(segCount) || segCount < 1 || 16 + segCount * 8 > len) fail('invalid cmap format 4');
      const end = 14, start = 16 + segCount * 2, delta = start + segCount * 2, range = delta + segCount * 2;
      unicode.push(cp => {
        if (cp > 65535) return false;
        for (let j = 0; j < segCount; j++) {
          const a = t.readUInt16BE(start+j*2), z = t.readUInt16BE(end+j*2);
          if (cp < a || cp > z) continue;
          const d = t.readInt16BE(delta+j*2), ro = t.readUInt16BE(range+j*2);
          if (!ro) return ((cp+d)&65535) !== 0;
          const pos = range+j*2+ro+(cp-a)*2;
          if (pos+2 > t.length) return false;
          const g = t.readUInt16BE(pos);
          return g !== 0 && ((g+d)&65535) !== 0;
        }
        return false;
      });
    } else if (format === 12) {
      bounds(off, 16, cmap.length);
      const len = cmap.readUInt32BE(off+4), groups = cmap.readUInt32BE(off+12);
      bounds(off, len, cmap.length);
      if (16 + groups * 12 > len) fail('invalid cmap format 12');
      unicode.push(cp => {
        for (let j=0;j<groups;j++) {
          const q=off+16+j*12, a=cmap.readUInt32BE(q), z=cmap.readUInt32BE(q+4);
          if (cp>=a && cp<=z) return cmap.readUInt32BE(q+8)+cp-a!==0;
        }
        return false;
      });
    }
  }
  const required = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя₽·№²—';
  for (const ch of required) if (!unicode.some(fn => fn(ch.codePointAt(0)))) fail(`missing glyph ${ch}`);
  return {weight, family: 'Onest', glyphsChecked: [...required].length};
}
export function checkOnestFile(path, weight) {
  return inspectOnest(readFileSync(path), weight);
}
