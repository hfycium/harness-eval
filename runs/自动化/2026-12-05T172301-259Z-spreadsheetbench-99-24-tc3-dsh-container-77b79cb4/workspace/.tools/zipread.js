const fs = require('fs');
const zlib = require('zlib');
function readZip(path) {
  const b = fs.readFileSync(path);
  // find EOCD
  let eocd = -1;
  for (let i = b.length - 22; i >= 0; i--) {
    if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('no EOCD');
  const count = b.readUInt16LE(eocd + 10);
  let off = b.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(off) !== 0x02014b50) throw new Error('bad central at ' + off);
    const method = b.readUInt16LE(off + 10);
    const crc = b.readUInt32LE(off + 16);
    const csize = b.readUInt32LE(off + 20);
    const usize = b.readUInt32LE(off + 24);
    const nlen = b.readUInt16LE(off + 28);
    const elen = b.readUInt16LE(off + 30);
    const clen = b.readUInt16LE(off + 32);
    const local = b.readUInt32LE(off + 42);
    const name = b.toString('utf8', off + 46, off + 46 + nlen);
    entries.push({name, method, crc, csize, usize, local});
    off += 46 + nlen + elen + clen;
  }
  const files = {};
  for (const e of entries) {
    const l = e.local;
    const nlen = b.readUInt16LE(l + 26);
    const elen = b.readUInt16LE(l + 28);
    const start = l + 30 + nlen + elen;
    const comp = b.subarray(start, start + e.csize);
    let data;
    if (e.method === 0) data = comp;
    else if (e.method === 8) data = zlib.inflateRawSync(comp);
    else throw new Error('method ' + e.method);
    files[e.name] = data;
  }
  return {entries, files};
}
module.exports = {readZip};
if (require.main === module) {
  const {entries} = readZip(process.argv[2]);
  for (const e of entries) console.log(e.name, e.usize, e.method);
}
