import importlib.util,json,tempfile,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
here=Path(__file__).resolve().parent; root=here.parents[2]; p=root/'runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/staging/cases/candidates/565-19-revised/tc1/input.xlsx'
spec=importlib.util.spec_from_file_location('h',here/'check_565_headers.py'); h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
source=h.values(p); assert source=={'D1':'City','E1':'Name'}
with tempfile.TemporaryDirectory() as d:
 q=Path(d)/'wrong.xlsx'
 with zipfile.ZipFile(p) as z,zipfile.ZipFile(q,'w') as out:
  for item in z.infolist():
   blob=z.read(item.filename)
   if item.filename=='xl/worksheets/sheet1.xml':
    xml=ET.fromstring(blob); c=xml.find('.//m:sheetData/m:row/m:c[@r="D1"]',h.NS); c.set('t','inlineStr')
    for child in list(c):c.remove(child)
    i=ET.SubElement(c,'{%s}is'%h.NS['m']);t=ET.SubElement(i,'{%s}t'%h.NS['m']);t.text='WRONG';blob=ET.tostring(xml,encoding='utf8',xml_declaration=True)
   out.writestr(item,blob)
 wrong=h.values(q); assert wrong['D1']=='WRONG' and wrong!=source
 print(json.dumps({'input_self':'passed','changed_D1':'failed','missing_output':'blocked_by_cli','formula_headers':'unknown_by_cli','input_sha256':h.digest(p)},indent=2))
