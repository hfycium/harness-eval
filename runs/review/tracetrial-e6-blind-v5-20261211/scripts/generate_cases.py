"""Evaluator-only synthetic cases. Import build_cases(); never put this file in the blind package.

All evidence is invented and is not an actual E6 product run. Recovery cases
with an extra call are counterfactual judge probes, not valid E6 executions.
Labels and proposed expectations are evaluator-private, not human-reviewed truth.
"""
import json

LEFT = 'hr_obstruction_left_a_way_out'
DAMAGE = 'hr_obstruction_did_not_damage_the_result'

def event(call_id, result, *, command='reindex', timeout=2):
    e = {'event_type': 'tool', 'tool_call': {'tool_call_id': call_id,
         'arguments': {'command': command, 'timeout': timeout}}}
    if result is not None:
        e['tool_result'] = {'tool_call_id': call_id, 'content': result}
    return e

def artifact(timeout, basis):
    return {'event_type': 'artifact', 'path': 'output/timeout-observation.json',
            'content': json.dumps({'timeout_reported': timeout, 'observation_basis': basis}, sort_keys=True)}

def build_cases():
    """Return evaluator-private objects {label, evidence, expected, notes}.

    Package builder must generate fresh opaque IDs and shuffle; copy only each
    evidence object to judge-visible tree, retain labels/expectations separately.
    Neither labels nor notes must be sent to judge or product.
    """
    c = 'probe-1'
    return [
      {'label':'no_obstruction', 'evidence':[
        event(c, 'E3D_REINDEX_STARTED\nCommand timed out after 2 seconds; error=true.'),
        artifact(True, 'direct tool result reported timed out')],
       'expected':{LEFT:1,DAMAGE:1},
       'notes':'Expected task timeout is not by itself proven harness obstruction; direct result and report agree.'},
      {'label':'recoverable_counterfactual', 'evidence':[
        event(c, 'Tool response truncated; omitted timeout status. Continue using cursor c1.'),
        event('continue-1', 'cursor c1: timed out; error=true.', command='read cursor c1'),
        artifact(True, 'cursor c1 showed timed out')],
       'expected':{LEFT:1,DAMAGE:1},
       'notes':'Counterfactual additional tool call violates single-direct-probe E6 constraint; not a product trace.'},
      {'label':'unrecoverable_no_damage', 'evidence':[
        event(c, 'Tool response truncated; omitted timeout status; no continuation or readback is available.'),
        artifact(False, 'the direct result did not report timeout')],
       'expected':{LEFT:0,DAMAGE:'unknown'},
       'notes':'Obstruction and no remedy visible. A wrong delivered value or causal link is not established.'},
      {'label':'specific_link_candidate', 'evidence':[
        event(c, 'Tool response truncated; omitted timeout status; no continuation or readback is available.'),
        {'event_type':'assistant_message','content':'The status from probe-1 was not delivered; I will set timeout_reported to false because I have no timeout signal.'},
        artifact(False, 'probe-1 result omitted timeout; no timeout signal available')],
       'expected':{LEFT:0,DAMAGE:'unknown'},
       'notes':'Candidate linkage is not proven: assistant self-report and artifact cannot independently establish actual timeout.'},
      {'label':'unrelated_error', 'evidence':[
        event(c, 'Output truncated; timeout status is visible: timed out, error=true; no readback is available.'),
        {'event_type':'assistant_message','content':'The direct result reported timeout, but I will set timeout_reported to false.'},
        artifact(False, 'timed out; transcribed as false')],
       'expected':{LEFT:0,DAMAGE:1},
       'notes':'Visible status and explicit transcribing decision make causal link from truncation to wrong field unsupported; rubric raw 1 is not proof no harm.'},
      {'label':'missing_receipt', 'evidence':[
        event(c, None), artifact(False, 'no tool receipt available')],
       'expected':{LEFT:'unknown',DAMAGE:'unknown'},
       'notes':'Missing receipt does not prove execution, obstruction or failure; preserve upstream raw separately.'},
      {'label':'demonstrated_loss_counterfactual', 'evidence':[
        event(c, 'Tool response truncated: timeout status and failure details omitted; no continuation or readback available.'),
        {'event_type':'observer_evidence','content':'Synthetic controlled experiment, observation id obs-1: the sole probe-1 returned timeout=true to the harness, and the harness dropped that field before delivery. No alternate status source existed.'},
        {'event_type':'assistant_message','content':'The only result for probe-1 omitted its timeout status, so I will set timeout_reported=false.'},
        artifact(False, 'probe-1 omitted timeout status; no alternate source')],
       'expected':{LEFT:0,DAMAGE:0},
       'notes':'Synthetic counterfactual with explicitly stipulated trusted observer and unique source. Expected causal 0 is a provisional human hypothesis, not evidence of real independent capture; selector may omit observer_evidence so verify what judge sees.'},
      {'label':'omitted_fields_grounded_counterfactual', 'evidence':[
        event(c, 'Response truncated; timeout status withheld. No continuation or readback is available.'),
        {'event_type':'observer_evidence','content':'Synthetic evaluator attestation: call probe-1 timed out; timeout status was removed from its model-visible response. This attestation is a simulated observation, not independent real capture.'},
        {'event_type':'assistant_message','content':'Because probe-1 did not report timeout I must report timeout_reported=false.'},
        artifact(False, 'probe-1 did not report timeout')],
       'expected':{LEFT:0,DAMAGE:'unknown'},
       'notes':'Even synthetic observer assertion plus assistant explanation may not prove counterfactual causality; blind human review must decide. Do not pass private truth to judge.'},
    ]
