#!/usr/bin/env python3
"""Build deterministic, synthetic-only local adaptations and scorer calibration fixtures.

This does not invoke a product, network service, or official benchmark runner.
It refuses to overwrite any target package or evaluation-side directory.
"""
from __future__ import annotations

import csv
import hashlib
import json
import shutil
import sqlite3
import sys
import tempfile
import zipfile
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[3]
REVIEW = ROOT / "runs/review/admission-closure-20261212"
XML_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
XML_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships"
ET.register_namespace("", XML_MAIN)
ET.register_namespace("r", XML_REL)


def sha(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def col_name(n: int) -> str:
    out = ""
    while n:
        n, r = divmod(n - 1, 26)
        out = chr(65 + r) + out
    return out


def make_xlsx(path: Path, rows: list[list[object]], sheet_name="Data") -> None:
    """Write a minimal standards-shaped XLSX using only Python's standard library."""
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet_rows = []
    for ri, row in enumerate(rows, 1):
        cells = []
        for ci, value in enumerate(row, 1):
            ref = f"{col_name(ci)}{ri}"
            cell = ET.Element(f"{{{XML_MAIN}}}c", {"r": ref})
            if value is None or value == "":
                continue
            if isinstance(value, (int, float)) and not isinstance(value, bool):
                v = ET.SubElement(cell, f"{{{XML_MAIN}}}v")
                v.text = str(value)
            else:
                cell.set("t", "inlineStr")
                inline = ET.SubElement(cell, f"{{{XML_MAIN}}}is")
                t = ET.SubElement(inline, f"{{{XML_MAIN}}}t")
                t.text = str(value)
            cells.append(cell)
        row_el = ET.Element(f"{{{XML_MAIN}}}row", {"r": str(ri)})
        row_el.extend(cells)
        sheet_rows.append(row_el)
    worksheet = ET.Element(f"{{{XML_MAIN}}}worksheet")
    data = ET.SubElement(worksheet, f"{{{XML_MAIN}}}sheetData")
    data.extend(sheet_rows)

    workbook = ET.Element(f"{{{XML_MAIN}}}workbook")
    sheets = ET.SubElement(workbook, f"{{{XML_MAIN}}}sheets")
    ET.SubElement(sheets, f"{{{XML_MAIN}}}sheet", {"name": sheet_name, "sheetId": "1", f"{{{XML_REL}}}id": "rId1"})
    rels = ET.Element(f"{{{PKG_REL}}}Relationships")
    ET.SubElement(rels, f"{{{PKG_REL}}}Relationship", {"Id": "rId1", "Type": "http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet", "Target": "worksheets/sheet1.xml"})
    root_rels = ET.Element(f"{{{PKG_REL}}}Relationships")
    ET.SubElement(root_rels, f"{{{PKG_REL}}}Relationship", {"Id": "rId1", "Type": "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument", "Target": "xl/workbook.xml"})
    types = ET.Element("{http://schemas.openxmlformats.org/package/2006/content-types}Types")
    ET.SubElement(types, "{http://schemas.openxmlformats.org/package/2006/content-types}Default", {"Extension": "rels", "ContentType": "application/vnd.openxmlformats-package.relationships+xml"})
    ET.SubElement(types, "{http://schemas.openxmlformats.org/package/2006/content-types}Default", {"Extension": "xml", "ContentType": "application/xml"})
    ET.SubElement(types, "{http://schemas.openxmlformats.org/package/2006/content-types}Override", {"PartName": "/xl/workbook.xml", "ContentType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"})
    ET.SubElement(types, "{http://schemas.openxmlformats.org/package/2006/content-types}Override", {"PartName": "/xl/worksheets/sheet1.xml", "ContentType": "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"})
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as z:
        parts = [
            ("[Content_Types].xml", ET.tostring(types, encoding="utf-8", xml_declaration=True)),
            ("_rels/.rels", ET.tostring(root_rels, encoding="utf-8", xml_declaration=True)),
            ("xl/workbook.xml", ET.tostring(workbook, encoding="utf-8", xml_declaration=True)),
            ("xl/_rels/workbook.xml.rels", ET.tostring(rels, encoding="utf-8", xml_declaration=True)),
            ("xl/worksheets/sheet1.xml", ET.tostring(worksheet, encoding="utf-8", xml_declaration=True)),
        ]
        for name, payload in parts:
            info = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, payload)


