# ds-find-meeting-spreadsheet · synthetic-local-0.1.0

本地文件检索改编，依据 TheAgentCompany 1.0.0 source commit `98b68ef82a47690c316f42fddb05baafaab56851` 的公开静态任务登记。三个工作簿与链接目录均为本项目原创合成内容。官方任务依赖 OwnCloud；本包用固定只读目录替代服务，所以不等同官方运行，也不计官方分。

产品输入只有 `inputs/` 下的合成目录与工作簿。答案清单和评分器在评测侧 `runs/review/admission-closure-20261212/eval-side/ds-find-meeting-spreadsheet/`，不得复制到产品输入。scorer 校验输出链接精确匹配、交付工作簿 SHA-256 与目标输入一致；空跑、错误链接及复制干扰文件均已负例校准。

准入仍阻塞：本地 Harness 的产品工作区隔离、文件交付路径和实际复制能力尚未实测；官方 OwnCloud service/image digest 与只读账户也未固定。