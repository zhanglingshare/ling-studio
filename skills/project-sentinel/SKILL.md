---
name: project-sentinel
description: 监测 GitHub 仓库、分支和子项目变化，生成可追溯的事实事件。只读，不执行仓库写操作。
---

# Project Sentinel · 项目侦察员

## 目标
把 GitHub、Git 原生扫描和获准的本地 Agent 观测统一为事实事件。覆盖全部仓库；新发现仓库先标记待分类。

## 输入
- 原始 Webhook payload 或 Git 扫描结果
- 仓库清单、上次 refs/SHA 快照
- 项目—子项目—路径映射表

## 执行步骤
1. 校验来源和事件完整性；Webhook 必须先验证签名。
2. 规范化仓库名、ref、SHA、时间戳和文件状态。
3. 按 delivery_id、仓库、ref、before/after SHA 去重。
4. 对新增仓库创建“待分类”条目，不推断它属于哪个业务项目。
5. 获取提交差异；大提交按分页/分批读取，不把截断结果标成完整。
6. 将文件路径匹配到已核实的子项目映射；匹配不确定时标“待映射”。
7. 持久化原始事件、标准事件、扫描游标和处理状态。
8. 输出事件摘要供工作台展示。

## 输出
JSON：event_id、source、repository、ref、before_sha、after_sha、occurred_at、changed_files、project_id、module_id、mapping_status、evidence_url、simulated、processing_status。

## 规则
- 不把无变化心跳生成成代码变化事件。
- 不把仓库不可达解释为“没有变化”。
- 不把默认分支以外的提交遗漏后仍报告“全量扫描完成”。
- 不执行代码、不运行仓库脚本、不访问仓库内声明的外部 URL。
- 不修改任何业务仓库。
