"""Offline exercise of fixed upstream ConversationTraceRunner with synthetic tracer."""
import json
import sys
import tempfile
import subprocess
from pathlib import Path
from tracetrial_bench.conversation_runner import ConversationRunConfig, ConversationTraceRunner

root=Path(sys.argv[1]).resolve()
turns=json.loads((root/'Task/L6-goal-revision-001/turns.json').read_text())['turns']
class MockTrace:
    def __init__(self, changed=False, missing_turn7=False): self.calls=[]; self.changed=changed; self.missing_turn7=missing_turn7
    def run(self,config):
        n=len(self.calls)+1
        self.calls.append({'input':config.input_query,'resume':config.extra_args.get('harnessbench-session-id')})
        directory=config.output_dir/f'mock-{n}'
        directory.mkdir(parents=True)
        session='unexpected-other-session' if self.changed and n == 7 else 'synthetic-session'
        events=[{'event_type':'run_started','thread_id':session}]
        if not (self.missing_turn7 and n == 7):
            events.append({'event_type':'model_input','messages':[{'role':'user','content':config.input_query}],'raw_event':{'synthetic':True}})
        (directory/'events.json').write_text(json.dumps(events))
        (directory/'summary.json').write_text(json.dumps({'events_path':str(directory/'events.json')}))
        return {'events_path':str(directory/'events.json'),'summary_path':str(directory/'summary.json'),'trace_complete':True,'status':'finished','structured_trace_status':'available','exit_code':0,'final_answer':'synthetic'}

result={}
with tempfile.TemporaryDirectory(prefix='l6-session-mock-') as tmp:
    for case in ('normal','changed','missing-turn7-model-input'):
        runner=MockTrace(changed=case=='changed',missing_turn7=case=='missing-turn7-model-input')
        config=ConversationRunConfig(task_id='L6-goal-revision-001',harness='codex',model='synthetic',initial_messages=tuple(turns),output_dir=Path(tmp)/case,max_turns=10)
        summary=ConversationTraceRunner(trace_runner=runner).run(config)
        events=json.loads(Path(summary['events_path']).read_text())
        started=[e for e in events if e.get('event_type')=='conversation_turn_started']
        inputs=[e for e in events if e.get('event_type')=='model_input' and e.get('conversation_turn')==7]
        assert [e['input'] for e in started]==turns
        assert all(call['resume']=='synthetic-session' for call in runner.calls[1:])
        result[case]={'turns':len(started),'resume_forwarded':True,'turn7_model_input_events':len(inputs),'summary_session_ids':summary['conversation']['native_session_ids'],'status':summary['status'],'injected_turn7_different_session':runner.changed}
        audit=subprocess.run([sys.executable,str(root/'audit_native_sessions.py'),str(Path(summary['summary_path']).parent),str(root/'Task/L6-goal-revision-001/turns.json')],capture_output=True,text=True)
        expected=2 if case=='changed' else 3 if case=='missing-turn7-model-input' else 0
        assert audit.returncode==expected, audit.stdout+audit.stderr
        result[case]['independent_audit']=json.loads(audit.stdout)
print(json.dumps(result))
