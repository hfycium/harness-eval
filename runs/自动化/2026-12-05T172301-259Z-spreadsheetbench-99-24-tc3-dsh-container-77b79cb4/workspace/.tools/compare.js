const {readZip} = require('./zipread');
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
function parseSheet(xml){
  const cells = new Map();
  for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attrs = m[1], inner = m[2] || '';
    const ref = (attrs.match(/r="([A-Z]+\d+)"/)||[])[1];
    const t = (attrs.match(/t="([^"]+)"/)||[])[1] || '';
    const s = (attrs.match(/s="(\d+)"/)||[])[1] || '';
    let v = null;
    if (t === 'inlineStr') v = [...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('');
    else { const vm = inner.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/); v = vm ? unesc(vm[1]) : null; }
    const fm = inner.match(/<f[^>]*>([\s\S]*?)<\/f>/);
    cells.set(ref, {t, s, v, f: fm ? unesc(fm[1]) : null});
  }
  return cells;
}
const A = readZip('inputs/3_99-24_input.xlsx').files;
const B = readZip('outputs/99-24_3_output.xlsx').files;
for (const [f, maxCol, maxRow] of [['sheet1','D',101],['sheet2','D',43],['sheet3','D',7]]) {
  const a = parseSheet(A['xl/worksheets/'+f+'.xml'].toString());
  const b = parseSheet(B['xl/worksheets/'+f+'.xml'].toString());
  let diffs = 0, count = 0;
  for (let r=1;r<=maxRow;r++) for (const c of ['A','B','C','D']) {
    const ref=c+r; const x=a.get(ref), y=b.get(ref); count++;
    const norm = z => z ? JSON.stringify(z) : 'MISSING';
    if (norm(x) !== norm(y)) { if(diffs<10) console.log('DIFF',f,ref,norm(x),norm(y)); diffs++; }
  }
  console.log(f, 'compared', count, 'cells, diffs', diffs);
}
