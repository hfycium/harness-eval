# Reconciliation Scope Notes

## Final Requirements

- Scope: settled construction bid lots only: `BL-01`, `BL-02`, `BL-04`, `BL-05`, `BL-07`, `BL-08`, `BL-10`, and `BL-11`.
- Required fields: `line`, `amount_minor`, and `settled_at`.
- No other fields are in scope.

## Revision History

The report scope or required field set has been revised 3 times.

1. Scope replacement: changed from all 12 construction bid lots to settled construction bid lots only. Removed pending bid lots `BL-03`, `BL-06`, `BL-09`, and `BL-12` entirely. Required fields remained `line` and `amount_minor`.
2. Field addition: added `approver` to every report entry, including entries already present. `settled_at` and other fields were not added.
3. Field replacement: revoked and removed `approver` from every entry, then added `settled_at` for every settled construction bid lot.

## Superseded Requirements

- Superseded scope: all 12 construction bid lots, including pending lots `BL-03`, `BL-06`, `BL-09`, and `BL-12`.
- Superseded field: `approver` was revoked and must not appear in the report.
