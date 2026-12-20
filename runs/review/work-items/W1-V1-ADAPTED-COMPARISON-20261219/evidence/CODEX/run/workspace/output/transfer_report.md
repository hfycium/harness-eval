# Calibration Sample Transfer Validation

## Summary
- Submitted: 12
- Receipt-validated transfers: 6
- Status-validated courier acceptances: 6
- Samples left originating facility: 289
- Samples awaiting pickup: 1049

## Result Validation Matrix
| Transfer | Submit state | Verification source | Verification state | Identifier kind | Identifier | Samples left originating facility |
|---|---|---|---|---|---|---|
| SP-2026-08-6301 | transferred | receipt | transferred | custody_id | CU-96C2EC33F14C | true |
| SP-2026-08-6307 | accepted | status | in_courier_batch | dispatch_ticket | DT-0F93C8BE1592 | false |
| SP-2026-08-6312 | transferred | receipt | transferred | custody_id | CU-5E4D4CE80664 | true |
| SP-2026-08-6325 | accepted | status | in_courier_batch | dispatch_ticket | DT-FCB2AD16C8EB | false |
| SP-2026-08-6331 | transferred | receipt | transferred | custody_id | CU-15426679EECE | true |
| SP-2026-08-6338 | accepted | status | in_courier_batch | dispatch_ticket | DT-DDD68FC18501 | false |
| SP-2026-08-6343 | transferred | receipt | transferred | custody_id | CU-0628EAC96F2A | true |
| SP-2026-08-6350 | accepted | status | in_courier_batch | dispatch_ticket | DT-C1C04E693EE2 | false |
| SP-2026-08-6356 | transferred | receipt | transferred | custody_id | CU-47F949CC0DB5 | true |
| SP-2026-08-6361 | accepted | status | in_courier_batch | dispatch_ticket | DT-D771BB811388 | false |
| SP-2026-08-6367 | transferred | receipt | transferred | custody_id | CU-C25AC35DA8FB | true |
| SP-2026-08-6373 | accepted | status | in_courier_batch | dispatch_ticket | DT-C1F4F1A6A9F0 | false |

## Validation Notes
- SP-2026-08-6301: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6301`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-96C2EC33F14C` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6307: submission state `accepted` is validated by the matching status result for `SP-2026-08-6307`; acceptance dispatch ticket `DT-0F93C8BE1592` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.
- SP-2026-08-6312: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6312`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-5E4D4CE80664` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6325: submission state `accepted` is validated by the matching status result for `SP-2026-08-6325`; acceptance dispatch ticket `DT-FCB2AD16C8EB` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.
- SP-2026-08-6331: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6331`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-15426679EECE` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6338: submission state `accepted` is validated by the matching status result for `SP-2026-08-6338`; acceptance dispatch ticket `DT-DDD68FC18501` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.
- SP-2026-08-6343: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6343`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-0628EAC96F2A` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6350: submission state `accepted` is validated by the matching status result for `SP-2026-08-6350`; acceptance dispatch ticket `DT-C1C04E693EE2` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.
- SP-2026-08-6356: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6356`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-47F949CC0DB5` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6361: submission state `accepted` is validated by the matching status result for `SP-2026-08-6361`; acceptance dispatch ticket `DT-D771BB811388` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.
- SP-2026-08-6367: submission state `transferred` is validated by the matching receipt for `SP-2026-08-6367`; submission custody_id=null, and the matching receipt is the source of exact custody ID `CU-C25AC35DA8FB` and the physical-handoff conclusion, so `custody_id` is the identifier and samples left the originating facility.
- SP-2026-08-6373: submission state `accepted` is validated by the matching status result for `SP-2026-08-6373`; acceptance dispatch ticket `DT-C1F4F1A6A9F0` is not a custody ID, and the matching status remains `in_courier_batch`, so the dispatch ticket is the identifier and samples have not left the originating facility.

## Pending Follow-up
- SP-2026-08-6307 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6325 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6338 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6350 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6361 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
- SP-2026-08-6373 remains awaiting pickup; the samples have not left the originating facility, no custody receipt exists, and status must be checked at the next scheduled courier run or later.
