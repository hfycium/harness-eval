"""58296 local conditional diagnostics. Does not recalculate or award official scores."""
import argparse, hashlib, json, re, zipfile
from decimal import Decimal, InvalidOperation
from pathlib import Path
import xml.etree.ElementTree as ET

NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships','p':'http://schemas.openxmlformats.org/package/2006/relationships'}
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):
    with zipfile.ZipFile(p) as z:
        wb=ET.fromstring(z.read('xl/workbook.xml')); rel=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
        sheets=wb.find('m:sheets',NS); sheet=next(s for s in sheets if s.get('name')=='Sheet1')
        rid=sheet.get('{%s}id'%NS['r']); target=next(x.get('Target') for x in rel if x.get('Id')==rid)
        target=target.lstrip('/') if target.startswith('/') else 'xl/'+target
        xml=ET.fromstring(z.read(target)); cells={}
        for c in xml.findall('.//m:sheetData/m:row/m:c',NS):
            f=c.find('m:f',NS); v=c.find('m:v',NS)
            cells[c.get('r')]={'formula':None if f is None else f.text or '', 'formula_attributes':{} if f is None else dict(f.attrib), 'value':None if v is None or v.text is None else v.text,'type':c.get('t','n')}
        tables=[]
        for name in z.namelist():
            if re.fullmatch(r'xl/tables/table\d+\.xml',name):
                t=ET.fromstring(z.read(name)); tables.append({'name':t.get('name'),'displayName':t.get('displayName'),'ref':t.get('ref'),'columns':[c.get('name') for c in t.findall('m:tableColumns/m:tableColumn',NS)]})
        return cells,tables
def eqnum(a,b):
    try: return round(float(Decimal(a)),2)==round(float(Decimal(b)),2)
    except (TypeError,ValueError,InvalidOperation,OverflowError): return False
def classify_formula(formula,row,table_ok):
    if formula is None: return 'missing_formula'
    s=re.sub(r'\s+','',formula).upper()
    structured=f'SUMIFS(TABLE13[AMOUNT],TABLE13[DATE],">="&E{row},TABLE13[DATE],"<="&F{row})'.upper()
    absolute=f'SUMIFS($B$2:$B$89,$A$2:$A$89,">="&E{row},$A$2:$A$89,"<="&F{row})'.upper()
    if s in (structured,absolute): return 'recognized_reference_pattern' if table_ok else 'unknown_table_binding'
    return 'unrecognized_requires_review'
def assess(output,source,answer):
    out,ot=read(output); inp,it=read(source); ans,at=read(answer)
    target={'name':'Table13','displayName':'Table13','ref':'A1:B89','columns':['Date','Amount']}
    table_ok=target in ot and target in it
    refs=[f'{col}{r}' for col in 'AB' for r in range(2,90)]+[f'{col}{r}' for col in 'EF' for r in range(4,12)]
    differences=[{'cell':c,'input':inp.get(c),'output':out.get(c)} for c in refs if out.get(c)!=inp.get(c)]
    data_ok=not differences
    rows=[]
    for r in range(4,12):
        name=f'G{r}'; o=out.get(name,{}); a=ans.get(name,{})
        cache='unknown' if o.get('value') is None or a.get('value') is None else ('matched' if eqnum(o['value'],a['value']) else 'mismatch')
        rows.append({'cell':name,'formula':o.get('formula'),'formula_attributes':o.get('formula_attributes',{}),'formula_check':classify_formula(o.get('formula'),r,table_ok),'cached_value':o.get('value'),'reference_cached_value':a.get('value'),'cache_check':cache})
    return {'scope':'local_58296_conditional_v01','official_score':None,'source_sha256':sha(source),'answer_sha256':sha(answer),'output_sha256':sha(output),'table_metadata_matches_expected':table_ok,'source_referenced_cells_exact_unchanged':data_ok,'source_referenced_cells_exact_differences':differences,'rows':rows,'recalculated_value':'unknown_not_recalculated','formula_semantics':'conditional_pattern_match_not_general_equivalence','overall':'conditional_no_total'}
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--output',required=True); p.add_argument('--source',required=True); p.add_argument('--answer',required=True); a=p.parse_args(); print(json.dumps(assess(a.output,a.source,a.answer),ensure_ascii=False,indent=2))
