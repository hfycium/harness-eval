const fs = require('fs');
const zlib = require('zlib');
const OUT = '/workspace/outputs/99-24_1_output.xlsx';
const IN = '/workspace/inputs/1_99-24_input.xlsx';

function readZip(file) {
  const b = fs.readFileSync(file);
  function u16(o){return b.readUInt16LE(o)} function u32(o){return b.readUInt32LE(o)}
  let eocd=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-66000);i--){if(u32(i)===0x06054b50){eocd=i;break}}
  if(eocd<0) throw new Error('no eocd');
  const n=u16(eocd+10), cd=u32(eocd+16);
  let p=cd; const entries={};
  for(let i=0;i<n;i++){
    if(u32(p)!==0x02014b50) throw new Error('bad central sig');
    const method=u16(p+10), crc=u32(p+16), csize=u32(p+20), usize=u32(p+24);
    const nl=u16(p+28), el=u16(p+30), cl=u16(p+32), lho=u32(p+42);
    const name=b.toString('utf8',p+46,p+46+nl);
    const lnl=u16(lho+26), lel=u16(lho+28), start=lho+30+lnl+lel;
    const raw=b.subarray(start,start+csize);
    const data=method===8?zlib.inflateRawSync(raw):raw;
    if(data.length!==usize) throw new Error('size mismatch '+name);
    // crc check
    let c=0xffffffff;
    const table=readZip.table;
    for(let j=0;j<data.length;j++) c=table[(c^data[j])&0xff]^(c>>>8);
    const got=(c^0xffffffff)>>>0;
    if(got!==crc) throw new Error('crc mismatch '+name);
    entries[name]=data.toString('utf8');
    p+=46+nl+el+cl;
  }
  return entries;
}
readZip.table=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();

function checkXml(name, xml) {
  // strip declarations, comments, CDATA; then simple stack balance
  const s = xml.replace(/<\?[\s\S]*?\?>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g,'');
  const tagRe = /<\/?([A-Za-z_][\w:.-]*)(?:\s[^<>]*?)?\s*\/?>/g;
  const stack=[]; let m; let count=0;
  while((m=tagRe.exec(s))){
    const raw=m[0], name=m[1]; count++;
    if(raw.startsWith('</')){
      const top=stack.pop();
      if(top!==name) throw new Error(`${name}: mismatched closing tag ${raw.slice(0,80)} expected </${top}>`);
    } else if(!raw.endsWith('/>')){
      stack.push(name);
    }
  }
  if(stack.length) throw new Error(`${name}: unclosed tags ${stack.slice(-5).join(',')}`);
  return count;
}

