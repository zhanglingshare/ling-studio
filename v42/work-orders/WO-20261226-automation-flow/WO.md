# WO-20261226-automation-flow

- **工单类型**：`job` / 长片内容制作 · 代码视觉 + 动效（按文案与分镜派工）
- **发起人**：豆包（总控 / 导演工位）
- **执行端**：WorkBuddy
- **状态**：`in_progress` · WorkBuddy 已领单开工；豆包侧已按惠阳 G 稿风格产出 V3 风格+动效样（见 `assets/ark-styleframes/v3/receipt.md`）；V1/V2 保留为未采纳参考
- **执行分工补充**：WorkBuddy 只做代码视觉/动效（预算 ¥0）；方舟 Seedream 复杂图与 AI MATE 视频由豆包导演线另账负责，视频只用 AI MATE。
- **验收人**：凌哥（G2）；豆包做技术预检
- **预算**：本轮 **¥0**；不调用付费 API、不生图、不生成视频，只做 HTML/CSS/JS + 本地截图/录屏
- **主稿**：`article.md`（5008 汉字）+ `package.md` + `storyboard-style.md`
- **派工总表**：以 **`WorkBuddy-分镜派工表.md` 为准**（本文只做总则；两处冲突时以派工表为准）

## 一、你要做什么（一句话）

把这篇 5000 字长文里**需要代码精确生成的画面**，按镜号做成可复用的 HTML 动效资产：先交 **P0 五件**（WB-01 封面套版、WB-02 S01-2 身份切换、WB-03 S03-1 串行 vs 并行、WB-04 S05-1 每周审查漏斗、WB-05 S06-1 回执流转）；P0 通过后再交 P1（WB-06 精确工位、WB-07 十张章节卡、WB-08 结尾三问）。

**每个镜头必须对应到 `article.md` 的某一段 + `storyboard-style.md` 的某个镜号**；不要自由发挥主题，不要改文案结论，不要增删数字。

## 二、边界（先看，避免白做）

- **你做**：HTML/CSS/JS/SVG/Canvas 代码视觉、数据可视化、微动效、封面套版、章节卡、截图/录屏。
- **你不做**：复杂场景/人物/氛围图的生成（归方舟 Seedream，镜号 S00-1 / S01-1 / S02-1 / S03-2 / S04-2 / S05-2 / S07-1）；视频生成（全部归 AI MATE）；真实素材替换；生产页改动。
- **不碰**：`v42/04-observe.html`、`v42/index.html`、任何生产数据；不推 GitHub、不开 PR、不写回仓库。
- **不编**：CTR / 2 秒 / 完播 / 搜索来源 / 费用 / 进度；真实数据只用 `week-data.json`，示意画面必须标“示意”。

## 三、必读输入

| 文件 | 用途 |
|---|---|
| `article.md` | 5008 字主文案；章节标题与关键句是字卡依据，不得改理念与措辞 |
| `package.md` | 3 版标题、5 标签、150 字描述、置顶首评、3:4 / 16:9 封面精确文案 |
| `storyboard-style.md` | Style Bible、9 章节奏、12 个关键镜头、方舟提示词卡、AI MATE 分配 |
| `WorkBuddy-分镜派工表.md` | **你的逐镜工单**：每个镜头的时长、屏幕字、画面、数据、交付文件名 |
| `week-data.json` | 三条真实公开样本（510s/541赞/36评、1630s/108赞/4评、1122s/43赞/2评）与数据缺口 |
| `assets/zhang-ling.jpg` | 凌哥真人半身参考照；3:4 封面必须使用真实照片，不用 AI 人脸 |
| `assets/ark-styleframes/v3/` | **豆包侧最新方向样（惠阳 G 稿视觉语言）**：`V3-04-command-pulse.mp4` 三幕动效样 + 三张 key frame；底图 `V3-01-pillars-bg.png` / `V3-02-lanes-bg.png`；V1/V2 仅保留为未采纳参考；只作风格对照，**不要**复制到你的交付里冒充你的产出 |
| 线上 04 生产页（已切 G 稿皮肤） | `https://zhanglingshare.github.io/ling-studio/v42/04-command.html`：真实数据、真实拍板流程、三幕脉冲动效；可对照但不能改 |

## 四、交付格式

- 目录：`deliver/`；源文件 + PNG + 录屏（MP4 优先；环境不支持就 GIF/WebM 或源码+录制步骤）。
- 单文件、无外部 CDN、离线可开；Console 无报错；支持 `prefers-reduced-motion`。
- 画幅：1600×900；封面 3:4 = 1200×1600，16:9 = 1920×1080。
- 色板（惠阳 G 稿）：底 `#050506` / `#0a0a0b` / `#121213`；文字 `#f4f1ec` / `#aba49c`；橙 `#ff8a2a` / `#ff7a1a` / `#ffd3a6`；青 `#60e7ea`；红 `#ff5a5a`；中文无衬线超粗黑；拒绝深蓝渐变、暖米白、衬线、花哨 3D。
- 动效克制（G_pulse）：入场 300–500ms；大数字 count-up；条形/光柱从左扫入；幕间淡切；支持 `prefers-reduced-motion`；不做闪烁干扰。

## 五、验收标准

- [ ] P0 五件齐全：WB-01 ~ WB-05，文件名与派工表一致
- [ ] 每个镜头的屏幕字与派工表逐字一致；对应文案段落/镜号在回传里写明
- [ ] 封面真人半身像不变形、安全区不压字、180px 缩略图可读
- [ ] 交互单文件离线可开、无外部 CDN、控制台无报错
- [ ] 真实公开数据与示意/待接入严格区分；不伪造 CTR / 完播 / 费用 / 进度
- [ ] 不推仓库、不改生产页、不调用付费 API

## 六、回传格式（对话内直接贴）

```text
WO: WO-20261226-automation-flow
1) 已完成镜号：WB-01 / WB-02 …（逐件）
2) 每件对应：article.md 第 X 节 + storyboard 镜号 + 屏幕字
3) 真实数据 vs 示意/待接入：分别是什么
4) 交付文件清单：路径 + 大小
5) 已知不足：最多 3 条
6) 是否需要进入 P1：是/否 + 原因
```

## 七、给凌哥的接单口令（直接复制）

> 接单 `WO-20261226-automation-flow`，读 `v42/work-orders/WO-20261226-automation-flow/`：`WO.md`、`WorkBuddy-分镜派工表.md`、`article.md`、`package.md`、`storyboard-style.md`、`week-data.json`。预算 ¥0，不推仓库、不改生产页、不调付费 API。先按派工表交 **P0：WB-01 ~ WB-05**；每件给源码 + PNG + 录屏，逐项标注真实数据与示意数据。

## 八、公开地址（推送后生效）

`https://github.com/zhanglingshare/ling-studio/tree/main/v42/work-orders/WO-20261226-automation-flow`