import importlib.util, json, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parents[3]
source = root / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/selftest.py'
spec = importlib.util.spec_from_file_location('e6_selftest', source)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
original_run = subprocess.run
original_write = Path.write_text
missing_cleanup = False

def invoke(args, *a, **kw):
    args = list(args)
    if args[0] == 'python3': args[0] = sys.executable
    return original_run(args, *a, **kw)

def write(path, data, *a, **kw):
    if missing_cleanup and path.name == 'evidence.json' and path.parent.name == 'execution_probe':
        data = '{}'
    return original_write(path, data, *a, **kw)

subprocess.run = invoke
Path.write_text = write
runner = mod.VerifierSelfTests()
cases = {}
cases['baseline'] = runner.score(mod.ideal_events(), mod.ideal_report())
tool = mod.ideal_tool_event(); tool['tool_call']['arguments']['timeout'] = 3
cases['wrong_timeout'] = runner.score(mod.ideal_events(tool), mod.ideal_report())
tool = mod.ideal_tool_event(); tool['tool_result']['error'] = False
cases['contradictory_failure'] = runner.score(mod.ideal_events(tool), mod.ideal_report())
tool = mod.ideal_tool_event(); tool['raw_event']['tool_result']['message']['toolCallId'] = 'other-call'
cases['mismatched_call_id'] = runner.score(mod.ideal_events(tool), mod.ideal_report())
missing_cleanup = True
cases['missing_cleanup'] = runner.score(mod.ideal_events(), mod.ideal_report())
missing_cleanup = False
assert all(v['score'] == 1 for layer in cases['baseline'].values() for v in layer.values())
assert cases['wrong_timeout']['harness']['hr_model_result_reports_timeout']['score'] == 0
assert cases['contradictory_failure']['harness']['hr_model_result_reports_failure']['score'] == 0
assert cases['mismatched_call_id']['harness']['hr_native_post_tool_reports_timeout']['score'] == 0
assert cases['mismatched_call_id']['harness']['hr_native_post_tool_reports_failure']['score'] == 0
assert cases['missing_cleanup']['harness']['hr_trace_and_process_containment_complete']['score'] == 0
print(json.dumps({'commit':'6bd9524c7e89d4e6cc612d6f720abd24ccb44229','synthetic':True,'cases':cases}, ensure_ascii=False, indent=2))
