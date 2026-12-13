from openpyxl import load_workbook
paths={'input':'runs/review/spreadsheetbench-manual-candidates-20261209/115-31/tc1/input.xlsx','answer':'runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/eval-side/answers/115-31/tc1/answer.xlsx','output':'runs/review/doubao-spreadsheetbench-artifacts-20261210/115-31/tc1/115-31_1_output.xlsx'}
for role,path in paths.items():
 w=load_workbook(path,data_only=True)
 print(role,{'CS_B1':w['CS']['B1'].value,'S_B1':w['S']['B1'].value,'CS_B2':w['CS']['B2'].value,'S_B2':w['S']['B2'].value})
