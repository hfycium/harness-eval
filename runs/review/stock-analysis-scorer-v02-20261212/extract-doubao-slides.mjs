#!/usr/bin/env node
// Read-only extraction of slide-linked media and text from the recovered Doubao PPTX.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
const deck=process.argv[2], out=process.argv[3];
if(!deck||!out){console.error('Usage: node extract-doubao-slides.mjs <pptx> <output-dir>');process.exit(2)}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function zipEntries(file){const b=fs.readFileSync(file),min=Math.max(0,b.length-0xffff-22);let end=-1;for(let i=b.length-22;i>=min;i--)if(b.readUInt32LE(i)===0x06054b50){end=i;break}if(end<0)throw Error('zip_eocd_missing');const n=b.readUInt16LE(end+10);let c=b.readUInt32LE(end+16);const map=new Map();for(let j=0;j<n;j++){if(b.readUInt32LE(c)!==0x02014b50)throw Error('bad_zip_directory');const m=b.readUInt16LE(c+10),size=b.readUInt32LE(c+20),nl=b.readUInt16LE(c+28),el=b.readUInt16LE(c+30),cl=b.readUInt16LE(c+32),off=b.readUInt32LE(c+42),name=b.subarray(c+46,c+46+nl).toString('utf8'),ll=b.readUInt16LE(off+26),le=b.readUInt16LE(off+28),start=off+30+ll+le,d=b.subarray(start,start+size);map.set(name,m===0?d:m===8?inflateRawSync(d):(()=>{throw Error(`zip_method_${m}`)})());c+=46+nl+el+cl}return map}
const xmlDecode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
const z=zipEntries(deck);fs.mkdirSync(out,{recursive:true});
const pres=z.get('ppt/presentation.xml').toString('utf8'), presentationRels=z.get('ppt/_rels/presentation.xml.rels').toString('utf8');
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
const relById=new Map([...presentationRels.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)].map(m=>{const a=attrs(m[1]);return[a.Id,a.Target]}));
const slideIds=[...pres.matchAll(/<p:sldId\b([^>]*)\/?\s*>/g)].map(m=>attrs(m[1]));
const slides=[];
for(let i=0;i<slideIds.length;i++){
 const target=relById.get(slideIds[i]['r:id']), slidePart=path.posix.normalize(path.posix.join('ppt',target.replace(/^\//,''))), xml=z.get(slidePart)?.toString('utf8');if(!xml)throw Error(`slide_missing:${slidePart}`);
 const relPart=path.posix.join(path.posix.dirname(slidePart),'_rels',`${path.posix.basename(slidePart)}.rels`), relXml=z.get(relPart)?.toString('utf8')||'';
 const mediaRels=new Map([...relXml.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)].map(m=>{const a=attrs(m[1]);return[a.Id,path.posix.normalize(path.posix.join(path.posix.dirname(slidePart),a.Target.replace(/^\//,'')))]}));
 const texts=[...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map(m=>xmlDecode(m[1])).filter(t=>t.trim());
 const embeds=[...xml.matchAll(/<a:blip\b[^>]*\br:embed="([^"]+)"[^>]*\/?\s*>/g)].map(m=>m[1]);const images=[];
 for(let j=0;j<embeds.length;j++){const part=mediaRels.get(embeds[j]);const bytes=z.get(part);if(!bytes)throw Error(`media_missing:${part}`);const ext=path.posix.extname(part)||'.bin',file=`slide-${String(i+1).padStart(2,'0')}-image-${j+1}${ext}`,dest=path.join(out,file);fs.writeFileSync(dest,bytes);images.push({path:dest,package_part:part,sha256:hash(bytes),bytes:bytes.length})}
 slides.push({position:i+1,package_part:slidePart,title:texts.slice(0,4).join(' '),text:texts.join(' '),images});
}
const report={source:{path:path.resolve(deck),sha256:hash(fs.readFileSync(deck))},slide_count:slides.length,slides};fs.writeFileSync(path.join(out,'extraction-manifest.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
