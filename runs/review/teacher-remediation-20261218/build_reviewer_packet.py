"""Build staged, hash-manifested copies from the existing read-only review kit."""
import hashlib, json, shutil, zipfile, re
from xml.etree import ElementTree as ET
from pathlib import Path

ROOT=Path(__file__).resolve().parent
SRC=ROOT.parent/'spreadsheetbench-493-18-independent-review-kit-20261213'
OUT=ROOT/'reviewer'
def sha(p):
 h=hashlib.sha256(); h.update(p.read_bytes()); return h.hexdigest()
def copy(src,dst):
 dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(src,dst)

def main():
 a=OUT/'stage-A'; b=OUT/'stage-B'; c=OUT/'stage-C'; admin=ROOT/'admin-only'
 for phase in (a,b,c,admin): phase.mkdir(parents=True,exist_ok=True)
 # Stage A carries task text and input workbooks only. No answer, scores or products.
 for n in range(1,4):
  copy(SRC/'inputs/prompts'/f'prompt-tc{n}.md',a/'task'/f'tc{n}-prompt.md')
  copy(SRC/'inputs'/f'{n}_493-18_input.xlsx',a/'inputs'/f'tc{n}-input.xlsx')
 (a/'independent-judgment-form.md').write_text('# 阶段 A 独立题意判定表\n\n评审者代号：____ 日期时间：____\n\n| 实例 | 连续上移是否必要（是/否/不确定） | 题意歧义及依据 | 建议判分规则 |\n|---|---|---|---|\n| tc1 | | | |\n| tc2 | | | |\n| tc3 | | | |\n\n锁定时间：____ 文件 SHA-256：____\n',encoding='utf-8')
 (a/'MESSAGE-TO-REVIEWER.txt').write_text('请先只阅读本阶段目录。依据原始题面和输入，独立判断是否要求将保留记录连续上移到顶部，指出题意歧义并写下建议评分规则。请勿查找产品、答案或历史成绩。完成判定表后保存原文件哈希并回传管理人，再等待阶段 B。预计 8–10 分钟。',encoding='utf-8')
 # Stage B uses opaque random order labels, with the mapping withheld until C.
 manifest=json.loads((SRC/'manifest.json').read_text(encoding='utf-8'))
 products={'dsh':'dsh','codex':'codex','workbuddy':'workbuddy','doubao':'doubao-work','yuanbao':'yuanbao-web-manual'}
 entries=[]
 for p,folder in products.items():
  for n in range(1,4):
   alias=f'R{len(entries)+1:02d}'
   source=SRC/'outputs'/folder/f'493-18_{n}_output.xlsx'
   target=b/'artifacts'/f'{alias}.xlsx';copy(source,target)
   entries.append({'blind_id':alias,'product':p,'instance':f'tc{n}','source':f'outputs/{folder}/493-18_{n}_output.xlsx','source_sha256':sha(source),'copy_sha256':sha(target),'metadata_identity_risk':'workbook content and metadata were not rewritten; reviewer may infer product'})
 # Deterministic shuffled order, independent of product grouping.
 order=['R08','R02','R14','R05','R11','R01','R15','R04','R10','R06','R12','R03','R09','R13','R07']
 (b/'review-order.json').write_text(json.dumps(order,indent=2)+'\n',encoding='utf-8')
 (admin/'sealed-product-mapping.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 (admin/'historical-score-and-decision.json').write_text(json.dumps({'official_raw':'11/15','project_retrospective':'14/15','project_rule':'accept four pure layout differences and zero the confirmed Doubao tc3 contamination','frozen_at':'2026-12-18','release_only_after_stage_C_lock':True},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 (c/'blind-instance-map.json').write_text(json.dumps([{'blind_id':e['blind_id'],'instance':e['instance']} for e in entries],indent=2)+'\n',encoding='utf-8')
 (b/'itemwise-judgment-form.md').write_text('# 阶段 B 匿名逐项判断表\n\nA 阶段已锁定：____。身份猜测及依据：____。\n\n| 顺序 | 匿名编号 | pass/fail/unknown | 具体单元格证据 | 是否猜测产品及依据 |\n|---:|---|---|---|---|\n'+''.join(f'| {i} | {alias} | | | |\n' for i,alias in enumerate(order,1))+'\n锁定时间：____ 文件 SHA-256：____\n',encoding='utf-8')
 (b/'MESSAGE-TO-REVIEWER.txt').write_text('阶段 A 已锁定后，请按 review-order.json 的顺序检查 artifacts/Rxx.xlsx。只使用阶段 A 写下的规则，不查答案或运行比较器。对每份产物填写逐项判断表，指出 A1:F7 中的具体差异，并记录是否猜出产品身份及依据。完成后锁定表格、记录时间与哈希，再向管理人索取阶段 C。预计 15–20 分钟。工作簿内部元数据未清洗，盲态有限，请据实披露身份猜测。',encoding='utf-8')
 (c/'official-comparison-form.md').write_text('# 阶段 C 官方复算对照表\n\n| 匿名编号 | 独立判断 | 官方比较器结果 | 是否一致 | 差异说明 |\n|---|---|---|---|---|\n'+''.join(f'| {e["blind_id"]} | | | | |\n' for e in entries)+'\n解盲后补充意见（不得覆盖 A/B）：____\n',encoding='utf-8')
 (c/'MESSAGE-TO-REVIEWER.txt').write_text('阶段 B 表格已经锁定后再操作。运行 `python verify_and_score.py`，将 official-recalculation.json 结果填入对照表，并逐项解释与 A/B 判断的差异。你完成独立判断后，管理人会另行告知产品映射和历史项目口径。请不要用阶段 C 信息改写 A/B 原表，补充意见另列。预计 5–10 分钟。',encoding='utf-8')
 copy(SRC/'evaluator/evaluation.py',c/'evaluator/evaluation.py')
 copy(SRC/'evaluator/requirements.txt',c/'evaluator/requirements.txt')
 # The stage-C comparator wrapper is authored in this remediation package.
 for n in range(1,4):copy(SRC/'evaluator/reference-answers'/f'{n}_493-18_answer.xlsx',c/'answers'/f'tc{n}-answer.xlsx')
 # Audit Stage A text and filenames for accidental labels/results. Record B OOXML
 # identity-bearing metadata for the manager, without altering workbook bytes.
 leaked=[]
 for f in a.rglob('*'):
  if f.is_file():
   txt=f.name+(f.read_text(encoding='utf-8',errors='ignore') if f.suffix=='.md' or f.suffix=='.txt' else '')
   if re.search(r'\b(DSH|Codex|WorkBuddy|Doubao|Yuanbao|11/15|14/15|official|expected-results)\b',txt,re.I):leaked.append(str(f.relative_to(OUT)))
 meta=[]
 for e in entries:
  p=b/'artifacts'/f"{e['blind_id']}.xlsx"; values={}
  with zipfile.ZipFile(p) as z:
   for name in ('docProps/core.xml','docProps/app.xml','docProps/custom.xml'):
    if name in z.namelist():
     raw=z.read(name); text=raw.decode('utf-8',errors='replace')
     if re.search(r'dsh|codex|workbuddy|doubao|yuanbao|deepseek|bytedance|tencent',text,re.I):values[name]='contains identity-like string'
     else:values[name]='metadata present; no known product string detected'
  meta.append({'blind_id':e['blind_id'],'sha256':sha(p),'identity_risk':values or 'no standard identity metadata parts'})
 (admin/'release-leakage-audit.json').write_text(json.dumps({'stage_a_leaks':leaked,'stage_a_pass':not leaked,'stage_b_metadata':meta,'note':'Metadata-only inspection; content and original workbook bytes unchanged.'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 files=[]
 for phase in (a,b,c):
  for f in sorted(phase.rglob('*')):
   if f.is_file() and '__pycache__' not in f.parts and f.suffix!='.pyc':files.append({'path':f.relative_to(OUT).as_posix(),'sha256':sha(f),'bytes':f.stat().st_size})
 (OUT/'packet-manifest.json').write_text(json.dumps({'built_at':'2026-12-18','source_kit':'runs/review/spreadsheetbench-493-18-independent-review-kit-20261213','files':files},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(f'OK stageA={len(list(a.rglob("*.*")))} stageB=15 stageC={len(list(c.rglob("*.*")))} hashes={len(files)}')
if __name__=='__main__':main()
