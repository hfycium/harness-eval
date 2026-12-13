import contextlib, io, json, posixpath, re, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
import importlib.util

root = Path('/home/cvm-204/spreadsheetbench-eval')
evaluator_path = root / 'public/spreadsheetbench/evaluation/evaluation.py'
spec = importlib.util.spec_from_file_location('spreadsheetbench_official', evaluator_path)
official = importlib.util.module_from_spec(spec)
spec.loader.exec_module(official)
NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
      'p': 'http://schemas.openxmlformats.org/package/2006/relationships'}

def target_cell(case, answer):
    first = case['answer_position'].split(',')[0].strip()
    if '!' in first:
        sheet, cells = first.rsplit('!', 1)
        sheet = sheet.strip("'")
    else:
        sheet, cells = None, first
    cell = cells.split(':')[0]
    with zipfile.ZipFile(answer) as z:
        wb = ET.fromstring(z.read('xl/workbook.xml'))
        rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
        mapping = {r.get('Id'): r.get('Target') for r in rels}
        sheets = wb.find('m:sheets', NS)
        selected = next((s for s in sheets if s.get('name') == sheet), sheets[0])
        rid = selected.get('{%s}id' % NS['r'])
        part = posixpath.normpath(posixpath.join('xl', mapping[rid].lstrip('/')))
        return part, cell

def one_cell_error(answer, output, part, cell):
    pattern = re.compile(rb'(<c\b[^>]*\br="' + re.escape(cell.encode()) + rb'"[^>]*>)(.*?)(</c>)', re.S)
    with zipfile.ZipFile(answer) as source, zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as dest:
        for info in source.infolist():
            data = source.read(info.filename)
            if info.filename == part:
                match = pattern.search(data)
                if not match:
                    raise RuntimeError(f'calibration_cell_missing:{cell}')
                opening = match.group(1)
                if re.search(rb'\bt="[^"]+"', opening):
                    opening = re.sub(rb'\bt="[^"]+"', b't="inlineStr"', opening)
                else:
                    opening = opening[:-1] + b' t="inlineStr">'
                replacement = opening + b'<is><t>SCORER_CALIBRATION_ERROR</t></is>' + match.group(3)
                data = data[:match.start()] + replacement + data[match.end():]
            dest.writestr(info, data)

def compare(case, answer, output):
    with contextlib.redirect_stdout(io.StringIO()):
        passed, detail = official.compare_workbooks(str(answer), str(output), case['instruction_type'], case['answer_position'])
    return {'status': 'blocked' if detail else ('passed' if passed else 'failed'), 'detail': detail}

results = []
for task in ('115-31', '13894', '160-6'):
    for i in (1, 2, 3):
        case_dir = root / 'cases/candidates' / task / f'tc{i}'
        eval_dir = root / 'eval-private/answers' / task / f'tc{i}'
        case = json.loads((case_dir / 'case.json').read_text(encoding='utf-8-sig'))
        answer, noop = eval_dir / 'answer.xlsx', case_dir / 'input.xlsx'
        wrong = eval_dir / 'calibration-one-cell-error.xlsx'
        part, cell = target_cell(case, answer)
        if task == '115-31':
            cell = 'B2'  # data cell; B1 is a header/blank in the source layout
        if task in ('115-31', '160-6'):
            import openpyxl
            wb = openpyxl.load_workbook(answer, data_only=False)
            sheet_name = 'CS' if task == '115-31' else 'SH'
            cell = 'B2' if task == '115-31' else 'A6'
            wb[sheet_name][cell] = 'SCORER_CALIBRATION_ERROR'
            wb.save(wrong)
            wb.close()
        else:
            one_cell_error(answer, wrong, part, cell)
        import openpyxl
        wa = openpyxl.load_workbook(answer, data_only=True, read_only=True)
        ww = openpyxl.load_workbook(wrong, data_only=True, read_only=True)
        first_range = case['answer_position'].split(',')[0].strip()
        sheet_name = first_range.rsplit('!', 1)[0].strip("'") if '!' in first_range else wa.sheetnames[0]
        cell_diff = wa[sheet_name][cell].value != ww[sheet_name][cell].value
        wa.close(); ww.close()
        results.append({'task_id': task, 'instance': i, 'cell': cell,
                        'answer': compare(case, answer, answer),
                        'noop': compare(case, answer, noop),
                        'calibration_cell_value_changed': cell_diff,
                        'single_cell_error': compare(case, answer, wrong)})
print(json.dumps(results, ensure_ascii=False, indent=2, default=str))
