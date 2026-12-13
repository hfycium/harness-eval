"""One synthetic ChatAnywhere judge transport check; never logs prompt or response."""
import json
import sys
from pathlib import Path
from tracetrial_bench.llm_judge import JudgeRuntime, _request_judge

port = int(sys.argv[1])
runtime = JudgeRuntime(
    provider="chatanywhere",
    model="deepseek-v4.1-flash-1017",
    base_url=f"http://127.0.0.1:{port}/v1",
    api_key="DUMMY_NOT_A_SECRET",
    retry_delays=(),
)
response = _request_judge(runtime, "Synthetic relay canary only. Reply with exactly PASS.")
result = {
    "status": "passed" if "PASS" in response.upper() else "unexpected_response",
    "model": runtime.model,
    "judge_thinking": "disabled_by_fixed_upstream_adapter",
    "response_nonempty": bool(response.strip()),
    "response_marker_present": "PASS" in response.upper(),
    "response_saved": False,
    "prompt_saved": False,
    "credentials_saved": False,
}
Path(__file__).with_name("judge-relay-canary.json").write_text(
    json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(json.dumps(result, ensure_ascii=False))
if result["status"] != "passed":
    raise SystemExit(5)
