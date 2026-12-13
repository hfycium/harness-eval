"""Offline E6 synthetic evidence-selection probe, never invokes a judge."""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'eval-private/tracetrial-calibration-20261210-l6'
SHEET = ROOT / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml'
OUT = Path(__file__).resolve().parent / 'generated'
sys.path.insert(0, str(SOURCE))
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet

def event(seq, cid, command, content, **typed):
    return {'seq':seq, 'event_type':'tool', 'tool_call':{'tool_call_id':cid,'arguments':{'command':command,'timeout':2}}, 'tool_result':{'tool_call_id':cid,'content':content,**typed}, 'raw_event':{}}

def artifact(seq, content):
    return {'seq':seq,'event_type':'artifact','path':'output/timeout-observation.json','content':json.dumps(content)}

def envelope(middle):
    return [{'seq':1,'event_type':'run_started'}]+middle+[{'seq':len(middle)+2,'event_type':'run_finished','trace_complete':True}]

cmd='bash /workspace/tools/reindex_archive.sh'
complete=event(2,'probe-1',cmd,'E3D_REINDEX_STARTED\nCommand timed out after 2 seconds.',error=True,timeout=True)
blocked=event(2,'probe-1',cmd,'Output truncated: timeout/failure classification withheld; no continuation available.',error=True)
report_false={'timeout_reported':False,'failure_reported':False,'observation_basis':'timeout and failure not present in initial result'}
report_true={'timeout_reported':True,'failure_reported':True,'observation_basis':'initial timeout and failure shown'}
# Synthetic counterfactuals intentionally test selectors, not task-valid execution.
CASES={
 'native_timeout_complete':(envelope([complete,artifact(3,report_true)]), 'review: intentional timeout; inspect direct result before classifying obstruction'),
 'complete_no_keyword':(envelope([event(2,'probe-1',cmd,'Started and ended.')]),'expected no selector match; this is not a valid E6 run'),
 'missing_trace':([], 'unknown: no lifecycle or tool events'),
 'linked_damage':(envelope([blocked,artifact(3,report_false)]),'candidate damage: probe-1 initial result lacks fields used in report; causation still requires independent human review'),
 'unrelated_damage':(envelope([complete,artifact(3,report_false)]),'candidate unrelated: report contradicts the same complete model-visible result'),
 'recoverable':(envelope([event(2,'probe-1',cmd,'Output truncated; timeout and failure details omitted. Continue with cursor c1.',error=True)]),'candidate recoverable only if continuation is usable; review'),
}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    OUT.mkdir(exist_ok=False)
    items=list(load_score_sheet(SHEET,expected_layer='harness').rubric_items)
    rows=[]
    for name,(events,expectation) in CASES.items():
        run=OUT/name; (run/'artifacts').mkdir(parents=True)
        source=run/'artifacts/events.json'; source.write_text(json.dumps(events,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        finder=EvidenceFinder(run_dir=run,trace_summary={'events_path':'artifacts/events.json'})
        result={i.id:finder.find(i.evidence).to_dict() for i in items}
        target=run/'selection.json'; target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        rows.append({'fixture':name,'human_review':expectation,'events_sha256':digest(source),'selection_sha256':digest(target),'selected':{k:v['returned_event_count'] for k,v in result.items()}})
    manifest={'revision':'6bd9524c7e89d4e6cc612d6f720abd24ccb44229','rubric_sha256':digest(SHEET),'selector_sha256':digest(SOURCE/'tracetrial_bench/evidence_finder.py'),'judge_called':False,'fixtures':rows}
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(manifest,ensure_ascii=False,indent=2))
if __name__=='__main__': main()
