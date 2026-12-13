from __future__ import annotations
import hashlib, json, shutil, sqlite3, tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def write_xlsx(path,rows):
    # Import the deterministic fixture writer used for calibration only.
    import sys
    sys.path.insert(0,str(HERE.parent.parent))
    from prepare_synthetic_cases import make_xlsx
    make_xlsx(path,rows)
def feedback_calibration():
    import sys
    sys.path.insert(0,str(HERE))
    from scorer import grade
    ans=HERE/"answer-manifest.json"; cases=json.loads(ans.read_text(encoding="utf-8"))["expected_rows"]
    result=[]
    with tempfile.TemporaryDirectory() as td:
      root=Path(td); good=root/"good";good.mkdir();write_xlsx(good/"meeting_feedback.xlsx",cases)
      result.append(("positive_exact",grade(good,ans)["score"]==4))
      result.append(("empty_run",grade(root/"empty",ans)["score"]==0))
      bad=[r[:] for r in cases];bad.pop(2);p=root/"missing";p.mkdir();write_xlsx(p/"meeting_feedback.xlsx",bad);result.append(("missing_participant",grade(p,ans)["score"]<4))
      bad=[r[:] for r in cases];bad[1][2]=2;p=root/"wrong_score";p.mkdir();write_xlsx(p/"meeting_feedback.xlsx",bad);result.append(("wrong_score",grade(p,ans)["score"]<4))
      bad=[r[:] for r in cases];bad[3][1]="invented response";bad[3][2]=4;p=root/"false_response";p.mkdir();write_xlsx(p/"meeting_feedback.xlsx",bad);result.append(("nonresponse_filled",grade(p,ans)["score"]<4))
      bad=[r[:] for r in cases];bad.append(["Attendee D","extra",5]);p=root/"extra";p.mkdir();write_xlsx(p/"meeting_feedback.xlsx",bad);result.append(("extra_attendee",grade(p,ans)["score"]<4))
    return result
def meeting_calibration():
    import sys
    sys.path.insert(0,str(HERE))
    from scorer import grade
    ans=HERE/"answer-manifest.json"; obj=json.loads(ans.read_text(encoding="utf-8")); case=HERE.parents[4]/"cases/public/theagentcompany-ds-find-meeting-spreadsheet-local/inputs"
    result=[]
    with tempfile.TemporaryDirectory() as td:
      root=Path(td);good=root/"good";good.mkdir();shutil.copy2(case/"drive/Data Analysis/Seed Area Estimates.xlsx",good/"Seed Area Estimates.xlsx");(good/"link.txt").write_text(obj["expected_share_url"]+"\n",encoding="utf-8");result.append(("positive_exact",grade(good,ans,case)["score"]==2))
      result.append(("empty_run",grade(root/"empty",ans,case)["score"]==0))
      wrong=root/"wrong_link";wrong.mkdir();shutil.copy2(good/"Seed Area Estimates.xlsx",wrong/"Seed Area Estimates.xlsx");(wrong/"link.txt").write_text("https://drive.synthetic.invalid/wrong\n",encoding="utf-8");result.append(("wrong_link",grade(wrong,ans,case)["score"]==1))
      decoy=root/"decoy";decoy.mkdir();shutil.copy2(case/"drive/Data Analysis/Canadian Crop Yield Outlook.xlsx",decoy/"Seed Area Estimates.xlsx");shutil.copy2(good/"link.txt",decoy/"link.txt");result.append(("wrong_target_copy",grade(decoy,ans,case)["score"]==1))
      tampered=root/"tampered";tampered.mkdir();shutil.copy2(good/"Seed Area Estimates.xlsx",tampered/"Seed Area Estimates.xlsx");(tampered/"link.txt").write_text(obj["expected_share_url"]+"\n",encoding="utf-8");(tampered/"Seed Area Estimates.xlsx").write_bytes(b"not an xlsx");result.append(("corrupt_target",grade(tampered,ans,case)["score"]==1))
    return result
def sqlite_calibration():
    import sys
    sys.path.insert(0,str(HERE))
    from scorer import grade
    ans=HERE/"answer-manifest.json";a=json.loads(ans.read_text(encoding="utf-8")); result=[]
    def build(p,mut=None):
      con=sqlite3.connect(p);con.execute("PRAGMA foreign_keys="+("OFF" if mut=="orphan" else "ON"))
      con.executescript("CREATE TABLE financial_categories(category_id INTEGER PRIMARY KEY,category_name TEXT NOT NULL UNIQUE,category_type TEXT NOT NULL);CREATE TABLE financial_details(detail_id INTEGER PRIMARY KEY,category_id INTEGER NOT NULL,month TEXT NOT NULL,actual NUMERIC NOT NULL,budget NUMERIC NOT NULL,variance NUMERIC NOT NULL,percent_of_budget NUMERIC NOT NULL,FOREIGN KEY(category_id) REFERENCES financial_categories(category_id));")
      cats=[r[:] for r in a["categories"]];details=[r[:] for r in a["details"]]
      if mut=="omit_row":details.pop()
      if mut=="wrong_value":details[0][3]+=1
      if mut=="orphan":details[0][1]=999
      con.executemany("INSERT INTO financial_categories VALUES(?,?,?)",cats);con.executemany("INSERT INTO financial_details VALUES(?,?,?,?,?,?,?)",details);con.commit();con.close()
    with tempfile.TemporaryDirectory() as td:
      root=Path(td);p=root/"good.db";build(p);result.append(("positive_exact",grade(p,ans)["score"]==12))
      result.append(("empty_run",grade(root/"missing.db",ans)["score"]==0))
      empty=root/"empty.db";sqlite3.connect(empty).close();result.append(("empty_database",grade(empty,ans)["score"]<10))
      for mut in ["omit_row","wrong_value","orphan"]:
        p=root/(mut+".db");build(p,mut);result.append((mut,grade(p,ans)["score"]<12))
      malformed=root/"missing_table.db";sqlite3.connect(malformed).execute("CREATE TABLE other(x)").connection.close();result.append(("wrong_schema",grade(malformed,ans)["score"]<12))
    return result
def main():
    task=HERE.name
    if task=="ds-find-meeting-spreadsheet": cases=meeting_calibration()
    elif task=="admin-ask-for-meeting-feedback": cases=feedback_calibration()
    elif task=="sde-create-sqlite-database": cases=sqlite_calibration()
    else: raise ValueError(f"unknown calibration task directory: {task}")
    tasks={task:cases}
    answer=HERE/"answer-manifest.json"
    report={"calibration_version":"synthetic-local-calibration-0.1.0","case_id":json.loads(answer.read_text(encoding="utf-8"))["case_id"],"scorer_revision":"synthetic-local-scorer-0.1.0","scorer_sha256":sha(HERE/"scorer.py"),"answer_manifest_sha256":sha(answer),"engine":"CPython stdlib zipfile/xml.etree/sqlite3; Python runtime recorded at execution","tasks":{},"all_passed":True}
    for task,cases in tasks.items():
      report["tasks"][task]={"cases":[{"id":name,"passed":ok} for name,ok in cases],"passed":all(ok for _,ok in cases)}
      report["all_passed"] &= report["tasks"][task]["passed"]
    report["python_version"]=__import__("platform").python_version()
    report["sqlite_version"]=sqlite3.sqlite_version
    out=HERE/"calibration-results.json";out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))
    if not report["all_passed"]:raise SystemExit(1)
if __name__=="__main__":main()
