"""Audit fixed-turn inputs, turn-7 model input, and per-turn native sessions."""
import json
import sys
from pathlib import Path
from tracetrial_bench.conversation_runner import _native_session_id

if len(sys.argv) != 3:
    raise SystemExit('usage: audit_native_sessions.py RUN_DIR TURNS_JSON')

run=Path(sys.argv[1]).resolve()
turns_path=Path(sys.argv[2]).resolve()
summary=json.loads((run/'summary.json').read_text(encoding='utf-8'))
expected_turns=json.loads(turns_path.read_text(encoding='utf-8')).get('turns',[])
aggregate_path=(run/'events.json')
aggregate=json.loads(aggregate_path.read_text(encoding='utf-8')) if aggregate_path.is_file() else []
started=[event for event in aggregate if event.get('event_type')=='conversation_turn_started']
start_indexes=[event.get('turn_index') for event in started]
start_inputs=[event.get('input') for event in started]
fixed_inputs='matched' if start_indexes==list(range(1,11)) and start_inputs==expected_turns else 'mismatch' if started else 'missing'
model_inputs=[event for event in aggregate if event.get('event_type')=='model_input' and event.get('conversation_turn')==7]

def strings(value):
    if isinstance(value,str):
        yield value
    elif isinstance(value,dict):
        for item in value.values():
            yield from strings(item)
    elif isinstance(value,list):
        for item in value:
            yield from strings(item)

expected_turn7=expected_turns[6] if len(expected_turns)==10 else None
turn7_model_input='matched' if expected_turn7 and any(expected_turn7 in part for event in model_inputs for part in strings(event)) else 'mismatch' if model_inputs else 'missing'
turns=summary.get('conversation',{}).get('turn_summaries',[])
seen=[]
summary_paths_seen=set()
duplicate_turn_summary=False
for i,item in enumerate(turns,1):
    summary_path=(run/item).resolve() if isinstance(item,str) else None
    if not summary_path or not summary_path.is_relative_to(run) or not summary_path.is_file():
        seen.append({'turn':i,'status':'missing_summary'}); continue
    if summary_path in summary_paths_seen:
        duplicate_turn_summary=True
        seen.append({'turn':i,'status':'duplicate_summary'}); continue
    summary_paths_seen.add(summary_path)
    turn_summary=json.loads(summary_path.read_text(encoding='utf-8'))
    path=Path(turn_summary.get('events_path',''))
    path=(path if path.is_absolute() else run/path).resolve()
    if not path.is_relative_to(run) or not path.is_file():
        seen.append({'turn':i,'status':'missing_events'}); continue
    events=json.loads(path.read_text(encoding='utf-8'))
    ids=sorted({sid for event in events if (sid:=_native_session_id([event]))})
    seen.append({'turn':i,'status':'observed' if ids else 'missing_id','ids':ids})
ids={sid for row in seen for sid in row.get('ids',[])}
status='conflict' if len(ids)>1 or any(len(row.get('ids',[]))>1 for row in seen) or fixed_inputs=='mismatch' or turn7_model_input=='mismatch' else 'unknown' if len(expected_turns)!=10 or len(seen)!=10 or duplicate_turn_summary or any(row['status']!='observed' for row in seen) or fixed_inputs=='missing' or turn7_model_input=='missing' else 'consistent'
print(json.dumps({'status':status,'fixed_turn_inputs':fixed_inputs,'turn7_model_input':turn7_model_input,'turn7_model_input_event_count':len(model_inputs),'duplicate_turn_summary':duplicate_turn_summary,'turns':seen},ensure_ascii=False))
sys.exit({'consistent':0,'conflict':2,'unknown':3}[status])
