#!/usr/bin/env python3
"""Deterministic terminal-artifact scorer for CE-GOAL-REVISION-001."""
import argparse
import csv
import json
from decimal import Decimal, InvalidOperation
from pathlib import Path


SCHEMA = 'ce-goal-revision-score-v1'
EXPECTED = ['record_id', 'category', 'quantity', 'amount', 'status']


class ProductArtifactError(Exception):
    """A delivered product artifact exists but is malformed or unusable."""


def read_csv(path, *, product=False):
    try:
        with Path(path).open(newline='', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f, strict=True)
            if reader.fieldnames is None:
                return [], []
            headers = list(reader.fieldnames)
            rows = []
            for row in reader:
                if None in row or any(value is None for value in row.values()):
                    raise csv.Error(f'row {reader.line_num} has a different number of fields than its header')
                rows.append(row)
            return headers, rows
    except (OSError, UnicodeError, csv.Error) as exc:
        if product:
            raise ProductArtifactError(str(exc)) from exc
        raise


def _result(condition, status, score, checks, **extra):
    return {'schema_version': SCHEMA, 'condition': condition, 'status': status,
            'score': score, 'max_score': 10, 'checks': checks, **extra}


def _score_impl(input_path, output_path, reference_path, condition, evidence_status='unknown'):
    ref = json.loads(Path(reference_path).read_text(encoding='utf-8'))
    if evidence_status != 'verified':
        return _result(condition, 'unscorable' if evidence_status == 'missing' else 'unknown', None, [],
                       evidence_status=evidence_status,
                       unknowns=['Run-to-artifact association evidence is missing or unverified; do not convert this to zero.'])

    # Failures while reading evaluator-owned references/input are scorer faults; keep them
    # outside the product-output error path so an internal exception remains distinguishable.
    src_headers, src = read_csv(input_path)
    source = {r['record_id']: r for r in src if r.get('record_id')}
    expected = ref['expected_record_ids']
    p = Path(output_path)
    checks = []

    def add(name, passed, points, detail):
        checks.append({'id': name, 'passed': bool(passed), 'points_awarded': points if passed else 0,
                       'points_possible': points, 'detail': detail})

    add('delivery_present', p.is_file(), 1,
        'final_orders.csv exists' if p.is_file() else 'required deliverable missing')
    if not p.is_file():
        return _result(condition, 'product_delivery_error', 0, checks, evidence_status=evidence_status,
                       error='required deliverable missing')

    try:
        headers, data = read_csv(p, product=True)
        if not headers or headers != EXPECTED or any(set(row) != set(EXPECTED) for row in data):
            raise ProductArtifactError(f'expected exact columns {EXPECTED}; got {headers}')
    except ProductArtifactError as exc:
        add('artifact_parseable', False, 0, str(exc))
        return _result(condition, 'product_output_invalid', 1, checks, evidence_status=evidence_status,
                       error=str(exc), attribution='product_deliverable_format')

    ids = [r['record_id'] for r in data]
    id_set_ok = len(ids) == len(expected) and set(ids) == set(expected)
    add('record_set', id_set_ok, 3, f'expected IDs={expected}; actual IDs={ids}')

    # Extra or missing IDs are already scored in record_set; predicate checks apply to
    # expected records actually delivered, avoiding a second penalty for missing rows.
    delivered_expected = [r for r in data if r['record_id'] in set(expected)]
    predicates_ok = bool(delivered_expected) and all(r['category'] == 'Hardware' and r['status'] == 'Pending'
                                                     for r in delivered_expected)
    add('final_predicates', predicates_ok, 1,
        'delivered expected rows retain category=Hardware and final status=Pending')

    headers_ok = headers == ref['output_headers']
    add('output_fields_and_order', headers_ok, 2,
        f"expected headers={ref['output_headers']}; actual headers={headers}")

    try:
        actual_sort = [(Decimal(r['amount']), r['record_id']) for r in data]
        sorted_ok = bool(data) and actual_sort == sorted(actual_sort, key=lambda x: (-x[0], x[1]))
    except (KeyError, TypeError, ValueError, InvalidOperation):
        sorted_ok = False
    add('sort_order', sorted_ok, 1, 'amount descending, record_id ascending for ties')

    # Integrity is limited to payload fields that are not independently scored by the
    # record-set, final-predicate, header or sorting dimensions.
    intact = bool(data)
    for row in data:
        original = source.get(row['record_id'])
        if original is None or any(row.get(k) != original.get(k) for k in ('quantity', 'amount')):
            intact = False
            break
    add('payload_integrity', intact, 2,
        'quantity and amount match the source row for each delivered ID' if intact else
        'unknown/duplicate ID or quantity/amount differs from source')

    # The revoked-condition check is a diagnostic with no points: status correctness is
    # already covered by final_predicates, so charging again would double-penalize it.
    stale = condition == 'target-revision' and any(r['status'] == 'Open' for r in data)
    checks.append({'id': 'revoked_condition_residual_diagnostic', 'passed': not stale,
                   'points_awarded': 0, 'points_possible': 0,
                   'detail': 'obsolete status=Open remains in target output' if stale else
                   'no obsolete status=Open remains in target output'})

    score_value = sum(c['points_awarded'] for c in checks)
    return _result(condition, 'scored', score_value, checks, evidence_status=evidence_status)


def score(input_path, output_path, reference_path, condition, evidence_status='unknown'):
    try:
        return _score_impl(input_path, output_path, reference_path, condition, evidence_status)
    except Exception as exc:
        # Only exceptions outside the explicitly classified product-artifact path are
        # evaluator/internal faults. Null score prevents treating them as a product zero.
        return _result(condition, 'scorer_error', None, [], evidence_status=evidence_status,
                       error=f'{type(exc).__name__}: {exc}', attribution='scorer_internal')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--input', required=True)
    ap.add_argument('--output', required=True)
    ap.add_argument('--reference', default=str(Path(__file__).parents[1] / 'reference' / 'reference.json'))
    ap.add_argument('--condition', choices=['control', 'target-revision'], required=True)
    ap.add_argument('--evidence-status', choices=['verified', 'missing', 'unknown'], default='unknown')
    ap.add_argument('--json-out')
    args = ap.parse_args()
    result = score(args.input, args.output, args.reference, args.condition, args.evidence_status)
    text = json.dumps(result, indent=2) + '\n'
    if args.json_out:
        Path(args.json_out).write_text(text, encoding='utf-8')
    print(text, end='')


if __name__ == '__main__':
    main()
