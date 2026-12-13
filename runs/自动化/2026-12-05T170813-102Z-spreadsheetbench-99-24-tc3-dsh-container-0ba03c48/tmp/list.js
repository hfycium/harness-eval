const {readZip}=require('/workspace/tmp/zip.js');
const z=readZip('/workspace/inputs/3_99-24_input.xlsx');
for(const e of z.entries) console.log(e.name, e.method, e.usize);