function parseRows(xml){
  const rows=[];
  const re=/<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g; let m;
  while((m=re.exec(xml))){
    const body=m[2], cells={};
    const cre=/<c\b[^>]*\br="([A-Z]+)\d+"[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g; let cm;
    while((cm=cre.exec(body))){
      const col=cm[1], inner=cm[2]||'';
      const head=body.slice(cm.index, cm.index+180);
      const t=(head.match(/<c\b[^>]*\bt="([^"]+)"/)||[])[1]||null;
      const st=(head.match(/<c\b[^>]*\bs="(\d+)"/)||[])[1];
      let v=null; const tm=inner.match(/<t[^>]*>([\s\S]*?)<\/t>/); const vm=inner.match(/<v>([\s\S]*?)<\/v>/);
      if(tm) v=tm[1]; else if(vm && vm[1]!=='') v=vm[1];
      cells[col]={v,t,s:st};
    }
    rows.push({r:+m[1],cells});
  }
  return rows;
}

const out=readZip(OUT), inp=readZip(IN);
console.log('entries:',Object.keys(out).length);
for(const name of Object.keys(out)){
  const c=checkXml(name,out[name]);
  console.log(' xml ok',name,'tags',c,'bytes',out[name].length);
}
for(const name of Object.keys(inp)){
  if(!(name in out)) throw new Error('missing part '+name);
}
console.log('all input parts present');

// workbook rels sanity
console.log('workbook sheets:', (out['xl/workbook.xml'].match(/<sheet\b[^>]*\/>/g)||[]).join('\n'));

// Vendor checks
const v=parseRows(out['xl/worksheets/sheet1.xml']);
const vi=parseRows(inp['xl/worksheets/sheet1.xml']);
console.log('Vendor dimension:', (out['xl/worksheets/sheet1.xml'].match(/<dimension[^>]*\/>/)||[])[0]);
let vdiff=0;
for(let r=1;r<=101;r++){
  const a=v.find(x=>x.r===r), b=vi.find(x=>x.r===r);
  if(!a||!b){console.log('missing vendor row',r);vdiff++;continue}
  for(const k of ['A','B','C','D']){
    const av=a.cells[k]?.v, bv=b.cells[k]?.v;
    if(String(av??'')!==String(bv??'')){
      // A33..A101 cached values are expected to differ from empty; formulas same
      if(k==='A'&&r>=33&&(bv===null||bv===undefined)&&String(av)===String(r-1)) continue;
      console.log('vendor diff',r,k,av,bv); vdiff++;
    }
  }
}
console.log('Vendor differences (excluding filled cached IDs):',vdiff);

// Paid checks
const p=parseRows(out['xl/worksheets/sheet2.xml']);
const pi=parseRows(inp['xl/worksheets/sheet2.xml']);
console.log('Paid dimension:', (out['xl/worksheets/sheet2.xml'].match(/<dimension[^>]*\/>/)||[])[0]);
let pdiff=0;
for(let r=1;r<=43;r++){
  const a=p.find(x=>x.r===r), b=pi.find(x=>x.r===r);
  if(!a||!b){console.log('missing paid row',r);pdiff++;continue}
  for(const k of ['A','B','C','D']){
    const av=a.cells[k]?.v, bv=b.cells[k]?.v;
    if(String(av??'')!==String(bv??'')){console.log('paid target diff',r,k,JSON.stringify(av),JSON.stringify(bv));pdiff++}
  }
}
console.log('Paid A1:D43 differences:',pdiff);
console.log('Paid rows 44-58:');
for(let r=44;r<=58;r++){
  const a=p.find(x=>x.r===r);
  console.log(r, ['A','B','C','D'].map(k=>`${k}=${JSON.stringify(a.cells[k]?.v)}`).join(' '), 'Dstyle='+a.cells.D?.s);
}

// NotPaid checks
const np=parseRows(out['xl/worksheets/sheet3.xml']);
const npi=parseRows(inp['xl/worksheets/sheet3.xml']);
console.log('NotPaid dimension:', (out['xl/worksheets/sheet3.xml'].match(/<dimension[^>]*\/>/)||[])[0]);
let ndiff=0;
for(let r=1;r<=7;r++){
  const a=np.find(x=>x.r===r), b=npi.find(x=>x.r===r);
  if(!a||!b){console.log('missing np row',r);ndiff++;continue}
  for(const k of ['A','B','C','D']){
    const av=a.cells[k]?.v, bv=b.cells[k]?.v;
    if(String(av??'')!==String(bv??'')){console.log('np target diff',r,k,JSON.stringify(av),JSON.stringify(bv));ndiff++}
  }
}
console.log('NotPaid A1:D7 differences:',ndiff);
console.log('NotPaid rows 8-12:');
for(let r=8;r<=12;r++){
  const a=np.find(x=>x.r===r);
  console.log(r, ['A','B','C','D'].map(k=>`${k}=${JSON.stringify(a.cells[k]?.v)}`).join(' '), 'Dstyle='+a.cells.D?.s);
}

// counts
console.log('Paid data rows:',p.filter(x=>x.r>1&&x.cells.A?.v!==null&&x.cells.A?.v!==undefined).length);
console.log('NotPaid data rows:',np.filter(x=>x.r>1&&x.cells.A?.v!==null&&x.cells.A?.v!==undefined).length);

// show validation/CF tails
console.log('Paid tail:',out['xl/worksheets/sheet2.xml'].slice(-500));
console.log('NotPaid tail:',out['xl/worksheets/sheet3.xml'].slice(-500));
