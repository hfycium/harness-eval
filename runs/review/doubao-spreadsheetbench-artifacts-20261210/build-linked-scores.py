import json, re, pathlib, subprocess, sys
root = pathlib.Path('runs/review/doubao-spreadsheetbench-artifacts-20261210')
entries = [
 ('115-31','tc1','doubao-manual-20261210-103824-115-31-tc1'),
 ('115-31','tc2','doubao-manual-20261210-104013-115-31-tc2'),
 ('115-31','tc3','doubao-manual-20261210-104211-115-31-tc3'),
 ('283-7','tc1','doubao-manual-preexisting-283-7-tc1'),
 ('283-7','tc2','doubao-manual-20261210-104345-283-7-tc2'),
 ('283-7','tc3','doubao-manual-20261210-104632-283-7-tc3'),
]
for task, tc, rid in entries:
    raw_path = root/'official-scores-final'/task/tc/'score.json'
    raw_text = raw_path.read_text(encoding='utf-8-sig')
    # Repair invalid Windows-path escaping in the legacy raw JSON for parsing only.
    repaired = re.sub(r'(?m)^\s*"path":.*$', '    "path": "PATH_PLACEHOLDER",', raw_text)
    obj = json.loads(repaired)
    idx = int(tc[2:])
    obj['evaluator']['path'] = 'public/spreadsheetbench/evaluation/evaluation.py'
    if task == '115-31':
        obj['answer']['path'] = f'runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/eval-side/answers/{task}/{tc}/answer.xlsx'
    else:
        obj['answer']['path'] = f'runs/isolated/spreadsheetbench-discrimination-pilot-20261208/eval-private/answers/{task}/{tc}/answer.xlsx'
    obj['output']['path'] = f'runs/review/doubao-spreadsheetbench-artifacts-20261210/{task}/{tc}/{task.replace("-", "_")}_{idx}_output.xlsx'
    obj['run_id'] = rid
    obj['run_id_kind'] = 'evaluator_assigned_archive_id; product conversation id unavailable'
    obj['raw_score_ref'] = str(raw_path).replace('\\','/')
    dst = root/'official-scores-linked'/task/tc/'score-with-archive-run-id.json'
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
cmd = [sys.executable, 'automation开发/scorers/aggregate-spreadsheetbench-task.py', '--task-id','283-7','--scores']
cmd += [str(root/'official-scores-linked'/'283-7'/tc/'score-with-archive-run-id.json') for tc in ('tc1','tc2','tc3')]
cmd += ['--output',str(root/'official-scores-linked'/'283-7'/'task-score.json')]
subprocess.run(cmd, check=True)
