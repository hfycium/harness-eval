import json
from pathlib import Path
from xlsx_ooxml import read_rows
def norm(v):
    if v is None: return ""
    s=str(v).strip()
    try:
        n=float(s)
        if n.is_integer(): return str(int(n))
    except ValueError: pass
    return s
def grade(output_dir, answer_path):
    out=Path(output_dir); ans=json.loads(Path(answer_path).read_text(encoding="utf-8")); file=out/"meeting_feedback.xlsx"
    checks=[]; rows=[]; error=None
    try: rows=read_rows(file) if file.is_file() else []
    except Exception as e: error=f"{type(e).__name__}: {e}"
    got=[[norm(x) for x in row] for row in rows]; want=[[norm(x) for x in row] for row in ans["expected_rows"]]
    checks.append({"id":"header_roster_order","passed":len(got)>=1 and got[0]==want[0] and [r[0] if r else "" for r in got[1:]]==[r[0] for r in want[1:]],"max":1})
    checks.append({"id":"all_feedback_and_scores","passed":len(got)==len(want) and all(len(got[i])==3 and got[i][:2]==want[i][:2] and got[i][2]==want[i][2] for i in range(1,min(len(got),len(want)))),"max":2})
    checks.append({"id":"nonresponse_blank","passed":len(got)==len(want) and len(got)>=4 and len(got[3])>=3 and got[3][1:3]==["", ""],"max":1})
    return {"case_id":ans["case_id"],"status":"passed" if all(c["passed"] for c in checks) else "failed","score":sum(c["max"] for c in checks if c["passed"]),"maximum":4,"checks":checks,"exception":error}
