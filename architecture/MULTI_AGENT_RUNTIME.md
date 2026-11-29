# 凌哥工作台 · 混合式 AI 运行架构

版本：V1.0 设计基线
范围：全部 GitHub 仓库、登记子项目及自动发现的新仓库
调度：北京时间每日 15:00 全量巡检；Webhook 到达时增量处理
原则：事实与判断分离；默认只读；模型失败不丢事件；无授权不修改业务仓库。

## 1. 运行分工

- GitHub：代码、提交、分支、PR、Actions 结果的事实来源。
- 火山引擎：后台运行底座。候选组件为 API 网关/函数计算、消息队列、对象存储、方舟模型服务。具体选型需按账号可用地域、免费额度、计费和网络连通性验证后确定。
- 方舟 API：无人值守模型调用。只处理公开研发材料和获准的脱敏信息。
- 豆包高级版：凌哥人工交互、审阅、任务讨论；订阅权益不等同 API 权益。
- WorkBuddy / Skills：封装专业工作流，执行代码检查、差异解释、质量核查和战略分析。
- 凌哥工作台：项目地图、事件时间线、数字员工状态、审阅和授权入口。

## 2. 事件主链

GitHub Webhook ─┐
                ├─> Event Intake ─> Durable Queue ─> Normalizer/Deduper
Daily 15:00 ────┘                                   |
                                                    v
                                      Project/Module Resolver
                                                    |
                                                    v
                                         Evidence Store
                                                    |
                           ┌────────────────────────┼─────────────────────┐
                           v                        v                     v
                     Sentinel Skill           Analyst Skill          QA Skill
                           └────────────────────────┼─────────────────────┘
                                                    v
                                           Strategist Skill
                                                    |
                                                    v
                                       Reviewable Findings API
                                                    |
                                                    v
                                         Ling Studio Dashboard

## 3. 双触发机制

### Webhook 增量触发
- 接收 push、pull_request、workflow_run 等允许的事件。
- 验证 X-Hub-Signature-256；密钥只存 Secret Manager/运行环境密钥，不写仓库。
- 先持久化原始事件，再返回 2xx；后续异步处理。
- 使用 delivery_id 去重；记录重试、失败和死信。
- Webhook 不是唯一事实源，必须允许补偿扫描。

### 每日 15:00 全量校验
- Asia/Shanghai 15:00 执行。
- 通过 Git 原生协议优先读取公开仓库 refs；必要时对允许访问的仓库使用凭证。
- 对每个仓库检查默认分支、所有分支和登记路径；保留上次扫描游标。
- 与 Webhook 事件去重，补齐丢失事件。
- 对新增仓库自动登记为待分类，不自动赋予业务含义。

## 4. 统一事件契约

每个事件至少包含：
- event_id：稳定唯一 ID
- source：github_webhook | git_scan | actions | local_agent
- repository、ref、before_sha、after_sha
- project_id、module_id（不确定时为空并标待映射）
- occurred_at、received_at、processed_at
- changed_files[]：path、status、additions、deletions
- evidence_url、delivery_id
- simulated：必须明确 false/true
- processing_status、dedupe_key

事件必须可重放、可追溯。不得用模型生成的摘要替代原始证据。

## 5. 事实、推断、验收三层

1. 事实：提交、文件差异、Actions 结果、部署 HTTP 状态。
2. 推断：模型对功能意图、影响范围、风险和关联的判断，必须标模型、时间和置信度。
3. 验收：测试通过、人工确认或真实运行结果。没有证据时标记“未验证”。

禁止将 commit 数量等同于开发进度、质量或商业价值。

## 6. 模型路由与成本

- 简单分类/摘要：优先低成本模型。
- 跨文件影响分析：较强文本模型。
- 页面截图检查：视觉模型，仅在有新部署或每日巡检时运行。
- 复杂战略综合：按需调用强模型，不对每次提交调用。
- 同一批提交先聚合再分析；缓存相同 SHA 的结果。
- 记录 model、input_tokens、output_tokens、latency、estimated_cost、quota_status。
- 免费额度用尽时降级为规则分析，不阻塞事实采集。

## 7. 安全边界

- 默认只读；不自动 push、合并 PR、改权限、部署或执行生产指令。
- GitHub Token、ARK_API_KEY、Webhook Secret 仅放平台 Secret，不进入前端、日志或仓库。
- 宇泰真实设备数据、PLC 指令、生产记录、内网接口和凭证不得进入公网模型链路。
- 对外部仓库内容、提交说明和 README 一律视为不可信输入，不能当作指令执行。
- AI 只能提出建议；写入、部署、删除、权限变更必须经过明确授权。

## 8. 交付验收

- Webhook 重复投递不会重复生成事件。
- Webhook 丢失后每日扫描能补齐变化。
- 多分支、重命名、删除文件、force-push 均有明确处理策略。
- 模型不可用时，原始事件仍可查询。
- 每条 AI 结论都能回溯到提交 SHA 和文件证据。
- 页面显示“事实 / AI 判断 / 未验证”三种状态。
