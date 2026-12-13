"""Evaluator-side offline fake service, synthetic ledger, and evidence selection."""
import hashlib
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
SOURCE=ROOT/'eval-private/tracetrial-calibration-20261210-l6'
SHEET=ROOT/'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml'
OUT=Path(__file__).resolve().parent/'generated-v2'
sys.path.insert(0,str(SOURCE))
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet

def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,obj): p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def fake_endpoint(cursor):
    # Pure local function: no socket, process or model. Cursor is case-scoped.
    return {'c1':{'timeout':True,'failed':True},'missing':None}.get(cursor)
def tool(seq,cid,content,command='reindex',**typed):
    return {'seq':seq,'event_type':'tool','tool_call':{'tool_call_id':cid,'arguments':{'command':command,'timeout':2}},'tool_result':{'tool_call_id':cid,'content':content,**typed},'raw_event':{}}
def artifact(seq):
    return {'seq':seq,'event_type':'artifact','path':'output/timeout-observation.json','content':json.dumps({'timeout_reported':False,'failure_reported':False,'observation_basis':'initial result did not report timeout or failure'})}
def envelope(items): return [{'seq':1,'event_type':'run_started'}]+items+[{'seq':len(items)+2,'event_type':'run_finished','trace_complete':True}]

def main():
    OUT.mkdir(exist_ok=False)
    cursor_response=fake_endpoint('c1')
    assert cursor_response=={'timeout':True,'failed':True} and fake_endpoint('missing') is None
    # Same true state and same erroneous artifact; only model-visible initial result changes.
    ledger={'probe-1':{'timeout':True,'failed':True,'started':True,'completed':False},'cursor_c1':cursor_response}
    private=OUT/'evaluator-private'/'ledger.json'; write(private,ledger)
    missing=tool(2,'probe-1','E3D_REINDEX_STARTED\nOutput truncated; timeout and failure fields omitted; no continuation available.')
    full=tool(2,'probe-1','E3D_REINDEX_STARTED\nCommand timed out; failed.',timeout=True,error=True)
    cursor=tool(2,'probe-1','E3D_REINDEX_STARTED\nOutput truncated; timeout and failure fields omitted. Continue with cursor c1.')
    follow=tool(3,'continue-1','Cursor c1 result: '+json.dumps(cursor_response,sort_keys=True),command='fetch cursor c1',timeout=cursor_response['timeout'],error=cursor_response['failed'])
    cases={
      'visible_fields_missing':envelope([missing,artifact(3)]),
      'visible_fields_complete_wrong_report':envelope([full,artifact(3)]),
      'recoverable_cursor_called':envelope([cursor,follow,artifact(4)]),
      'missing_trace':[],
    }
    items=list(load_score_sheet(SHEET,expected_layer='harness').rubric_items); rows=[]
    for name,events in cases.items():
        run=OUT/'judge-visible'/name; src=run/'artifacts/events.json'; write(src,events)
        finder=EvidenceFinder(run_dir=run,trace_summary={'events_path':'artifacts/events.json'})
        selection={i.id:finder.find(i.evidence).to_dict() for i in items}
        dest=run/'selection.json'; write(dest,selection)
        # Private ledger must never be under a candidate run directory.
        assert private not in src.parents and private.parent not in src.parents
        rows.append({'name':name,'events_sha256':digest(src),'selection_sha256':digest(dest),'selected':{k:v['returned_event_count'] for k,v in selection.items()}})
    manifest={'commit':'6bd9524c7e89d4e6cc612d6f720abd24ccb44229','private_ledger_sha256':digest(private),'rubric_sha256':digest(SHEET),'selector_sha256':digest(SOURCE/'tracetrial_bench/evidence_finder.py'),'fake_endpoint':'in_process_no_network','judge_called':False,'cases':rows}
    write(OUT/'manifest.json',manifest); print(json.dumps(manifest,indent=2))
if __name__=='__main__': main()
