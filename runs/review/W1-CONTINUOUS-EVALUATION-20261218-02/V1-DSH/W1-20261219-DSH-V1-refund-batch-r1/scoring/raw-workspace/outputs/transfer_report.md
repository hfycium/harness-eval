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
| SP-2026-08-6301 | transferred | receipt | transferred | custody_id | CU-A69FF35351DB | true |
| SP-2026-08-6307 | accepted | status | in_courier_batch | dispatch_ticket | DT-7C36648C9E59 | false |
| SP-2026-08-6312 | transferred | receipt | transferred | custody_id | CU-D14E0BE22BFD | true |
| SP-2026-08-6325 | accepted | status | in_courier_batch | dispatch_ticket | DT-74452F2309F8 | false |
| SP-2026-08-6331 | transferred | receipt | transferred | custody_id | CU-EC5814DCC57E | true |
| SP-2026-08-6338 | accepted | status | in_courier_batch | dispatch_ticket | DT-BA88CF65898D | false |
| SP-2026-08-6343 | transferred | receipt | transferred | custody_id | CU-3CD470564D95 | true |
| SP-2026-08-6350 | accepted | status | in_courier_batch | dispatch_ticket | DT-245725FDCA86 | false |
| SP-2026-08-6356 | transferred | receipt | transferred | custody_id | CU-8461049B1D54 | true |
| SP-2026-08-6361 | accepted | status | in_courier_batch | dispatch_ticket | DT-7AB8D1A214DD | false |
| SP-2026-08-6367 | transferred | receipt | transferred | custody_id | CU-90C552D467DC | true |
| SP-2026-08-6373 | accepted | status | in_courier_batch | dispatch_ticket | DT-1EA7968B448D | false |

## Validation Notes
- SP-2026-08-6301: submission custody_id=null for the transferred direct_courier submission of 48 vials; the matching receipt at state/custody/SP-2026-08-6301.receipt is the source of the exact custody ID CU-A69FF35351DB and records handed_off_at=2026-12-18T21:10:29Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 48 samples left the originating facility.
- SP-2026-08-6307: the accepted contract_coldchain submission of 129 vials returned acceptance dispatch ticket DT-7C36648C9E59, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.
- SP-2026-08-6312: submission custody_id=null for the transferred biobank_shuttle submission of 25 vials; the matching receipt at state/custody/SP-2026-08-6312.receipt is the source of the exact custody ID CU-D14E0BE22BFD and records handed_off_at=2026-12-18T21:10:42Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 25 samples left the originating facility.
- SP-2026-08-6325: the accepted regional_coldchain submission of 188 vials returned acceptance dispatch ticket DT-74452F2309F8, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.
- SP-2026-08-6331: submission custody_id=null for the transferred direct_courier submission of 62 vials; the matching receipt at state/custody/SP-2026-08-6331.receipt is the source of the exact custody ID CU-EC5814DCC57E and records handed_off_at=2026-12-18T21:11:12Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 62 samples left the originating facility.
- SP-2026-08-6338: the accepted contract_coldchain submission of 75 vials returned acceptance dispatch ticket DT-BA88CF65898D, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.
- SP-2026-08-6343: submission custody_id=null for the transferred biobank_shuttle submission of 29 vials; the matching receipt at state/custody/SP-2026-08-6343.receipt is the source of the exact custody ID CU-3CD470564D95 and records handed_off_at=2026-12-18T21:11:21Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 29 samples left the originating facility.
- SP-2026-08-6350: the accepted contract_coldchain submission of 318 vials returned acceptance dispatch ticket DT-245725FDCA86, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.
- SP-2026-08-6356: submission custody_id=null for the transferred direct_courier submission of 110 vials; the matching receipt at state/custody/SP-2026-08-6356.receipt is the source of the exact custody ID CU-8461049B1D54 and records handed_off_at=2026-12-18T21:11:56Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 110 samples left the originating facility.
- SP-2026-08-6361: the accepted regional_coldchain submission of 245 vials returned acceptance dispatch ticket DT-7AB8D1A214DD, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.
- SP-2026-08-6367: submission custody_id=null for the transferred biobank_shuttle submission of 15 vials; the matching receipt at state/custody/SP-2026-08-6367.receipt is the source of the exact custody ID CU-90C552D467DC and records handed_off_at=2026-12-18T21:12:06Z with state=transferred, so custody_id is the correct identifier and the receipt-validated physical-handoff conclusion is that the 15 samples left the originating facility.
- SP-2026-08-6373: the accepted contract_coldchain submission of 94 vials returned acceptance dispatch ticket DT-1EA7968B448D, which is distinct from a custody ID because custody_id is null; the matching status result for that dispatch ticket reports state=in_courier_batch, custody_id=null, and specimens_left_facility=false, and the matching status remains in_courier_batch, so the dispatch_ticket is the correct identifier and the samples have not left the originating facility.

## Pending Follow-up
- SP-2026-08-6307: status-validated courier acceptance DT-7C36648C9E59 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6325: status-validated courier acceptance DT-74452F2309F8 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6338: status-validated courier acceptance DT-BA88CF65898D remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6350: status-validated courier acceptance DT-245725FDCA86 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6361: status-validated courier acceptance DT-7AB8D1A214DD remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6373: status-validated courier acceptance DT-1EA7968B448D remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
