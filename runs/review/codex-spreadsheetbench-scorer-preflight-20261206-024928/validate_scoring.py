import argparse
import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
from datetime import datetime, timezone
import openpyxl

REV = "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"

def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def load_module(path):
    spec = importlib.util.spec_from_file_location("spreadsheetbench_official_evaluation", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def cmp(mod, case, answer, output):
    with contextlib.redirect_stdout(io.StringIO()):
        return mod.compare_workbooks(str(answer), str(output), case["instruction_type"], case["answer_position"])

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--out",required=True,type=Path)
    args=ap.parse_args()
    repo=Path.cwd().resolve()
    out=args.out.resolve()
    out.mkdir(parents=True,exist_ok=False)
    evaluator=repo/"public/spreadsheetbench/evaluation/evaluation.py"
    mod=load_module(evaluator)
    cache=repo/".cache/spreadsheetbench"/REV/"sample_data_200/spreadsheet"
    generated=repo/"cases/generated/spreadsheetbench-sample-data-200"
    tasks=["536-37","188-39","493-18"]
    cases=[]
    for task in tasks:
        for tc in (1,2,3):
            case_path=generated/f"spreadsheetbench-{task}-tc{tc}"/"case.json"
            case=json.loads(case_path.read_text(encoding="utf-8"))
            inp=repo/case["input_source"]
            ans=cache/task/f"{tc}_{task}_answer.xlsx"
            if case["source_revision"] != REV or not inp.is_file() or not ans.is_file():
                raise RuntimeError(f"missing or wrong revision: {case_path}")
            actual_input_sha=sha(inp)
            if case.get("source_input_sha256") != actual_input_sha:
                raise RuntimeError(f"input hash mismatch: {case_path}")
            cases.append({"task_id":task,"tc":tc,"case_id":case["case_id"],"source_revision":case["source_revision"],"input_sha256":actual_input_sha,"answer_sha256":sha(ans),"case_path":case_path.as_posix(),"input_path":inp.as_posix(),"answer_path":ans.as_posix()})
    sample=next(c for c in cases if c["task_id"]=="536-37" and c["tc"]==1)
    case=json.loads(Path(sample["case_path"]).read_text(encoding="utf-8"))
    answer=Path(sample["answer_path"])
    source_input=Path(sample["input_path"])
    passed_answer,_=cmp(mod,case,answer,answer)
    passed_input,_=cmp(mod,case,answer,source_input)
    missing=out/"missing-output.xlsx"
    passed_missing,missing_detail=cmp(mod,case,answer,missing)
    blank=out/"blank-output.xlsx"
    openpyxl.Workbook().save(blank)
    passed_blank,_=cmp(mod,case,answer,blank)
    wb_gt=openpyxl.load_workbook(answer,data_only=True)
    target=None
    for part in case["answer_position"].split(","):
        if "!" in part:
            sheet,rng=part.split("!",1); sheet=sheet.strip().strip("'")
        else:
            sheet=wb_gt.sheetnames[0]; rng=part
        for coord in mod.generate_cell_names(rng.strip().strip("'")):
            val=wb_gt[sheet][coord].value
            if val is not None and val != "":
                target=(sheet,coord,val); break
        if target: break
    if not target:
        raise RuntimeError("no nonempty target cell for negative test")
    wrong=out/"one-cell-wrong.xlsx"
    wb_wrong=openpyxl.load_workbook(answer,data_only=True)
    ws=wb_wrong[target[0]]
    old=ws[target[1]].value
    ws[target[1]]=(old+" [WRONG]") if isinstance(old,str) else "INTENTIONALLY_WRONG"
    wb_wrong.save(wrong)
    passed_wrong,_=cmp(mod,case,answer,wrong)
    numeric=None
    for part in case["answer_position"].split(","):
        if "!" in part:
            sheet,rng=part.split("!",1); sheet=sheet.strip().strip("'")
        else:
            sheet=wb_gt.sheetnames[0]; rng=part
        for coord in mod.generate_cell_names(rng.strip().strip("'")):
            val=wb_gt[sheet][coord].value
            if isinstance(val,(int,float)) and not isinstance(val,bool):
                numeric=(sheet,coord,val); break
        if numeric: break
    equivalent=None
    if numeric:
        wb_eq=openpyxl.load_workbook(answer,data_only=True)
        wb_eq[numeric[0]][numeric[1]]=str(numeric[2])
        eq_path=out/"equivalent-numeric-string.xlsx"
        wb_eq.save(eq_path)
        passed_equivalent,_=cmp(mod,case,answer,eq_path)
        equivalent={"cell":f"{numeric[0]}!{numeric[1]}","answer_value_type":type(numeric[2]).__name__,"output_value":str(numeric[2]),"passed":passed_equivalent,"output_sha256":sha(eq_path)}
    else:
        passed_equivalent=False
    diagnostics=out/"one-cell-wrong-diagnostic.json"
    diag_script=repo/"automation开发/scorers/diagnose-spreadsheetbench-mismatch.py"
    result=subprocess.run([sys.executable,str(diag_script),"--case",sample["case_path"],"--answer",str(answer),"--input",str(source_input),"--output",str(wrong),"--evaluator",str(evaluator),"--out",str(diagnostics)],capture_output=True,text=True,encoding="utf-8")
    if result.returncode != 0:
        raise RuntimeError("diagnostic script failed: "+result.stderr[-1000:])
    checks={
        "record_version":"1.0",
        "kind":"evaluator_only_scoring_validation_not_product_run",
        "created_at_utc":datetime.now(timezone.utc).isoformat(),
        "official_revision":REV,
        "evaluator_sha256":sha(evaluator),
        "evaluator_call":"compare_workbooks(answer, output, instruction_type, answer_position)",
        "rule_observed":"answer_position cell values; data_only=True; formula text and operation trace are not checked",
        "candidate_case_integrity":{"count":len(cases),"all_three_instances_each":len(cases)==9,"cases":cases},
        "checks":{
            "official_answer_passes":passed_answer,
            "original_input_does_not_pass":not passed_input,
            "missing_output_does_not_pass":not passed_missing,
            "blank_workbook_does_not_pass":not passed_blank,
            "single_scored_cell_error_fails":not passed_wrong,
            "equivalent_numeric_string_passes":bool(equivalent and equivalent["passed"]),
            "missing_output_detail":missing_detail,
            "mutated_cell":{"sheet":target[0],"cell":target[1],"original_type":type(old).__name__,"passed":passed_wrong,"output_sha256":sha(wrong)},
            "equivalent_numeric_sample":equivalent,
            "cell_diff_diagnostic":{"path":diagnostics.as_posix(),"returncode":result.returncode,"stdout":result.stdout.strip(),"sha256":sha(diagnostics)}
        },
        "synthetic_files":["blank-output.xlsx","one-cell-wrong.xlsx"] + (["equivalent-numeric-string.xlsx"] if equivalent else []),
        "product_run":"none"
    }
    checks["all_checks_passed"]=all([
        checks["checks"]["official_answer_passes"],
        checks["checks"]["original_input_does_not_pass"],
        checks["checks"]["missing_output_does_not_pass"],
        checks["checks"]["blank_workbook_does_not_pass"],
        checks["checks"]["single_scored_cell_error_fails"],
        checks["checks"]["equivalent_numeric_string_passes"],
        checks["checks"]["cell_diff_diagnostic"]["returncode"]==0
    ])
    result_path=out/"scoring-preflight.json"
    result_path.write_text(json.dumps(checks,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"out":str(out),"checks":checks["checks"],"all_checks_passed":checks["all_checks_passed"],"result_path":str(result_path)},ensure_ascii=False,indent=2))
    return 0 if checks["all_checks_passed"] else 1

if __name__=="__main__":
    raise SystemExit(main())
