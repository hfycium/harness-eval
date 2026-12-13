const fs=require('fs');
const s=fs.readFileSync('y/xl/worksheets/sheet1.xml','utf8');
for(let r=5;r<=21;r++){
  const m=s.match(new RegExp('<row\\b[^>]*\\br="'+r+'"[^>]*>([\\s\\S]*?)<\\/row>'));
  if(!m){console.log('MISSING ROW',r);continue;}
  const refs=[...m[1].matchAll(/<c\b[^>]*\br="([A-Z]+\d+)"/g)].map(x=>x[1]);
  const set=new Set(refs);
  const expected=['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB'].map(c=>c+r);
  const missing=expected.filter(x=>!set.has(x));
  const dup=refs.filter((x,i)=>refs.indexOf(x)!==i);
  console.log('row',r,'cells',refs.length,'missing',missing.join(',')||'none','dups',dup.join(',')||'none');
}
const styles=fs.readFileSync('y/xl/styles.xml','utf8');
const count=+styles.match(/<cellXfs count="(\d+)"/)[1];
const used=[...s.matchAll(/<c\b[^>]*\bs="(\d+)"/g)].map(x=>+x[1]);
console.log('cellXfs',count,'maxStyleUsed',Math.max(...used),'outOfRange',used.filter(x=>x>=count).length);
