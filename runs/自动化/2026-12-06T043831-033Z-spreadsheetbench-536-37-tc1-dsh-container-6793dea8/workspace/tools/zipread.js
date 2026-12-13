const fs = require('fs');
const zlib = require('zlib');
function readZip(file) {
  const buf = fs.readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('No EOCD');
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  let p = cdOffset;
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad central header at '+p);
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const extAttrs = buf.readUInt32LE(p + 38);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    entries.push({name, method, compSize, uncompSize, localOffset, extAttrs});
    p += 46 + nameLen + extraLen + commentLen;
  }
  function extract(e) {
    const lh = e.localOffset;
    if (buf.readUInt32LE(lh) !== 0x04034b50) throw new Error('bad local header');
    const nameLen = buf.readUInt16LE(lh + 26);
    const extraLen = buf.readUInt16LE(lh + 28);
    const dataStart = lh + 30 + nameLen + extraLen;
    const data = buf.subarray(dataStart, dataStart + e.compSize);
    if (e.method === 0) return Buffer.from(data);
    if (e.method === 8) return zlib.inflateRawSync(data);
    throw new Error('unsupported method '+e.method);
  }
  return {entries, extract};
}
module.exports = {readZip};
if (require.main === module) {
  const {entries, extract} = readZip(process.argv[2]);
  if (process.argv[3]) {
    const e = entries.find(x => x.name === process.argv[3]);
    if (!e) throw new Error('entry not found');
    process.stdout.write(extract(e));
  } else {
    for (const e of entries) console.log(e.name, e.uncompSize);
  }
}
