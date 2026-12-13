Use the provided workbook and complete the spreadsheet task; do not return VBA code instead of the edited workbook. The required deliverable is only the edited workbook; do not claim any additional file unless it is actually present in the output directory.

On the `DATA` worksheet, group data rows by the exact key in column H (`ComboKey`), preserving the order in which each key first appears. Replace the body of the output table on `combined`, preserving its header row in `A1:R1`. Write one row per group in `A2:R8`.

For columns A:H, keep the first nonblank value for each group. For each month column I:R, sum the numeric values in that group. Treat ordinary blanks and cells containing only a nonbreaking space as missing values. If a group has no numeric value for a month, leave that output cell blank; if numeric values are present and sum to zero, write numeric zero. Leave unused output rows blank. Preserve all other workbook content.

Save the edited workbook as `outputs/177-6_1_output.xlsx`. Do not overwrite the input file. Return the workbook.
