# 风格方向样 V2 回执（按凌哥风格纠偏）

- **归属工单**：`WO-20261226-automation-flow`
- **触发**：凌哥指出 V1 四张是“纯 AI 隐喻空镜”，丢掉了他偏好的 **深色现代无衬线数据风 + 真实素材 + 电影级 AI 资产 + 代码精确图表**。
- **结论**：V1（K-01~K-04）保留为未采纳氛围参考；**V2 两张为修正方向样**，不再走通用科幻海报路线。

## 两张方向样

1. `V2-01-command-concept.png`：传播总控台主视觉。方舟只生成深色指挥中心空间底图（无文字/数字/UI/人物）；后期用代码叠加**真实素材**：凌哥真人半身像、三条真实已发作品封面、W52 真实公开数据（510s/541赞/36评；1630s/108赞/4评；1122s/43赞/2评）、`opportunity-recommendations.json#items[0]` 的真实待拍板题目与 3 条证据；缺口（CTR / 2 秒 / 完播 / 搜索）如实标“待接入”。
2. `V2-02-lanes-concept.png`：五工位并行 → 总装交付线。方舟只生成暗色并行光带氛围底图；五条工位路径、汇聚节点、标签全部由代码 SVG 精确绘制；**不画假进度/百分比**；当前状态如实写“WorkBuddy P0 在途 · 方舟 V2 方向样已出 · 回执回填待接入 · 视频只由 AI MATE 生成”。

## 技术记录

- **模型**：`doubao-seedream-5.0-pro`，`--modality image --size 1920x1080 --output-format png --watermark=false --no-gallery`；两张底图各 1 次成功请求，2026-12-26 04:58–04:59 CST。
- **合成**：`v42/scripts/render_style_direction_samples.py`（Playwright Chromium，1600? 不，1920×1080）生成 HTML 并截图；中文用 Noto Sans CJK SC（无衬线）。
- **真实素材**：`assets/zhang-ling.jpg`（只做色彩降饱和，不改脸）；`data/observe-daily/2026-12-23/cover-01~03.jpg`；`data/reviews/weekly/latest.json`；`opportunity-recommendations.json`。
- **费用**：走 Agent Plan 套餐，无现金按量；生成响应无 usage 字段。生成后 `usage balance --type plan --product agent-plan` 快照：5h 20.5725/2000（1.03%）、weekly 185.4016/7000（2.65%）、monthly 14170.7916/20000（70.85%），查询时间 2026-12-26 05:01 CST。
- **性质**：概念方向样，不是生产页截图；除标注真实来源的封面/肖像/统计外，其余为 AI 场景层或代码示意。视觉已预览：无重叠、无破图、无乱码文字。

| 文件 | 尺寸 | 字节 | SHA256 |
|---|---|---|---|
| `V2-01-command-bg.png` | 1920×1080 | 3580021 | `c50051e5f8cd70af36f331785db16df8548d929e0eb2524bda69968531d77d59` |
| `V2-02-lanes-bg.png` | 1920×1080 | 3827918 | `bf76a8a2c8da6c7b6c06498c652723e209484476a9a28d2d3845c82424c3b72a` |
| `V2-01-command-concept.png` | 1920×1080 | 1606488 | `7ae6f4dc44cba8b6adf382a6932ba2aca4c7c1daa2e08c597710c1210a06711c` |
| `V2-02-lanes-concept.png` | 1920×1080 | 2268266 | `aa0628cf9fb18dca8c70de0fb3a079e43b71f70b78c801549597dc666aab90fd` |
