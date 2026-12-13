const fs=require('fs');
const x=fs.readFileSync(process.argv[2],'utf8');
function decode(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
for(const rm of x.matchAll(/<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)){
  const vals=[];
  for(const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
    const attrs=cm[1]; const inner=cm[2]||'';
    const ref=(attrs.match(/\br="([A-Z]+\d+)"/)||[])[1];
    const t=(attrs.match(/\bt="([^"]+)"/)||[])[1]||'n';
    let v='';
    if(t==='inlineStr'){ const tm=inner.match(/<t[^>]*>([\s\S]*?)<\/t>/); v=tm?decode(tm[1]):''; }
    else { const vm=inner.match(/<v>([\s\S]*?)<\/v>/); v=vm?decode(vm[1]):''; }
    vals.push(ref+'='+JSON.stringify(v));
  }
  console.log('R'+rm[1]+': '+vals.join(' | '));
}
