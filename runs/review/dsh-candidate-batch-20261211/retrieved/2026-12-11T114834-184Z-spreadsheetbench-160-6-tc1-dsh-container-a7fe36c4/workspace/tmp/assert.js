const fs=require('fs');
function parse(file){
  const x=fs.readFileSync(file,'utf8');
  const rows={};
  for(const rm of x.matchAll(/<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)){
    const cells={};
    for(const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const attrs=cm[1], inner=cm[2]||'';
      const ref=(attrs.match(/\br="([A-Z]+\d+)"/)||[])[1];
      const col=ref.replace(/\d+/,'');
      const t=(attrs.match(/\bt="([^"]+)"/)||[])[1]||'n';
      let v=null;
      if(t==='inlineStr'){const m=inner.match(/<t[^>]*>([\s\S]*?)<\/t>/); v=m?m[1]:'';}
      else {const m=inner.match(/<v>([\s\S]*?)<\/v>/); v=m?m[1]:null;}
      cells[col]=v;
    }
    rows[rm[1]]=cells;
  }
  return rows;
}
const inp=parse('tmp/extracted/xl/worksheets/sheet1.xml');
const out=parse('tmp/out_extracted/xl/worksheets/sheet1.xml');
let errs=[];
for(let r=2;r<=5;r++) for(const c of 'ABCDEFGHIJKL') if((inp[r]||{})[c]!==(out[r]||{})[c]) errs.push(`row${r}${c}`);
for(let r=12;r<=14;r++) for(const c of 'ABCDEFGHIJKL') if((inp[r]||{})[c]!==(out[r-6]||{})[c]) errs.push(`moved ${r}${c}`);
for(let r=9;r<=11;r++) if(out[r]) errs.push(`row ${r} still exists`);
for(let r=1;r<=1;r++) for(const c of 'ABCDEFGHIJKL') if((inp[r]||{})[c]!==(out[r]||{})[c]) errs.push(`header ${c}`);
console.log(errs.length? 'FAIL: '+errs.join(', ') : 'PASS: all headers/data preserved, rows 12-14 moved to 6-8, rows 9-11 absent');
