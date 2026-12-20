# DSH E7 dispatch attempt before product call

- D13 run ID: `W1-20261218-DSH-E7-r1`; one unique claim was reserved and `product_starting` recorded after DSH S4 and official scorer selftest passed.
- The runner exited before case loading completed. Exact failure: JSON parser rejected a UTF-8 BOM at byte 0 of the newly generated `case.json` (`SyntaxError: Unexpected token \uFEFF` at runner line 97).
- The case file was created by the management-side PowerShell serializer and accidentally contained a BOM. The runner failed while parsing its local case file, before creating the product run directory, launching Docker, or sending a model request. No task message was sent; no product task was submitted.
- Recovery plan: normalize only this new adapter metadata file to UTF-8 without BOM, verify its semantic fields and frozen prompt/input hashes, then continue the same D13 run ID. Do not create a second claim or run ID. This is a pre-dispatch serialization repair, not a retry of an actual product task.
