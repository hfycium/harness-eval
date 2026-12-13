"""Evaluate 565-19 D1:E1 preservation separately from official D2:E12."""
import argparse,hashlib,json,zipfile,xml.etree.ElementTree as ET
from pathlib import Path

NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
def values(path):
 with zipfile.ZipFile(path) as z:
  wb=ET.fromstring(z.read('xl/workbook.xml')); rel=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
  sheet=next(s for s in wb.find('m:sheets',NS) if s.get('name')=='Sheet1'); rid=sheet.get('{%s}id'%NS['r']); target=next(e.get('Target') for e in rel if e.get('Id')==rid); target=target.lstrip('/') if target.startswith('/') else 'xl/'+target
  strings=[]
  if 'xl/sharedStrings.xml' in z.namelist():
   st=ET.fromstring(z.read('xl/sharedStrings.xml')); strings=[''.join(x.text or '' for x in e.iter('{%s}t'%NS['m'])) for e in st.findall('m:si',NS)]
  x=ET.fromstring(z.read(target)); result={}
  for address in ('D1','E1'):
   c=x.find('.//m:sheetData/m:row/m:c[@r="'+address+'"]',NS)
   if c is None: result[address]=None; continue
   if c.find('m:f',NS) is not None: result[address]={'formula_present':True}; continue
   v=c.find('m:v',NS); typ=c.get('t')
   if typ=='inlineStr': result[address]=''.join(t.text or '' for t in c.findall('.//m:t',NS))
   elif v is None: result[address]=None
   elif typ=='s': result[address]=strings[int(v.text)]
   else: result[address]=v.text
  return result
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
 try:
  source=values(a.input); output=values(a.output); status='unknown' if any(isinstance(v,dict) for v in [*source.values(),*output.values()]) else ('passed' if source==output else 'failed')
  print(json.dumps({'scope':'565-header-local-not-official','status':status,'input_sha256':digest(a.input),'output_sha256':digest(a.output),'input':source,'output':output},ensure_ascii=False,indent=2))
 except (OSError,KeyError,ValueError,StopIteration,ET.ParseError,zipfile.BadZipFile) as e:
  print(json.dumps({'scope':'565-header-local-not-official','status':'blocked','reason':type(e).__name__}));raise SystemExit(2)
