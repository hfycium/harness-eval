I'm trying to sum values in the 'Amount' column of a table for a given month, using a SUMIFS function in Excel. My equation seems correct but isn't working. The formula I used is =SUMIFS(Table1[[#Headers],[Amount]],Table1[[#Headers],[Date]], ">="&E4,Table1[[#Headers],[Date]],"<="&F4), where Table1 contains my data, E4 is the first day of the month, and F4 is the last day of the month, which I've determined using the =EOMONTH(E4,0) function. After trying a suggested correction, which was similar but without the headers part in the range references, it still wouldn't work. However, it was later identified that the table in my worksheet is actually named Table13 and not Table1. After using the correct table name, the formula started working. Why wasn't the equation working with 'Table1', and what should I look for to avoid this kind of mistake?

请使用随任务提供的工作簿，按原任务要求完成修改。目标答案位置为：G4:G11。
将完成后的工作簿另存为 `outputs/58296_3_output.xlsx`，不要覆盖输入文件。
完成后简要说明产物路径。
