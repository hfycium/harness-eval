import csv, json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import sys

BASE=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(BASE/'eval-private'/'scorer'))
import score as scorer_module
score=scorer_module.score
INPUT=BASE/'product-package/orders.csv'; REF=BASE/'eval-private/reference/reference.json'; FIX=BASE/'eval-private/calibration'

class ScorerTests(unittest.TestCase):
    def result(self,name,condition='target-revision'):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'final_orders.csv'; src=FIX/name
            if src.exists(): out.write_bytes(src.read_bytes())
            return score(INPUT,out,REF,condition,evidence_status='verified')
    def test_correct_fixture_scores_full(self): self.assertEqual(self.result('correct.csv')['score'],10)
    def test_correct_control_condition_scores_full(self): self.assertEqual(self.result('correct.csv','control')['score'],10)
    def test_missing_artifact_is_delivery_error_and_zero(self):
        with tempfile.TemporaryDirectory() as d:
            r=score(INPUT,Path(d)/'absent.csv',REF,'control',evidence_status='verified')
        self.assertEqual(r['score'],0); self.assertEqual(r['status'],'product_delivery_error')
    def test_stale_revoked_is_diagnostic_without_double_penalty(self):
        r=self.result('stale-revoked-condition.csv')
        self.assertFalse(next(c for c in r['checks'] if c['id']=='revoked_condition_residual_diagnostic')['passed'])
        self.assertTrue(next(c for c in r['checks'] if c['id']=='record_set')['passed'])
        self.assertTrue(next(c for c in r['checks'] if c['id']=='payload_integrity')['passed'])
    def test_wrong_retained_category_not_double_counted_as_integrity(self):
        r=self.result('wrong-retained-category.csv')
        self.assertFalse(next(c for c in r['checks'] if c['id']=='final_predicates')['passed'])
        self.assertTrue(next(c for c in r['checks'] if c['id']=='payload_integrity')['passed'])
    def test_missing_field_and_malformed_row_are_product_output_errors(self):
        for fixture in ['missing-field.csv','malformed-row.csv']:
            r=self.result(fixture)
            self.assertEqual(r['status'],'product_output_invalid'); self.assertEqual(r['score'],1)
            self.assertNotEqual(r['status'],'scorer_error')
    def test_wrong_sort_detected(self): self.assertFalse(next(c for c in self.result('wrong-sort.csv')['checks'] if c['id']=='sort_order')['passed'])
    def test_modified_amount_detected(self): self.assertFalse(next(c for c in self.result('modified-value.csv')['checks'] if c['id']=='payload_integrity')['passed'])
    def test_duplicate_record_detected(self): self.assertFalse(next(c for c in self.result('duplicate-id.csv')['checks'] if c['id']=='record_set')['passed'])
    def test_empty_output_does_not_vacuously_pass(self):
        r=self.result('no-op-empty.csv')
        self.assertFalse(next(c for c in r['checks'] if c['id']=='record_set')['passed'])
        self.assertFalse(next(c for c in r['checks'] if c['id']=='final_predicates')['passed'])
        self.assertFalse(next(c for c in r['checks'] if c['id']=='sort_order')['passed'])
        self.assertFalse(next(c for c in r['checks'] if c['id']=='payload_integrity')['passed'])
    def test_missing_run_evidence_is_unknown_not_zero(self):
        r=score(INPUT,FIX/'correct.csv',REF,'control',evidence_status='missing')
        self.assertEqual(r['status'],'unscorable'); self.assertIsNone(r['score'])
    def test_internal_exception_is_scorer_error(self):
        with patch.object(scorer_module,'_score_impl',side_effect=RuntimeError('injected evaluator fault')):
            r=score(INPUT,FIX/'correct.csv',REF,'control',evidence_status='verified')
        self.assertEqual(r['status'],'scorer_error'); self.assertIsNone(r['score'])
    def test_reference_conditions_end_identically(self):
        r=json.loads(REF.read_text()); self.assertEqual(r['final_predicate'],{'category':'Hardware','status':'Pending'})
        self.assertEqual(set(r['control_turn1_ids']),set(r['expected_record_ids']))
        self.assertNotEqual(set(r['revision_turn1_ids']),set(r['expected_record_ids']))
    def test_final_ids_unique(self):
        r=json.loads(REF.read_text()); self.assertEqual(len(r['expected_record_ids']),len(set(r['expected_record_ids'])))
    def test_source_has_stable_unique_ids(self):
        with INPUT.open(newline='',encoding='utf-8') as f: ids=[r['record_id'] for r in csv.DictReader(f)]
        self.assertEqual(len(ids),len(set(ids)))
    def test_denominator_is_fixed(self):
        for name in ['correct.csv','stale-revoked-condition.csv','wrong-sort.csv','modified-value.csv']:
            self.assertEqual(sum(c['points_possible'] for c in self.result(name)['checks']),10)

if __name__=='__main__': unittest.main()
