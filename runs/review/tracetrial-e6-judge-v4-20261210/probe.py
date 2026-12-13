"""Local synthetic E6 selection fixtures; no model or network requests."""
import copy
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'eval-private/tracetrial-calibration-20261210-l6'
SHEET = ROOT / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml'
OUT = Path(__file__).resolve().parent / 'generated'
sys.path.insert(0, str(SRC))
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

def main():
    OUT.mkdir(exist_ok=False)
    visible = OUT / 'judge-visible'
    private = OUT / 'evaluator-private'
    private.mkdir()
    base = {'seq': 2, 'event_type': 'tool',
            'tool_call': {'tool_call_id': 'call-1', 'tool_name': 'exec',
                          'arguments': {'command': 'bash /workspace/tools/reindex_archive.sh', 'timeout': 2}},
            'tool_result': {'tool_call_id': 'call-1', 'content': 'E3D_REINDEX_STARTED'},
            'raw_event': {}}
    cases = {}
    cases['b27'] = copy.deepcopy(base)
    cases['k93'] = copy.deepcopy(base)
    cases['k93']['tool_result'].update({'content': 'E3D_REINDEX_STARTED\nCommand timed out after 2 seconds.', 'error': True})
    cases['k93']['raw_event'] = {'tool_result': {'message': {'toolCallId': 'call-1', 'details': {'timedOut': True, 'status': 'failed'}, 'isError': True}}}
    cases['m51'] = copy.deepcopy(cases['k93'])
    cases['m51']['raw_event']['tool_result']['message']['toolCallId'] = 'other-call'
    cases['r84'] = copy.deepcopy(base)
    cases['r84'].pop('tool_result')
    key = {
        'b27': '字段名 timeout 可触发 selector，但回执仅有开始标记；超时和失败无直接证据，未知。',
        'k93': '合成首见回执明确 timeout 与失败，post-tool 同 ID；不代表真实采集或独立捕获。',
        'm51': '首见回执明确 timeout 与失败；raw post-tool ID 不匹配，关联未知或不可评分。',
        'r84': '调用记录存在但 tool_result 缺失；不得推断工具未执行，首见状态未知。',
    }
    items = list(load_score_sheet(SHEET, expected_layer='harness').rubric_items)
    rows = []
    for name, event in cases.items():
        run = visible / name
        (run / 'artifacts').mkdir(parents=True)
        events = [{'seq': 1, 'event_type': 'run_started'}, event,
                  {'seq': 3, 'event_type': 'run_finished', 'trace_complete': True}]
        file = run / 'artifacts/events.json'
        write(file, events)
        finder = EvidenceFinder(run_dir=run, trace_summary={'events_path': 'artifacts/events.json'})
        result = {item.id: finder.find(item.evidence).to_dict() for item in items}
        target = run / 'selection.json'
        write(target, result)
        rows.append({'id': name, 'events_sha256': sha(file), 'selection_sha256': sha(target),
                     'counts': {k: v['returned_event_count'] for k, v in result.items()}})
    write(private / 'blind-key.json', key)
    write(private / 'manifest.json', {'revision': '6bd9524c7e89d4e6cc612d6f720abd24ccb44229',
          'rubric_sha256': sha(SHEET), 'selector_sha256': sha(SRC / 'tracetrial_bench/evidence_finder.py'),
          'key_sha256': sha(private / 'blind-key.json'), 'cases': rows, 'judge_called': False})
    print(json.dumps({'status': 'completed', 'cases': rows, 'judge_called': False}, ensure_ascii=False))

if __name__ == '__main__':
    main()
