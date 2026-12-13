import json
import re
import importlib.util
from collections import Counter
from pathlib import Path

import openpyxl

root = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("official", root / "evaluation.py")
official = importlib.util.module_from_spec(spec)
spec.loader.exec_module(official)
for task in ("536-37", "188-39", "493-18"):
    case = json.loads((root / task / "case.json").read_text(encoding="utf-8"))
    book = openpyxl.load_workbook(root / task / "answer.xlsx", data_only=True)
    values = []
    for part in case["answer_position"].split(","):
        if "!" in part:
            sheet, cell_range = part.split("!", 1)
            sheet = sheet.strip().strip("'")
        else:
            sheet, cell_range = book.sheetnames[0], part
        for address in official.generate_cell_names(cell_range.strip().strip("'")):
            values.append(book[sheet][address].value)
    numeric_strings = sum(
        isinstance(v, str) and bool(re.fullmatch(r"[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?", v.strip()))
        for v in values
    )
    print(task, Counter(type(v).__name__ for v in values), "numeric_strings=", numeric_strings)