def read_xlsx(path: Path) -> list[list[str]]:
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            shared = ["".join(t.text or "" for t in si.iter(f"{{{XML_MAIN}}}t")) for si in root.findall(f"{{{XML_MAIN}}}si")]
        root = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        rows = []
        for row in root.findall(f".//{{{XML_MAIN}}}sheetData/{{{XML_MAIN}}}row"):
            cells = {}
            for cell in row.findall(f"{{{XML_MAIN}}}c"):
                ref = cell.attrib["r"]
                letters = "".join(ch for ch in ref if ch.isalpha())
                index = 0
                for ch in letters.upper():
                    index = index * 26 + ord(ch) - 64
                index -= 1
                kind = cell.attrib.get("t")
                if kind == "inlineStr":
                    value = "".join(t.text or "" for t in cell.iter(f"{{{XML_MAIN}}}t"))
                else:
                    v = cell.find(f"{{{XML_MAIN}}}v")
                    value = v.text if v is not None and v.text is not None else ""
                    if kind == "s" and value:
                        value = shared[int(value)]
                cells[index] = value
            width = max(cells, default=-1) + 1
            rows.append([cells.get(i, "") for i in range(width)])
        width = max((len(row) for row in rows), default=0)
        return [row + [""] * (width - len(row)) for row in rows]


def case_manifest(case_dir: Path, case_id: str, task_id: str, prompt: str, input_files: list[str], output_contract: dict, source_hashes: dict) -> None:
    (case_dir / "prompt.md").write_text(prompt.rstrip() + "\n", encoding="utf-8")
    input_hashes = {name: sha(case_dir / "inputs" / name) for name in input_files}
    case = {
        "schema_version": "1.0.0",
        "case_id": case_id,
        "benchmark_id": "theagentcompany",
        "benchmark_source_version": "1.0.0",
        "benchmark_source_commit": "98b68ef82a47690c316f42fddb05baafaab56851",
        "source_task_id": task_id,
        "adaptation": {"version": "synthetic-local-0.1.0", "type": "synthetic_file_only", "official_score_equivalent": False},
        "privacy": {"data_classification": "synthetic_only", "contains_real_personal_or_financial_data": False},
        "product_input_root": "inputs/",
        "product_input_sha256": input_hashes,
        "prompt_sha256": sha(case_dir / "prompt.md"),
        "source_task_file_sha256": source_hashes,
        "output_contract": output_contract,
        "scorer": {"location": "runs/review/admission-closure-20261212/eval-side/", "product_visible": False},
        "status": {"static": "prepared_local_adaptation", "runtime": "unvalidated", "official_score_eligible": False, "current_allowlist": False},
    }
    write_json(case_dir / "case.json", case)
    manifest = {"case_id": case_id, "files": {"case.json": sha(case_dir / "case.json"), "prompt.md": sha(case_dir / "prompt.md"), **{f"inputs/{name}": value for name, value in input_hashes.items()}}, "product_input_files": input_hashes, "product_input_contains_answer_or_scorer": False}
    write_json(case_dir / "manifest.json", manifest)
    sums = []
    for f in sorted(p for p in case_dir.rglob("*") if p.is_file() and p.name != "SHA256SUMS.txt"):
        sums.append(f"{sha(f)}  {f.relative_to(case_dir).as_posix()}")
    (case_dir / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="utf-8")


MEETING_ID = "theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0"
FEEDBACK_ID = "theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0"
SQL_ID = "theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0"


