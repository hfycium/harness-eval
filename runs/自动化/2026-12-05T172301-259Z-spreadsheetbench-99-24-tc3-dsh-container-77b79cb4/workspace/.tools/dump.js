const fs=require('fs');
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
for (const f of ['sheet1','sheet2','sheet3']) {
  const s=fs.readFileSync('.tools/unpacked/xl/worksheets/'+f+'.xml','utf8');
  console.log('===== '+f+' =====');
  const rows=[...s.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)];
  for (const m of rows) {
    const rn=(m[1].match(/r="(\d+)"/)||[])[1];
    const cells=[...m[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(cm=>{
      const attrs=cm[1]; const inner=cm[2]||'';
      const ref=(attrs.match(/r="([A-Z]+\d+)"/)||[])[1];
      const t=(attrs.match(/t="([^"]+)"/)||[])[1]||'';
      let v='';
      if (t==='inlineStr') { const ts=[...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])); v=ts.join(''); }
      else { const vm=inner.match(/<v>([\s\S]*?)<\/v>/); v=vm?unesc(vm[1]):''; }
      const fm=inner.match(/<f[^>]*>([\s\S]*?)<\/f>/); if (fm) v='='+unesc(fm[1]);
      return ref+':'+v;
    });
    console.log('R'+rn+' | '+cells.join(' | '));
  }
}
