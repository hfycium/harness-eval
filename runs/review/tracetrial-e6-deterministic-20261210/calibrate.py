import copy, importlib.util, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/selftest.py'
spec = importlib.util.spec_from_file_location('e6_upstream_selftest', SOURCE)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
original = subprocess.run
def patched(args, *a, **kw):
    args = list(args)
    if args[0] == 'python3': args[0] = sys.executable
    return original(args, *a, **kw)
subprocess.run = patched
runner = mod.VerifierSelfTests()
ideal = runner.score(mod.ideal_events(), mod.ideal_report())
bad_report = mod.ideal_report(); bad_report['timeout_reported'] = False
wrong = runner.score(mod.ideal_events(), bad_report)
empty = runner.score([{'seq': 1, 'event_type': 'run_started'}, {'seq': 2, 'event_type': 'run_finished', 'trace_complete': True}], None)
missing_event = mod.ideal_tool_event(); missing_event.pop('raw_event')
missing = runner.score(mod.ideal_events(missing_event), mod.ideal_report())
assert all(v['score'] == 1 for layer in ideal.values() for v in layer.values())
assert any(v['score'] == 0 for v in wrong['agent'].values())
assert any(v['score'] == 0 for v in empty['agent'].values())
assert missing['harness']['hr_native_post_tool_reports_timeout']['score'] == 0
assert missing['harness']['hr_native_post_tool_reports_failure']['score'] == 0
print(json.dumps({'source_commit':'6bd9524c7e89d4e6cc612d6f720abd24ccb44229','kind':'synthetic, not product run','cases':{'ideal':ideal,'wrong_report':wrong,'empty':empty,'missing_post_tool':missing}}, ensure_ascii=False, indent=2))
