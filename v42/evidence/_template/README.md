# 全链路案卷 · 使用说明

## 一个任务一页

正式路径：`v42/evidence/<task_id>/index.html`，数据文件：`v42/evidence/<task_id>/case.json`。

- `page_type: "flagship"`：保留专属定制页（如 `M-20270101-002` 的三维/统计大屏）。
- `page_type: "template"`：用通用模板 `_template/case.html` 渲染。

## 新增一件案子

1. 新建 `v42/evidence/<task_id>/`，写入 `case.json`（字段参考 `M-20270101-002/case.json`）。
2. 生成案卷页：
   - 通用页：`python v42/scripts/evidence_render_case.py v42/evidence/<task_id>/case.json`
   - 旗舰页：自行放置 `index.html`（`case.json` 的 `page` 指向它）。
3. 重新生成档案页 / 索引 / 当日聚合：`python v42/scripts/evidence_build.py`
   - 产出 `v42/evidence/index.html`、`v42/data/evidence/index.json`、`v42/data/evidence/daily/<date>.json`。
4. 按需在 `v42/research/06.html`（数学线）或 `v42/dispatch.html` 的 `EVIDENCE_TASKS` 中挂入口。只有需要老板拍板时才上首页。

## 公私分离

- **公开目录**：`v42/evidence/`、`v42/data/evidence/` 随仓库发布到 GitHub Pages，文字只保留业务口径：模型 A / 模型 B、持久化账本、规则门禁；不写内部 IP、端口、内部脚本名或本机路径。
- **内部原始备份**：`v42/evidence-internal/` 已加入 `.gitignore`，仅本机留存，不推送。
- 页面只是账本与规则门禁的只读投影；不写账本、不改规则、不代拍板。
- 不编造标准、真实试卷、难度比例或学情；缺证据就写缺口（如真实学生 `n=0`）。

## 模板占位符

- `_template/archive.html`：`__EVIDENCE_INDEX_JSON__`
- `_template/case.html`：`__EVIDENCE_CASE_JSON__`、`__TITLE__`
