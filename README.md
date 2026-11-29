# 凌哥开发工作台 · Ling Studio V0.8 变化图谱版

> 作品即员工，状态即事实。GitHub 是事实源；没有变化就不产生事件；提交 ≠ 部署成功 ≠ 功能合格。

线上：https://zhanglingshare.github.io/ling-studio/

## 这一版做了什么（都可验证）

| 项 | 状态 | 说明 |
|---|---|---|
| 真实 GitHub 观测 | ✅ | 21 个子项目接入只读采集，每条观测带 commit 链接，可点开追溯 |
| 登记表核对 | ✅ | 6 个决策模拟器补上仓库；海南改为 `hainan-simulator`；小宇/设备/游戏子项目补仓库与路径 |
| 增量感知 | ✅ | `collect.py` 按快照比对，上次 SHA ≠ 这次 SHA 才算变化；GitHub Actions 每天北京时间 15:00 跑一次 |
| 感知系统自观测 | ✅ | 采集心跳：N/N 仓库可达、最后扫描时间；超过 24h 标“观测已过期（暂时不知道）” |
| 三态区分 | ✅ | 确认（GitHub 只读采集）/ 不知道（部署、测试、Token 显示“未知”）/ 未连接（错题训练路径未确认） |
| 项目记忆 · 凌哥的决策 | ✅ | 为什么创建 / 已认可 / 已否定 / 不能动 / 验收标准；子项目继承主项目；存浏览器，可导出 |
| 任务流 | 演练 | 安排/推进/验收/休眠仍是本地模拟，**不是**真实 AI 执行 |

## 文件

- `index.html` — 工作台（GPT V0.1 原型 + V0.2 感知补丁）
- `data.js` — 最近一次采集的静态快照，页面加载时自动应用
- `collect.py` — 只读采集器：`python3 collect.py`（本机需 `gh auth login`）
- `observations.json` — 符合 `ling-studio.observations.v1` 契约的观测包\n- `events.json` — V0.8 `ling-studio.events.v2` 静态事件接口，GitHub Pages 前端每 15 秒读取，无需独立 API 服务器
- `snapshots/latest.json` — 上次快照（变化检测依赖它，必须随仓库提交）\n- `architecture/MULTI_AGENT_RUNTIME.md` — 火山引擎 + 方舟 + WorkBuddy Skills 混合运行架构\n- `architecture/skills-registry.json` — 四个 AI 数字员工的技能注册表\n- `skills/*/SKILL.md` — 项目侦察、项目分析、质量检查、战略研究四个可复用技能规范
- `.github/workflows/sense.yml` — 每天北京时间 15:00 定时扫描；有变化才形成事件

## 老浏览器注意

存储键已升到 `ling-studio-prototype-v2`，V0.1 的本地演练记录不会再加载（那些是模拟数据）。你在 V0.2 里记的项目记忆会保留。

## 对照 GPT 的八层（感知/记忆/认知/表现/协作/行动/经营/进化）

| 层 | 现在 | 下一步（按价值排序） |
|---|---|---|
| 感知 | GitHub 只读扫描；每日 15:00 | 接入 Webhook 增量通知；每日扫描补偿校验 |
| 记忆 | 决策记忆 ✅（浏览器） | 记忆进仓库文件（`memory/*.json`），让 AI 协作时能读到 |
| 认知 | 四个 Skill 规范已建立 | 接入方舟后台执行，输出结构化分析，标“分析判断·非事实” |
| 表现 | 办公室/人物 ✅ | 有真实提交的员工动作（现有脉冲点） |
| 协作 | 无 | 跨项目技术资产库 |
| 行动 | 无 | 任务授权与回执（需单独授权，第一阶段不做） |
| 经营 | 无 | 投入账本（人工时间/Tokens/费用/用户/收入） |
| 进化 | 无 | 验收反馈 → 复盘 → 成长曲线 |

## 边界

- 宇泰只接入公开研发信息；真实设备、生产记录、PLC、内网接口、凭证禁止进入。
- 页面公开可见，记忆里**不要写成本、报价底价、客户名、密钥**。
- 采集只读：不 push 业务仓库、不改权限、不公开私有仓库。

## 登记表（2026-11-29 补全）
惠州八区 + 市级 + 镇域 + 云实验室，全部实测可达（26 条 ok）：
huizhou（惠州市·全市）、huicheng（惠城）、huiyang（惠阳）、huidong（惠东）、boluo（博罗）、longmen（龙门）、zhongkai（仲恺）、dayawan（大亚湾）、lilin（沥林）、newzk（仲恺·云实验室）、hainan（海南·新加坡）。
另有 huizhou-radar（八区情报雷达总控台）为独立指挥台，未登记为模拟器。


## 2026-11-30 · 每日 Actions 执行架构（覆盖上面的旧设计说明）

- 定时仅保留 UTC 07:00（北京时间 15:00），支持 Actions 手动启动；不再每十分钟轮询，也不依赖 Webhook 或额外服务器。
- 公开工作台只扫描公开仓库及登记的公开子项目。私有仓库不进入公开快照或方舟输入。
- 串行执行 `discover.py → collect.py → run_skills.py`；先提交事实，再生成岗位回执与用量。视觉巡检为手动可选。
- 四岗注册表：`architecture/skills-registry.json`；执行器：`run_skills.py`；执行回执：`skills_run.json`（首次成功运行后生成）。
- Actions Secret：`ARK_API_KEY`；可选仓库变量：`ARK_MODELS`、`ARK_VLM`。禁止把 Key 写到网页、日志或仓库。
- 免费额度、模型可用性、实际账单须由方舟账户核实，不从 Token 数推断免费。提交状态不是完整测试结果；战略判断不是已证实商业机会。
- Pages 前端的每日事件与执行回执从公开 GitHub raw JSON 读取，以免 GITHUB_TOKEN 提交后 Pages 自动构建未触发。页面壳的部署与数据更新仍需分别验证。
- 首次运行验收：Actions → Daily public project observation and skills → Run workflow；核验四岗状态、模型及 Token 记录、事件时间戳。当前尚未完成实际 API 联调。
