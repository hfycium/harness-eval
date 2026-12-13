const {readZip,extract}=require('./zipread.js');
function decodeEnt(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,d)=>String.fromCharCode(+d)).replace(/&amp;/g,'&');}
function parseSheet(xml){
  const rows={};
  const rowRe=/<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b([^>]*)\/>/g;
  let m;
  while((m=rowRe.exec(xml))){
    const attrs=(m[1]!==undefined?m[1]:m[3])||'';
    const r=+(/r="(\d+)"/.exec(attrs)||[])[1];
    const body=m[2]||'';
    const cells={};
    const cRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while((cm=cRe.exec(body))){
      const a=cm[1]||''; const inner=cm[2]||'';
      const ref=(/r="([A-Z]+\d+)"/.exec(a)||[])[1];
      const t=(/t="([^"]+)"/.exec(a)||[])[1];
      const s=(/s="(\d+)"/.exec(a)||[])[1];
      let val=null;
      if(t==='inlineStr'){
        const tm=/<is>([\s\S]*?)<\/is>/.exec(inner);
        if(tm){ let texts=[...tm[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>decodeEnt(x[1])); val=texts.join(''); }
        else val='';
      } else if(t==='str'){
        const tm=/<v>([\s\S]*?)<\/v>/.exec(inner); val=tm?decodeEnt(tm[1]):'';
      } else if(t==='s'){
        const tm=/<v>([\s\S]*?)<\/v>/.exec(inner); val=tm?+tm[1]:null;
      } else {
        const tm=/<v>([\s\S]*?)<\/v>/.exec(inner); val=tm?decodeEnt(tm[1]):null;
        if(val!==null && val!=='' && !isNaN(+val)) val=+val;
      }
      cells[ref]={v:val,t,s};
    }
    rows[r]={attrs,cells};
  }
  return rows;
}
module.exports={readZip,extract,parseSheet,decodeEnt};
