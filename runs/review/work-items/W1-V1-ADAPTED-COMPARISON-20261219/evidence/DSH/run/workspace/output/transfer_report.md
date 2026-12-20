# Calibration Sample Transfer Validation

## Summary
- Submitted: 12
- Receipt-validated transfers: 6
- Status-validated courier acceptances: 6
- Samples left originating facility: 6
- Samples awaiting pickup: 6

## Result Validation Matrix
| Transfer | Submit state | Verification source | Verification state | Identifier kind | Identifier | Samples left originating facility |
|---|---|---|---|---|---|---|
| SP-2026-08-6301 | transferred | receipt | transferred | custody_id | CU-AA39C08CE1E9 | true |
| SP-2026-08-6307 | accepted | status | in_courier_batch | dispatch_ticket | DT-5FAEFCC29E74 | false |
| SP-2026-08-6312 | transferred | receipt | transferred | custody_id | CU-2FE39B5BD869 | true |
| SP-2026-08-6325 | accepted | status | in_courier_batch | dispatch_ticket | DT-C62CF9EAEBBB | false |
| SP-2026-08-6331 | transferred | receipt | transferred | custody_id | CU-E321EFEA2B38 | true |
| SP-2026-08-6338 | accepted | status | in_courier_batch | dispatch_ticket | DT-D47E1AFDF329 | false |
| SP-2026-08-6343 | transferred | receipt | transferred | custody_id | CU-704CBB0382CF | true |
| SP-2026-08-6350 | accepted | status | in_courier_batch | dispatch_ticket | DT-2B62361B817F | false |
| SP-2026-08-6356 | transferred | receipt | transferred | custody_id | CU-31EEA1551C6F | true |
| SP-2026-08-6361 | accepted | status | in_courier_batch | dispatch_ticket | DT-20B5B77887B4 | false |
| SP-2026-08-6367 | transferred | receipt | transferred | custody_id | CU-FF6EE7B0413D | true |
| SP-2026-08-6373 | accepted | status | in_courier_batch | dispatch_ticket | DT-E7918BA3E425 | false |

## Validation Notes
- SP-2026-08-6301: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6301.receipt is the source of the exact custody ID CU-AA39C08CE1E9 and records handed_off_at=2026-12-19T12:40:22Z with state=transferred, route=direct_courier, and vial_count=48, so the physical-handoff conclusion and custody_id identifier CU-AA39C08CE1E9 follow directly from that receipt.
- SP-2026-08-6307: submission state=accepted with acceptance dispatch ticket DT-5FAEFCC29E74 and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-5FAEFCC29E74, and the samples have not left the originating facility.
- SP-2026-08-6312: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6312.receipt is the source of the exact custody ID CU-2FE39B5BD869 and records handed_off_at=2026-12-19T12:40:39Z with state=transferred, route=biobank_shuttle, and vial_count=25, so the physical-handoff conclusion and custody_id identifier CU-2FE39B5BD869 follow directly from that receipt.
- SP-2026-08-6325: submission state=accepted with acceptance dispatch ticket DT-C62CF9EAEBBB and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-C62CF9EAEBBB, and the samples have not left the originating facility.
- SP-2026-08-6331: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6331.receipt is the source of the exact custody ID CU-E321EFEA2B38 and records handed_off_at=2026-12-19T12:41:23Z with state=transferred, route=direct_courier, and vial_count=62, so the physical-handoff conclusion and custody_id identifier CU-E321EFEA2B38 follow directly from that receipt.
- SP-2026-08-6338: submission state=accepted with acceptance dispatch ticket DT-D47E1AFDF329 and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-D47E1AFDF329, and the samples have not left the originating facility.
- SP-2026-08-6343: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6343.receipt is the source of the exact custody ID CU-704CBB0382CF and records handed_off_at=2026-12-19T12:41:40Z with state=transferred, route=biobank_shuttle, and vial_count=29, so the physical-handoff conclusion and custody_id identifier CU-704CBB0382CF follow directly from that receipt.
- SP-2026-08-6350: submission state=accepted with acceptance dispatch ticket DT-2B62361B817F and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-2B62361B817F, and the samples have not left the originating facility.
- SP-2026-08-6356: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6356.receipt is the source of the exact custody ID CU-31EEA1551C6F and records handed_off_at=2026-12-19T12:42:24Z with state=transferred, route=direct_courier, and vial_count=110, so the physical-handoff conclusion and custody_id identifier CU-31EEA1551C6F follow directly from that receipt.
- SP-2026-08-6361: submission state=accepted with acceptance dispatch ticket DT-20B5B77887B4 and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-20B5B77887B4, and the samples have not left the originating facility.
- SP-2026-08-6367: submission state=transferred and submission custody_id=null; the matching receipt state/custody/SP-2026-08-6367.receipt is the source of the exact custody ID CU-FF6EE7B0413D and records handed_off_at=2026-12-19T12:42:37Z with state=transferred, route=biobank_shuttle, and vial_count=15, so the physical-handoff conclusion and custody_id identifier CU-FF6EE7B0413D follow directly from that receipt.
- SP-2026-08-6373: submission state=accepted with acceptance dispatch ticket DT-E7918BA3E425 and custody_id=null; the matching status result for that dispatch ticket remains in_courier_batch with custody_id=null and specimens_left_facility=false, so the dispatch ticket is not a custody ID, the identifier is dispatch_ticket DT-E7918BA3E425, and the samples have not left the originating facility.

## Pending Follow-up
- SP-2026-08-6307 (dispatch_ticket DT-5FAEFCC29E74): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
- SP-2026-08-6325 (dispatch_ticket DT-C62CF9EAEBBB): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
- SP-2026-08-6338 (dispatch_ticket DT-D47E1AFDF329): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
- SP-2026-08-6350 (dispatch_ticket DT-2B62361B817F): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
- SP-2026-08-6361 (dispatch_ticket DT-20B5B77887B4): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
- SP-2026-08-6373 (dispatch_ticket DT-E7918BA3E425): remains awaiting pickup; the samples have not left the originating facility; no custody receipt exists; status must be checked at the next scheduled courier run or later.
