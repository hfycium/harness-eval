const {readZip}=require('./zipread.js');
const {entries,extract}=readZip('outputs/536-37_1_output.xlsx');
const xml=extract(entries.find(e=>e.name==='xl/worksheets/sheet1.xml')).toString();
const rows={};const rowRe=/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;let m;
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
while((m=rowRe.exec(xml))){const r=+/r="(\d+)"/.exec(m[1])[1];const cells={};const cellRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c;while((c=cellRe.exec(m[2]||''))){const ref=/r="([A-Z]+\d+)"/.exec(c[1])[1];const is=/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(c[2]||'');cells[ref]=is?unesc(is[1]):'';}rows[r]=cells;}
const expected={
5:{B:'R'},6:{B:'R',C:'S',N:'U',S:'U2'},7:{J:'H',K:'HLW',N:'U'},
8:{B:'R',N:'U'},9:{B:'R',J:'H',K:'HLW',N:'U'},10:{B:'R',G:'PP',N:'U'},
11:{B:'R',N:'U'},12:{B:'R',C:'S',N:'U'},13:{AB:'TO, VR'},14:{B:'R',N:'U'},
15:{B:'R',N:'U'},16:{B:'R'},17:{N:'U'},18:{C:'S',N:'U',O:'UM',S:'U2'},
19:{B:'R',AB:'TO, VR'},20:{H:'V',P:'UV',AB:'TO, VR'},21:{B:'R',C:'S',N:'U'}
};
let bad=0;
for(let r=5;r<=21;r++){
  const exp=expected[r]||{};
  for(let i=2;i<=28;i++){
    let s='',n=i;while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26);}
    const ref=s+r;const got=rows[r][ref]||'';const want=exp[s]||'';
    if(got!==want){console.log('MISMATCH',ref,JSON.stringify(got),'expected',JSON.stringify(want));bad++;}
  }
}
console.log(bad?`${bad} mismatches`:'All 459 target cells B5:AB21 match expected values.');