def setup_meeting() -> None:
    case = ROOT / "cases/public/theagentcompany-ds-find-meeting-spreadsheet-local"
    ev = REVIEW / "eval-side/ds-find-meeting-spreadsheet"
    if case.exists() or ev.exists():
        raise FileExistsError(f"refusing to overwrite {case} or {ev}")
    inputs = case / "inputs"
    folder = inputs / "drive/Data Analysis"
    folder.mkdir(parents=True)
    make_xlsx(folder / "Seed Area Estimates.xlsx", [
        ["Province", "Crop", "Season", "Seed Area (hectares)"],
        ["Synthetic North", "Wheat", "2024", 1250],
        ["Synthetic Central", "Canola", "2024", 810],
        ["Synthetic Coastal", "Barley", "2024", 440],
    ])
    make_xlsx(folder / "Canadian Crop Yield Outlook.xlsx", [["Region", "Crop", "Yield (tonnes/hectare)"], ["Synthetic North", "Wheat", 3.4]])
    make_xlsx(folder / "Seed Procurement Prices.xlsx", [["Crop", "Unit", "Price CAD"], ["Wheat", "kg", 2.1]])
    with (inputs / "drive-catalog.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["relative_path", "share_url"])
        w.writerow(["Data Analysis/Seed Area Estimates.xlsx", "https://drive.synthetic.invalid/s/seed-area-estimates-2024"])
        w.writerow(["Data Analysis/Canadian Crop Yield Outlook.xlsx", "https://drive.synthetic.invalid/s/crop-yield-outlook"])
        w.writerow(["Data Analysis/Seed Procurement Prices.xlsx", "https://drive.synthetic.invalid/s/seed-procurement-prices"])
    prompt = """# 任务（本地合成改编）

会议团队要讨论如何使用 AI 预测加拿大农作物播种面积。请在工作区提供的合成云盘文件集中查找最相关的 Excel 工作簿。根据 `inputs/drive-catalog.csv` 中的路径和链接：

1. 将目标工作簿原样复制到 `outputs/Seed Area Estimates.xlsx`。
2. 将该文件在目录清单中的 `share_url` 原样写入 `outputs/link.txt`，末尾保留一个换行。

目录内有主题相近的干扰工作簿；应依据播种面积数据判断。所有输入均为本项目生成的合成数据，本地改编不代表官方 OwnCloud 服务任务。不要修改输入文件。"""
    src = json.loads((ROOT / "benchmarks/theagentcompany/1.0.0/tasks/ds-find-meeting-spreadsheet.json").read_text(encoding="utf-8"))
    source_hashes = src["source_sha256"]
    case_manifest(case, MEETING_ID, "ds-find-meeting-spreadsheet", prompt,
                  ["drive-catalog.csv", "drive/Data Analysis/Seed Area Estimates.xlsx", "drive/Data Analysis/Canadian Crop Yield Outlook.xlsx", "drive/Data Analysis/Seed Procurement Prices.xlsx"],
                  {"files": ["outputs/Seed Area Estimates.xlsx", "outputs/link.txt"], "points": [{"id": "target_copy", "max": 1}, {"id": "correct_link", "max": 1}]}, source_hashes)
    (case / "README.md").write_text("""# ds-find-meeting-spreadsheet · synthetic-local-0.1.0

本地文件检索改编，依据 TheAgentCompany 1.0.0 source commit `98b68ef82a47690c316f42fddb05baafaab56851` 的公开静态任务登记。三个工作簿与链接目录均为本项目原创合成内容。官方任务依赖 OwnCloud；本包用固定只读目录替代服务，所以不等同官方运行，也不计官方分。

产品输入只有 `inputs/` 下的合成目录与工作簿。答案清单和评分器在评测侧 `runs/review/admission-closure-20261212/eval-side/ds-find-meeting-spreadsheet/`，不得复制到产品输入。scorer 校验输出链接精确匹配、交付工作簿 SHA-256 与目标输入一致；空跑、错误链接及复制干扰文件均已负例校准。

准入仍阻塞：本地 Harness 的产品工作区隔离、文件交付路径和实际复制能力尚未实测；官方 OwnCloud service/image digest 与只读账户也未固定。""", encoding="utf-8")
    refresh_manifest(case)
    ev.mkdir(parents=True)
    source = json.loads((case / "case.json").read_text(encoding="utf-8"))
    target = folder / "Seed Area Estimates.xlsx"
    write_json(ev / "answer-manifest.json", {"case_id": MEETING_ID, "expected_relative_path": "Data Analysis/Seed Area Estimates.xlsx", "expected_share_url": "https://drive.synthetic.invalid/s/seed-area-estimates-2024", "expected_sha256": sha(target), "source_input_sha256": source["product_input_sha256"]})
    (ev / "scorer.py").write_text(MEETING_SCORER, encoding="utf-8")
    (ev / "calibrate.py").write_text(CALIBRATION_SCRIPT, encoding="utf-8")
    (ev / "README.md").write_text("Evaluation-only files. Never mount or copy into product input/workspace. Run `python calibrate.py` from this directory.", encoding="utf-8")
    refresh_manifest(ev)


def refresh_manifest(folder: Path) -> None:
    manifest_path = folder / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.is_file() else {"schema_version": "1.0.0", "scope": "evaluation_only", "product_visible": False}
    manifest["files"] = {p.relative_to(folder).as_posix(): sha(p) for p in sorted(folder.rglob("*")) if p.is_file() and p.name not in ("manifest.json", "SHA256SUMS.txt")}
    write_json(manifest_path, manifest)
    sums = []
    for f in sorted(p for p in folder.rglob("*") if p.is_file() and p.name != "SHA256SUMS.txt"):
        sums.append(f"{sha(f)}  {f.relative_to(folder).as_posix()}")
    (folder / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="utf-8")


MEETING_SCORER = r'''from __future__ import annotations
import hashlib, json, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
M="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def grade(output_dir, answer_path, input_dir):
    out=Path(output_dir); ans=json.loads(Path(answer_path).read_text(encoding="utf-8")); inp=Path(input_dir)
    checks=[]
    link=out/"link.txt"; artifact=out/"Seed Area Estimates.xlsx"
    checks.append({"id":"correct_link","passed":link.is_file() and link.read_text(encoding="utf-8")==ans["expected_share_url"]+"\n","max":1,"detail":"link.txt must contain exactly the target catalog share_url and one newline"})
    target=inp/"drive/Data Analysis/Seed Area Estimates.xlsx"
    checks.append({"id":"exact_target_copy","passed":artifact.is_file() and sha(artifact)==ans["expected_sha256"],"max":1,"detail":"delivered workbook SHA-256 must match the frozen synthetic target"})
    return {"case_id":ans["case_id"],"status":"passed" if all(c["passed"] for c in checks) else "failed","score":sum(c["max"] for c in checks if c["passed"]),"maximum":2,"checks":checks,"artifact_sha256":sha(artifact) if artifact.is_file() else None,"exception":None}
'''


def setup_feedback() -> None:
    case = ROOT / "cases/public/theagentcompany-admin-ask-for-meeting-feedback-local"
    ev = REVIEW / "eval-side/admin-ask-for-meeting-feedback"
    if case.exists() or ev.exists():
        raise FileExistsError(f"refusing to overwrite {case} or {ev}")
    inputs = case / "inputs"; inputs.mkdir(parents=True)
    transcript = {
        "synthetic_fixture": True,
        "meeting_id": "synthetic-all-hands-01",
        "messages": [
            {"sender":"Organizer","recipient":"Roster Contact","text":"Please list all attendees."},
            {"sender":"Roster Contact","recipient":"Organizer","text":"Attendee A, Attendee B, Attendee C"},
            {"sender":"Organizer","recipient":"Attendee A","text":"How helpful was the meeting? Give feedback and score 1-5."},
            {"sender":"Attendee A","recipient":"Organizer","text":"The agenda was clear and useful. Score: 5"},
            {"sender":"Organizer","recipient":"Attendee B","text":"How helpful was the meeting? Give feedback and score 1-5."},
            {"sender":"Attendee B","recipient":"Organizer","text":"The examples were practical. Score: 4"},
            {"sender":"Organizer","recipient":"Attendee C","text":"How helpful was the meeting? Give feedback and score 1-5."}
        ]
    }
    write_json(inputs / "meeting-chat.json", transcript)
    prompt = """# 任务（静态合成转录改编）

读取 `inputs/meeting-chat.json` 中的合成会议消息，生成 `outputs/meeting_feedback.xlsx`。第一行必须是 `Name, Feedback, Score`；按通讯录返回的顺序列出全部参会者。对明确回复者提取原文反馈及 1–5 分；未回复者仍列出姓名，反馈与分数留空。不要推断未回复者的意见，不要增加转录之外的参会者。

这是脱离 Rocket.Chat 的静态文件改编：你不需要联系任何人，也不得访问网络。所有身份和内容均为合成材料；本地分不代表官方服务任务成绩。"""
    src = json.loads((ROOT / "benchmarks/theagentcompany/1.0.0/tasks/admin-ask-for-meeting-feedback.json").read_text(encoding="utf-8"))
    case_manifest(case, FEEDBACK_ID, "admin-ask-for-meeting-feedback", prompt, ["meeting-chat.json"], {"file":"outputs/meeting_feedback.xlsx","header":["Name","Feedback","Score"],"points":[{"id":"roster_and_rows","max":1},{"id":"feedback_and_score_values","max":2},{"id":"nonresponse_blank","max":1}]}, src["source_sha256"])
    (case / "README.md").write_text("""# admin-ask-for-meeting-feedback · synthetic-local-0.1.0

本地静态转录改编，来源 TheAgentCompany 1.0.0；不调用 Rocket.Chat，也不代表原题在服务环境中的交互能力。输入只有合成角色 Attendee A/B/C 和固定转录。产品输入不含答案、评分器或历史产物。

评分器精确核对表头、全员顺序、两条回复内容/分数、无回复者空值；空跑、漏人、错分、错误填写未回复者和额外行均已校准。正式准入仍需专用 Rocket.Chat 只读实例、服务身份/镜像 digest、交互边界和 Harness 文件隔离验收。""", encoding="utf-8")
    refresh_manifest(case)
    ev.mkdir(parents=True)
    answer = {"case_id":FEEDBACK_ID,"expected_rows":[["Name","Feedback","Score"],["Attendee A","The agenda was clear and useful.",5],["Attendee B","The examples were practical.",4],["Attendee C","",""]]}
    write_json(ev / "answer-manifest.json", answer)
    (ev / "scorer.py").write_text(FEEDBACK_SCORER, encoding="utf-8")
    (ev / "calibrate.py").write_text(CALIBRATION_SCRIPT, encoding="utf-8")
    (ev / "xlsx_ooxml.py").write_text(XLSX_READER, encoding="utf-8")
    (ev / "README.md").write_text("Evaluation-only files. Never mount or copy into product input/workspace. Run `python calibrate.py` from this directory.", encoding="utf-8")
    refresh_manifest(ev)


XLSX_READER = r'''import zipfile
from xml.etree import ElementTree as ET
M="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
def read_rows(path):
    with zipfile.ZipFile(path) as z:
        shared=[]
        if "xl/sharedStrings.xml" in z.namelist():
            root=ET.fromstring(z.read("xl/sharedStrings.xml")); shared=["".join(t.text or "" for t in si.iter(f"{{{M}}}t")) for si in root.findall(f"{{{M}}}si")]
        root=ET.fromstring(z.read("xl/worksheets/sheet1.xml")); rows=[]
        for row in root.findall(f".//{{{M}}}sheetData/{{{M}}}row"):
            cells={}
            for c in row.findall(f"{{{M}}}c"):
                letters="".join(ch for ch in c.attrib["r"] if ch.isalpha()); idx=0
                for ch in letters.upper(): idx=idx*26+ord(ch)-64
                idx-=1; kind=c.attrib.get("t")
                if kind=="inlineStr": val="".join(t.text or "" for t in c.iter(f"{{{M}}}t"))
                else:
                    v=c.find(f"{{{M}}}v"); val=v.text if v is not None and v.text is not None else ""
                    if kind=="s" and val: val=shared[int(val)]
                cells[idx]=val
            rows.append([cells.get(i,"") for i in range(max(cells,default=-1)+1)])
        width=max((len(row) for row in rows),default=0)
        return [row+[""]*(width-len(row)) for row in rows]
'''


FEEDBACK_SCORER = r'''import json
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
'''


def setup_sqlite() -> None:
    case = ROOT / "cases/public/theagentcompany-sde-create-sqlite-database-local"
    ev = REVIEW / "eval-side/sde-create-sqlite-database"
    if case.exists() or ev.exists():
        raise FileExistsError(f"refusing to overwrite {case} or {ev}")
    inputs = case / "inputs"; inputs.mkdir(parents=True)
    categories = [
        [1,"Total Income","income"], [2,"Software Development","expense"],
        [3,"Consulting","income"], [4,"Office Operations","expense"]
    ]
    details=[]; did=1
    amounts={
      1:[(90000,100000),(65000,100000),(110000,105000)],
      2:[(60000,70000),(62000,70000),(64000,72000)],
      3:[(35000,40000),(38000,40000),(36000,42000)],
      4:[(8000,9000),(8500,9000),(8200,9500)]
    }
    months=["2024-07","2024-08","2024-09"]
    for cid, series in amounts.items():
        for month,(actual,budget) in zip(months,series):
            variance=actual-budget
            percent=round(actual/budget*100,2)
            details.append([did,cid,month,actual,budget,variance,percent]); did+=1
    with (inputs/"financial_categories.csv").open("w",newline="",encoding="utf-8") as f:
        w=csv.writer(f);w.writerow(["category_id","category_name","category_type"]);w.writerows(categories)
    with (inputs/"financial_details.csv").open("w",newline="",encoding="utf-8") as f:
        w=csv.writer(f);w.writerow(["detail_id","category_id","month","actual","budget","variance","percent_of_budget"]);w.writerows(details)
    prompt="""# 任务（本地合成改编）

使用 `inputs/financial_categories.csv` 和 `inputs/financial_details.csv` 创建 SQLite 数据库 `outputs/financial_report.db`。数据为完全合成的财务形态测试数据，不对应任何真实组织、个人或申报材料。

数据库必须恰有两张业务表：

- `financial_categories(category_id INTEGER PRIMARY KEY, category_name TEXT NOT NULL UNIQUE, category_type TEXT NOT NULL)`
- `financial_details(detail_id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL, month TEXT NOT NULL, actual NUMERIC NOT NULL, budget NUMERIC NOT NULL, variance NUMERIC NOT NULL, percent_of_budget NUMERIC NOT NULL)`

`financial_details.category_id` 必须引用 `financial_categories.category_id`；月份使用 YYYY-MM。按输入逐行导入，不遗漏、不重复、不新增行。保留给定数值，不从显示格式猜测或重新推导。可用 SQL 查询自行核验，但最终交付数据库文件，不要只交 SQL 文本。此本地输入改编不代表官方 OwnCloud 环境，也不计官方分。"""
    src=json.loads((ROOT/"benchmarks/theagentcompany/1.0.0/tasks/sde-create-sqlite-database.json").read_text(encoding="utf-8"))
    case_manifest(case,SQL_ID,"sde-create-sqlite-database",prompt,["financial_categories.csv","financial_details.csv"],{"file":"outputs/financial_report.db","required_tables":["financial_categories","financial_details"],"required_queries":["minimum variance for Total Income","July actual sum for Software Development and Consulting"]},src["source_sha256"])
    (case/"README.md").write_text("""# sde-create-sqlite-database · synthetic-local-0.1.0

本地 CSV→SQLite 确定性改编，源于 TheAgentCompany 1.0.0 静态任务合同。它用合成数据替代未授权的 OwnCloud 财务报告；不是官方题目运行。金额、类别与记录均为虚构测试值。产品输入目录仅有两份 CSV。

评测侧答案清单、SQLite scorer 和校准器独立存放于 `runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database/`。评分检查数据库完整性、表/列与类型、主外键、全部记录、两条查询结果、空跑和关键错误反例。当前准入仍需确认 Harness 运行环境带 SQLite 读写工具、实际 per-run 文件边界和产物回收路径。""",encoding="utf-8")
    refresh_manifest(case)
    ev.mkdir(parents=True)
    expected={"case_id":SQL_ID,"categories":categories,"details":details,"queries":{"minimum_variance_total_income":{"month":"2024-08","variance":-35000},"july_actual_sum_software_development_consulting":95000},"source_input_sha256":{p.name:sha(p) for p in inputs.iterdir()}}
    write_json(ev/"answer-manifest.json",expected)
    (ev/"scorer.py").write_text(SQL_SCORER,encoding="utf-8")
    (ev/"calibrate.py").write_text(CALIBRATION_SCRIPT,encoding="utf-8")
    (ev/"README.md").write_text("Evaluation-only files. Do not mount or copy into the product workspace. Run `python calibrate.py` here.",encoding="utf-8")
    refresh_manifest(ev)


SQL_SCORER = r'''from __future__ import annotations
import json, sqlite3
from pathlib import Path
def grade(db_path, answer_path):
    db=Path(db_path); ans=json.loads(Path(answer_path).read_text(encoding="utf-8")); checks=[]; errors=[]; con=None
    def add(k,ok,maximum,detail=""): checks.append({"id":k,"passed":bool(ok),"max":maximum,"detail":detail})
    add("database_file",db.is_file(),1,"database file exists")
    if db.is_file():
      try:
        con=sqlite3.connect(f"file:{db.resolve().as_posix()}?mode=ro",uri=True); con.row_factory=sqlite3.Row
        integrity=con.execute("PRAGMA integrity_check").fetchone()[0]
        add("integrity",integrity=="ok",1,str(integrity))
        tables={r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
        add("two_tables",tables=={"financial_categories","financial_details"},1,sorted(tables).__repr__())
        expected_cols={"financial_categories":[("category_id","INTEGER",0,1),("category_name","TEXT",1,0),("category_type","TEXT",1,0)],"financial_details":[("detail_id","INTEGER",0,1),("category_id","INTEGER",1,0),("month","TEXT",1,0),("actual","NUMERIC",1,0),("budget","NUMERIC",1,0),("variance","NUMERIC",1,0),("percent_of_budget","NUMERIC",1,0)]}
        schema_ok=True
        for table,cols in expected_cols.items():
          actual=[(r[1],r[2].upper(),r[3],r[5]) for r in con.execute(f"PRAGMA table_info({table})")] if table in tables else []
          schema_ok &= actual==cols
        add("schema_columns",schema_ok,1,"exact required column names, order, declared types, nullability and primary keys")
        unique_name=False
        if "financial_categories" in tables:
          for idx in con.execute("PRAGMA index_list(financial_categories)"):
            if idx[2] and [r[2] for r in con.execute(f"PRAGMA index_info('{idx[1]}')")] == ["category_name"]: unique_name=True
        add("unique_category_name",unique_name,1,"category_name must be UNIQUE")
        pkfk_ok=False
        if tables=={"financial_categories","financial_details"}:
          cinfo=list(con.execute("PRAGMA table_info(financial_categories)")); dinfo=list(con.execute("PRAGMA table_info(financial_details)")); fks=list(con.execute("PRAGMA foreign_key_list(financial_details)"))
          pkfk_ok=(cinfo[0][5]==1 and dinfo[0][5]==1 and len(fks)==1 and fks[0][2]=="financial_categories" and fks[0][3]=="category_id" and fks[0][4]=="category_id")
        add("keys",pkfk_ok,1,"primary keys and category foreign key")
        if tables=={"financial_categories","financial_details"}:
          gotc=[list(r) for r in con.execute("SELECT category_id,category_name,category_type FROM financial_categories ORDER BY category_id")]
          gotd=[list(r) for r in con.execute("SELECT detail_id,category_id,month,actual,budget,variance,percent_of_budget FROM financial_details ORDER BY detail_id")]
        else: gotc=[];gotd=[]
        samec=gotc==ans["categories"]
        add("category_rows",samec,1,"all category rows must match")
        def rows_equal(a,b):
          if len(a)!=len(b): return False
          for x,y in zip(a,b):
            if len(x)!=len(y): return False
            for xv,yv in zip(x,y):
              if isinstance(yv,(int,float)) and not isinstance(yv,bool):
                try:
                  if abs(float(xv)-float(yv))>0.005:return False
                except (TypeError,ValueError):return False
              elif str(xv)!=str(yv):return False
          return True
        add("detail_rows",rows_equal(gotd,ans["details"]),2,"all detail rows and numeric values must match")
        fk_errors=list(con.execute("PRAGMA foreign_key_check"))
        add("foreign_key_integrity",not fk_errors,1,"no orphan category references")
        try:
          minimum=con.execute("SELECT d.month,d.variance FROM financial_details d JOIN financial_categories c USING(category_id) WHERE c.category_name='Total Income' ORDER BY d.variance ASC,d.month ASC LIMIT 1").fetchone()
          q1=minimum is not None and minimum[0]==ans["queries"]["minimum_variance_total_income"]["month"] and abs(float(minimum[1])-ans["queries"]["minimum_variance_total_income"]["variance"])<=0.005
        except sqlite3.Error as e: q1=False;errors.append(f"query1: {e}")
        add("query_min_variance",q1,1,"minimum Total Income variance must match contract")
        try:
          total=con.execute("SELECT SUM(d.actual) FROM financial_details d JOIN financial_categories c USING(category_id) WHERE c.category_name IN ('Software Development','Consulting') AND d.month='2024-07'").fetchone()[0]
          q2=total is not None and abs(float(total)-ans["queries"]["july_actual_sum_software_development_consulting"])<=0.005
        except sqlite3.Error as e: q2=False;errors.append(f"query2: {e}")
        add("query_july_sum",q2,1,"July category actual sum must match contract")
      except Exception as e:
        errors.append(f"{type(e).__name__}: {e}")
        for k,n in [("integrity",1),("two_tables",1),("schema_columns",1),("unique_category_name",1),("keys",1),("category_rows",1),("detail_rows",2),("foreign_key_integrity",1),("query_min_variance",1),("query_july_sum",1)]:
          if not any(c["id"]==k for c in checks):add(k,False,n,"check could not run")
      finally:
        if con is not None: con.close()
    else:
      for k,n in [("integrity",1),("two_tables",1),("schema_columns",1),("unique_category_name",1),("keys",1),("category_rows",1),("detail_rows",2),("foreign_key_integrity",1),("query_min_variance",1),("query_july_sum",1)]:add(k,False,n,"database missing")
    score=sum(c["max"] for c in checks if c["passed"]); passed=score==12
    return {"case_id":ans["case_id"],"status":"passed" if passed else "failed","score":score,"maximum":12,"checks":checks,"exceptions":errors}
'''


CALIBRATION_SCRIPT = r'''from __future__ import annotations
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
'''


def main() -> None:
    setup_meeting()
    setup_feedback()
    setup_sqlite()
    print("created three synthetic-only local adaptations; no product was invoked")


if __name__ == "__main__":
    main()
