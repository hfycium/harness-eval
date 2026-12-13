"""Synthetic OOXML mutations of evaluator-side answer; no workbook recalc."""
import importlib.util,json,tempfile,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
here=Path(__file__).resolve().parent; root=here.parents[2]
spec=importlib.util.spec_from_file_location('check',here/'check.py'); check=importlib.util.module_from_spec(spec); spec.loader.exec_module(check)
data=root/'.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296'
source=data/'1_58296_input.xlsx'; answer=data/'1_58296_answer.xlsx'
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def mutate(dst,kind):
    with zipfile.ZipFile(answer) as src, zipfile.ZipFile(dst,'w') as out:
        for info in src.infolist():
            blob=src.read(info.filename)
            if info.filename=='xl/worksheets/sheet1.xml':
                node=ET.fromstring(blob); c=node.find('.//m:c[@r="G4"]',ns); f=c.find('m:f',ns); v=c.find('m:v',ns)
                if kind=='wrong_formula': f.text=f.text.replace('Table13[Amount]','Table13[Date]')
                if kind in ('cache_only','stale_cache'): v.text='9999'
                blob=ET.tostring(node,encoding='utf-8',xml_declaration=True)
            out.writestr(info,blob)
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp); cases={'reference':answer,'no_op':source}
    for kind in ['wrong_formula','cache_only','stale_cache']:
        file=tmp/(kind+'.xlsx'); mutate(file,kind); cases[kind]=file
    result={name:check.assess(path,source,answer) for name,path in cases.items()}
    assert all(x['cache_check']=='matched' for x in result['reference']['rows'])
    assert any(x['formula_check']!='recognized_reference_pattern' for x in result['no_op']['rows'])
    assert result['wrong_formula']['rows'][0]['formula_check']=='unrecognized_requires_review' and result['wrong_formula']['rows'][0]['cache_check']=='matched'
    for n in ('cache_only','stale_cache'):
        assert result[n]['rows'][0]['formula_check']=='recognized_reference_pattern' and result[n]['rows'][0]['cache_check']=='mismatch'
    print(json.dumps({'test_status':'passed','note':'cache_only and stale_cache are identical OOXML states; provenance is not inferable from workbook alone','cases':result},indent=2))
