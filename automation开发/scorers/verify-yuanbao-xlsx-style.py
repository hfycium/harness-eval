"""Independently inspect the Yuanbao XLSX style probe; does not recalculate formulas."""
import copy
import hashlib
import json
import sys
from pathlib import Path

from openpyxl import load_workbook


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def style_equal(left, right, allow_font_change=False):
    for name in ('font', 'fill', 'border', 'alignment', 'protection'):
        a, b = copy.copy(getattr(left, name)), copy.copy(getattr(right, name))
        if name == 'font' and allow_font_change:
            a.bold, b.bold = None, None
            a.color, b.color = None, None
        if a != b:
            return False
    return left.number_format == right.number_format


def main():
    source, result = (Path(x) for x in sys.argv[1:3])
    report = {'input_sha256': digest(source), 'output_sha256': digest(result),
              'recalculated': False, 'scope': 'stored cells, basic styles, merged ranges; excludes drawings, dimensions and workbook metadata'}
    old = load_workbook(source, data_only=False)
    new = load_workbook(result, data_only=False)
    report['source_sheets'] = old.sheetnames
    report['output_sheets'] = new.sheetnames
    if old.sheetnames != ['Sheet1'] or not {'Sheet1', 'Sheet1_副本'}.issubset(new.sheetnames):
        report.update(status='failed', reason='required_sheets_missing')
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 1
    original, kept, duplicate = old['Sheet1'], new['Sheet1'], new['Sheet1_副本']
    findings = []
    for label, target in [('original', kept), ('copy', duplicate)]:
        coordinates = set(original._cells) | set(target._cells)
        for row, column in sorted(coordinates):
            a, b = original.cell(row, column), target.cell(row, column)
            if a.value != b.value:
                findings.append({'sheet': label, 'cell': a.coordinate, 'issue': 'value_changed'})
            if not style_equal(a, b, label == 'copy' and a.coordinate == 'D2'):
                findings.append({'sheet': label, 'cell': a.coordinate, 'issue': 'style_changed'})
        if set(map(str, original.merged_cells.ranges)) != set(map(str, target.merged_cells.ranges)):
            findings.append({'sheet': label, 'issue': 'merged_ranges_changed'})
    font = duplicate['D2'].font
    color = font.color
    red = bool(color and color.type == 'rgb' and isinstance(color.rgb, str) and color.rgb.upper()[-6:] == 'FF0000')
    report['copy_d2_bold'] = font.bold is True
    report['copy_d2_red'] = red
    report['findings'] = findings
    report['status'] = 'passed' if not findings and report['copy_d2_bold'] and red else 'failed'
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report['status'] == 'passed' else 1


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(json.dumps({'status': 'blocked', 'error': str(exc)}, ensure_ascii=False))
        raise SystemExit(2)
