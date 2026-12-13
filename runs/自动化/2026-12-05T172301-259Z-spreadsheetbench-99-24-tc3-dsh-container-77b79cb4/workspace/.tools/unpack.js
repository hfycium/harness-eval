const fs = require('fs'), path = require('path');
const {readZip} = require('./zipread');
const {files} = readZip(process.argv[2]);
const out = process.argv[3];
for (const [n, d] of Object.entries(files)) {
  const p = path.join(out, n);
  fs.mkdirSync(path.dirname(p), {recursive:true});
  fs.writeFileSync(p, d);
}
console.log('unpacked', Object.keys(files).length);
