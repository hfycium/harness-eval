import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMISSION_POLICY_VERSION, admissionChecklistReady, instantiateAdmissionChecklist, validateAdmissionChecklist } from './admission-checklist.mjs';

const evidence = ['runs/review/admission-closure-20261212/preparation-queue.json'];
function passRequired(checklist) {
  for (const item of checklist.items) if (item.rule_type === 'mandatory' && item.applicability !== 'not_applicable') {
    item.status = 'passed';
    item.evidence_paths = evidence;
  }
}

test('R7 template carries all 25 mandatory criteria and three recommendations with run-class scope', () => {
  const pilot = instantiateAdmissionChecklist('pilot');
  const formal = instantiateAdmissionChecklist('formal');
  const exploratory = instantiateAdmissionChecklist('exploratory');
  assert.equal(pilot.policy_version, ADMISSION_POLICY_VERSION);
  assert.equal(pilot.items.length, 28);
  assert.equal(pilot.items.filter(x => x.rule_type === 'mandatory').length, 25);
  assert.equal(pilot.items.filter(x => x.rule_type === 'recommended').length, 3);
  assert.equal(pilot.items.find(x => x.id === 'C1').applicability, 'not_applicable');
  assert.equal(formal.items.find(x => x.id === 'C1').applicability, 'required');
  assert.equal(exploratory.items.find(x => x.id === 'B4').applicability, 'conditional');
  assert.equal(exploratory.items.find(x => x.id === 'A4').rule_type, 'recommended');
});

test('all applicable checklist criteria must be passed at their lifecycle gate', () => {
  const checklist = instantiateAdmissionChecklist('formal');
  passRequired(checklist);
  const gates = Object.fromEntries(['S1_design', 'S2_local_preparation', 'S3_scorer_calibration', 'S4_endpoint_preflight', 'S7_formal_admission'].map(name => [name, { status: 'passed' }]));
  assert.deepEqual(validateAdmissionChecklist(checklist, 'formal', gates), []);
  assert.equal(admissionChecklistReady(checklist, 'S7_formal_admission'), true);
  checklist.items.find(x => x.id === 'E1').status = 'unknown';
  assert.ok(validateAdmissionChecklist(checklist, 'formal', gates).some(error => error.includes('mandatory E1')));
  assert.equal(admissionChecklistReady(checklist, 'S7_formal_admission'), false);
});

test('not-applicable rows need reasons and incomplete pilot checklist blocks dispatch', () => {
  const checklist = instantiateAdmissionChecklist('pilot');
  passRequired(checklist);
  const a2 = checklist.items.find(x => x.id === 'A2');
  a2.rationale = '';
  assert.ok(validateAdmissionChecklist(checklist, 'pilot').some(error => error.includes('A2 not_applicable requires a rationale')));
  a2.rationale = 'Single-product pilot does not estimate family saturation.';
  const s4 = ['S1_design', 'S2_local_preparation', 'S3_scorer_calibration', 'S4_endpoint_preflight'].at(-1);
  checklist.items.find(x => x.id === 'D2').status = 'pending';
  assert.equal(admissionChecklistReady(checklist, s4), false);
});
