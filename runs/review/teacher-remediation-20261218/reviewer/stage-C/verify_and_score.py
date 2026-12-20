"""Run the pinned official comparator against anonymous Stage B artifacts."""
import hashlib, importlib.util, json
from pathlib import Path
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('official',HERE/'evaluator/evaluation.py')
official=importlib.util.module_from_spec(spec);spec.loader.exec_module(official)
EXPECTED='772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    evaluator=HERE/'evaluator/evaluation.py'
    if sha(evaluator)!=EXPECTED:raise SystemExit('ERROR pinned evaluator SHA mismatch')
    mapping=json.loads((HERE/'blind-instance-map.json').read_text(encoding='utf-8'))
    rows=[]
    for item in mapping:
        n=int(item['instance'][-1]); answer=HERE/'answers'/f'tc{n}-answer.xlsx'; artifact=HERE.parent/'stage-B'/'artifacts'/f"{item['blind_id']}.xlsx"
        passed, detail=official.compare_workbooks(str(answer),str(artifact),'Sheet-Level Manipulation','A1:F7')
        rows.append({'blind_id':item['blind_id'],'official_result':'passed' if passed else 'failed','detail':detail,'artifact_sha256':sha(artifact)})
    out={'comparator_revision':'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2','comparator_sha256':sha(evaluator),'rows':rows}
    (HERE/'official-recalculation.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8')
    print(f"OK rows={len(rows)} passed={sum(x['official_result']=='passed' for x in rows)}")
if __name__=='__main__':main()
