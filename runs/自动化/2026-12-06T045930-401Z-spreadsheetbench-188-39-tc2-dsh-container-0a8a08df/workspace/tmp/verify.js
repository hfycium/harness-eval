const fs=require('fs'),zlib=require('zlib');
const buf=fs.readFileSync('/workspace/outputs/188-39_2_output.xlsx');
let eocd=-1;for(let i=buf.length-22;i>=0;i--){if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}}
if(eocd<0)throw new Error('no eocd');
const count=buf.readUInt16LE(eocd+10),cdOff=buf.readUInt32LE(eocd+16);let p=cdOff;const entries={};
for(let n=0;n<count;n++){
  if(buf.readUInt32LE(p)!==0x02014b50)throw new Error('bad cd');
  const method=buf.readUInt16LE(p+10),csize=buf.readUInt32LE(p+20),usize=buf.readUInt32LE(p+24),fnlen=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),lho=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+fnlen);
  const lfn=buf.readUInt16LE(lho+26),lel=buf.readUInt16LE(lho+28);const ds=lho+30+lfn+lel;
  const raw=buf.subarray(ds,ds+csize);const data=method===0?raw:zlib.inflateRawSync(raw);
  if(data.length!==usize)throw new Error('size mismatch '+name);
  entries[name]=data.toString('utf8');
  p+=46+fnlen+el+cl;
}
console.log('entries',Object.keys(entries).length,Object.keys(entries).join(', '));
const shared=[...entries['xl/sharedStrings.xml'].matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>[...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join(''));
const xml=entries['xl/worksheets/sheet2.xml'];
const cells={};
for(const rm of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)){
  for(const cm of rm[2].matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
    const inner=cm[3]||'';let v='';
    const im=inner.match(/<is>([\s\S]*?)<\/is>/);const vm=inner.match(/<v>([\s\S]*?)<\/v>/);
    if(im)v=[...im[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join('');else if(vm)v=shared[+vm[1]];
    cells[cm[1]]=v;
  }
}
const locs={2:'Ahmedabad',3:'Kolkata',4:'Secunderabad',5:'Vijaywada',6:'Lucknow',7:'Bengaluru',8:'Alwar',9:'Mysore',10:'Chennai',11:'Ludhiana',12:'Jaipur'};
for(let r=2;r<=12;r++)console.log(locs[r].padEnd(14),'|',String(cells['B'+r]).padEnd(18),'|',String(cells['C'+r]).padEnd(12),'|',cells['D'+r]);
const expected={
2:['Vidhya Nalawade','7768825777','vidhyan@gmail.com'],
3:['NA','NA','NA'],
4:['Priya Patil','9592887766','priyapatil.k@gmail.com'],
5:['NA','NA','NA'],
6:['NA','NA','NA'],
7:['Vivek Govekar','9999143233','vivekgovekar1@gmail.com'],
8:['Nagaraju Pokala','9425493385','nagarajup@yahoo.com'],
9:['NA','NA','NA'],
10:['Krishna Kiran P','9845267900','krishnap@gmail.com'],
11:['NA','NA','NA'],
12:['Hari Gunimini','7522944799','harigu.p@gmail.com']};
let ok=true;for(const [r,e] of Object.entries(expected)){['B','C','D'].forEach((c,i)=>{if(cells[c+r]!==e[i]){ok=false;console.error('MISMATCH',c+r,cells[c+r],'!=',e[i]);}});}
console.log(ok?'ALL EXPECTED VALUES MATCH':'FAILED');
if(!ok)process.exit(1);
