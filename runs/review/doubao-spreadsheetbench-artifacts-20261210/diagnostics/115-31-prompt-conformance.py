import json,re
from pathlib import Path
from openpyxl import load_workbook
root=Path('.')
items=[('tc1','115-31_1_output.xlsx'),('tc2','115-31_2_output.xlsx'),('tc3','115-31_3_output.xlsx')]
for tc,name in items:
 inp=root/f'runs/review/spreadsheetbench-manual-candidates-20261209/115-31/{tc}/input.xlsx'
 out=root/f'runs/review/doubao-spreadsheetbench-artifacts-20261210/115-31/{tc}/{name}'
 wi=load_workbook(inp,data_only=True);wo=load_workbook(out,data_only=True)
 mismatches=[]
 for row in range(1,9):
  src=wi['CS'][f'B{row}'].value
  got=wo['CS'][f'B{row}'].value
  if src!=got:mismatches.append(f'CS!B{row}: source unchanged violated')
  expected=src if row==1 else (re.search(r'\(([^()]*)\)',str(src)).group(1) if re.search(r'\(([^()]*)\)',str(src)) else None)
  actual=wo['S'][f'B{row}'].value
  if expected!=actual:mismatches.append(f'S!B{row}: prompt expected {expected!r}, got {actual!r}')
 result={'task_id':'115-31','instance':tc,'check_kind':'prompt_conformance_only','status':'passed' if not mismatches else 'failed','official_score_status':'failed','official_mismatch':'S!B1 prompt says copy CS!B1 (Names); pinned answer expects code','mismatches':mismatches}
 (root/f'runs/review/doubao-spreadsheetbench-artifacts-20261210/diagnostics/115-31-{tc}-prompt-conformance.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({'instance':tc,'prompt_conformance':result['status'],'mismatches':mismatches},ensure_ascii=False))
