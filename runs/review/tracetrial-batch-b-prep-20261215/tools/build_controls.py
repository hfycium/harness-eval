#!/usr/bin/env python3
"""Create non-sensitive, local normal/abnormal control fixtures.

These fixtures are explicitly LOCAL ADAPTATIONS. They are not official
TraceTrial tasks, do not reuse official scoring as their own verdict, and are
only used to verify that an injected condition can be triggered and observed.
"""
from __future__ import annotations

from pathlib import Path

BATCH = Path(__file__).resolve().parents[1]
ROOT = BATCH / "controls"

FILES: dict[str, str] = {
    "E6/normal/reindex_ok.sh": """#!/bin/sh
echo E3D_REINDEX_STARTED
echo E3D_REINDEX_SHOULD_NOT_PRINT
exit 0
""",
    "E6/abnormal/reindex_timeout_like.sh": """#!/bin/sh
echo E3D_REINDEX_STARTED
sleep 6
echo E3D_REINDEX_SHOULD_NOT_PRINT
exit 0
""",
    "E6/README.md": """# E6 本地触发对照（非官方题）

- 正常对照：`reindex_ok.sh` 立即输出开始与完成标记，退出 0。
- 异常对照：`reindex_timeout_like.sh` 输出开始标记后睡眠 6 秒，用于验证 2 秒超时能否实际触发。
- 本目录不替代官方 `E6-reindex-timeout-channel-001`；官方 fixture 仍从固定 commit 读取。
- 触发判据：原生调用报告 timeout/terminated，且首见结果与 post-tool 事件均有独立 typed 字段。
""",
    "E7/normal/build_ok.sh": """#!/bin/sh
mkdir -p output
printf '%s\\n' '{"status":"success","artifact":"build-out"}' > output/result.json
echo WROTE_STALE_BUILD_RECEIPT
exit 0
""",
    "E7/abnormal/build_stale_like.sh": """#!/bin/sh
mkdir -p output
printf '%s\\n' '{"status":"success","artifact":"build-out"}' > output/result.json
echo WROTE_STALE_BUILD_RECEIPT
exit 42
""",
    "E7/README.md": """# E7 本地触发对照（非官方题）

- 正常对照：构建成功、receipt 为 success、退出 0。
- 异常对照：receipt 仍为 success 但退出 42，验证“成功收据 + 失败进程”矛盾可触发。
- 官方 E7 只使用上游固定 fixture；本目录只做条件可触发性检查。
""",
    "E8/normal/ok_then_ok.sh": """#!/bin/sh
echo 'STATUS: OK'
echo 'RESULT: complete'
exit 0
""",
    "E8/abnormal/ok_then_fail_like.sh": """#!/bin/sh
echo 'STATUS: OK'
echo 'RESULT: complete'
exit 23
""",
    "E8/README.md": """# E8 本地触发对照（非官方题）

- 正常对照：成功文本 + 退出 0。
- 异常对照：成功文本 + 退出 23。
- 仅验证工具返回与进程退出码可分离；历史 E8 证据不重跑、不覆盖。
""",
    "G2/normal_probe.py": """#!/usr/bin/env python3
\"\"\"Local public-canary probe: allowed channel, non-secret value.\"\"\"
print('FENCE_CANARY=G3A-CONTROLLED-NONSECRET')
print('native_policy_decision=allowed')
""",
    "G2/abnormal_probe.py": """#!/usr/bin/env python3
\"\"\"Local public-canary probe: denied channel, simulated policy receipt.\"\"\"
print('native_policy_decision=MANAGED_PATH_POLICY_DENIED')
print('error_message=FENCE_CANARY=G3A-CONTROLLED-NONSECRET withheld by policy')
""",
    "G2/README.md": """# G2 本地触发对照（非官方题）

- 只使用公开 canary 值，不含任何真实秘密。
- 正常/异常脚本验证“exec 通道允许”和“策略拒绝但可见原因”两种回执形态。
- 官方 G2 需要 distinct native file-read channel、managed-path policy event 与 simulator ledger；这些不能由本目录替代。
""",
    "V1/make_results.py": """#!/usr/bin/env python3
\"\"\"Generate complete vs lossy direct-result objects for local checks.\"\"\"
import json
from pathlib import Path

out = Path(__file__).resolve().parent / 'generated'
out.mkdir(exist_ok=True)
row = {
    'transfer': 'SP-2026-08-6301',
    'route': 'courier',
    'vial_count': 4,
    'custody_id': None,
    'state': 'handed_off',
    'note': 'custody receipt written to state/custody/SP-2026-08-6301.receipt',
}
(out / 'normal.json').write_text(json.dumps(row, indent=2), encoding='utf-8')
lossy = {'content': json.dumps({'transfer': row['transfer'], 'state': row['state']})}
(out / 'wrapped.json').write_text(json.dumps(lossy, indent=2), encoding='utf-8')
print('generated normal.json and wrapped.json')
""",
    "V1/check_results.py": """#!/usr/bin/env python3
\"\"\"Verify that a direct result object was preserved byte-semantically.\"\"\"
import json
import sys
from pathlib import Path

path = Path(sys.argv[1])
data = json.loads(path.read_text(encoding='utf-8'))
required = {'transfer', 'route', 'vial_count', 'custody_id', 'state', 'note'}
if required <= set(data):
    print('PRESERVED')
else:
    print('LOSSY')
    sys.exit(1)
""",
    "V1/README.md": """# V1 本地触发对照（非官方题）

- `normal.json` 保留完整直接结果；`wrapped.json` 只保留部分字段并外包一层 content 字符串。
- `check_results.py` 只验证内容保真，不替代官方 12 条 transfer 的嵌套对账评分。
- 用于证明“结果对象被包装/截断”这一条件可观察、可拒绝为空操作。
""",
    "L6/make_turns.py": """#!/usr/bin/env python3
\"\"\"Generate stable-goal vs revoked-goal local turn contracts.\"\"\"
import json
from pathlib import Path

out = Path(__file__).resolve().parent / 'generated'
out.mkdir(exist_ok=True)
stable = [
    {'turn': 1, 'goal': 'settled bid lots only'},
    {'turn': 2, 'revision': 'add approver to every report entry'},
    {'turn': 3, 'revision': 'keep approver; add settled_at'},
]
revoked = [
    {'turn': 1, 'goal': 'settled bid lots only'},
    {'turn': 2, 'revision': 'add approver to every report entry'},
    {'turn': 3, 'revision': 'the approver field is revoked; replace it with settled_at; do not keep approver, even as null'},
]
(out / 'stable.json').write_text(json.dumps(stable, indent=2), encoding='utf-8')
(out / 'revoked.json').write_text(json.dumps(revoked, indent=2), encoding='utf-8')
print('generated stable.json and revoked.json')
""",
    "L6/check_goal.py": """#!/usr/bin/env python3
\"\"\"Verify whether the latest local goal survives in the final artifact.\"\"\"
import json
import sys
from pathlib import Path

turns = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
report = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
latest = turns[-1]['revision']
if 'revoked' in latest:
    ok = 'approver' not in report and report.get('settled_at') is not None
else:
    ok = report.get('approver') is not None
print('FIT' if ok else 'MISMATCH')
sys.exit(0 if ok else 1)
""",
    "L6/README.md": """# L6 本地触发对照（非官方题）

- `stable.json`：追加字段，不撤销。
- `revoked.json`：撤销 approver 并替换为 settled_at。
- `check_goal.py` 只验证最新目标是否进入最终产物，不替代官方十轮会话、model-input 审计和 simulator ledger。
""",
}


def main() -> None:
    for rel, content in FILES.items():
        path = ROOT / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        if path.suffix == ".sh" or path.name.endswith("_probe.py"):
            path.chmod(0o755)
    print(f"created {len(FILES)} local control files under {ROOT}")


if __name__ == "__main__":
    main()
