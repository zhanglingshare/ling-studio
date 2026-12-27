# 07 创意设计局

凌哥所有作品的 UI、美术、动态交互能力供应中心。保留 GPT 原型的两总监双模式与交互机制，在原型基础上完成美术升级、演示扩充与实时服务接入。

## 文件

- `index.html`：页面结构（无第三方 CDN 依赖）
- `app.js`：12 个可交互演示、方法库、GPT 情报读取、实时咨询前端
- `config.js`：只配置实时服务地址 `window.DESIGN07_API`，不含任何密钥
- `assets/director-art.webp`、`assets/director-motion.webp`：两位总监 2.5D 透明立绘
- `api/server.py`：Python 标准库后端（无第三方依赖），服务端读取 `ARK_API_KEY`

## 实时服务（火山方舟平台按量 /api/v3）

后端提供：

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 返回服务与模型在线状态 |
| GET/POST | `/api/relay/status`、`/api/relay/jobs*`、`/api/value/refresh`、`/api/relay/owner/expert/requests*` | 服务端内部转发到 yutai-relay；前端只访问 design07 网关，不暴露旧网关与客户端标识 |
| POST | `/api/consult` | 输入 `role/target/request/url/image/html`；有截图时先由方舟视觉模型识别构图与层级，再由文本模型生成完整即插即用提示词 |
| POST | `/api/reference-image` | 按需调用 Seedream 生成一张视觉参考图（默认 `doubao-seedream-5-0-flash-260915`） |
| POST | `/api/director-review/vision` | 每日巡检·第 1 步：方舟视觉模型真实读取 4 张巡检截图 + 确定性巡检摘要，输出 AI 廉价感 0–2 分与逐图文前哨；按巡检指纹缓存 |
| POST | `/api/director-review/roles` | 每日巡检·第 2 步：美术总监与动态交互创意总监并发独立评议，输出“此刻正在看”、观察与 2–3 条带页面 id 的建议 |
| POST | `/api/director-review` | 上述两步的同步合并入口（服务端/脚本调用；公网网关 30s 限制下页面走两步接口） |
| GET | `/api/play/health` | 04 创作编辑部「新玩法」健康检查（返回文本/图像模型与真实尺寸） |
| POST | `/api/play/brief` | 04 新玩法第 1 步：题眼拆解、核心判断、备选标题与红队第一刀（真实流式语言模型 + Tokens 记账） |
| POST | `/api/play/script` | 04 新玩法第 2 步：推荐标题、60/90 秒口播、分镜、封面文案、红队终审与质检 |
| POST | `/api/play/cover` | 04 新玩法第 3/4 步：Seedream 真实出图 3:4（1152×1536）与 16:9（1536×864），返回 base64 图片与真实元数据 |

> 04 新玩法共用本函数线上地址，走火山方舟平台按量通道（`/api/v3`，与个人 AI 工具的 Agent Plan 通道分开）；前后端双边拦截带货与校园事务题眼。前端点击入口先验证访问密码（会话级），所有 `/api/play/*` 请求需带 `X-Play-Pass` 请求头，后端比对 `EDITORIAL_PLAY_PASS_SHA256`（代码只存 SHA-256 哈希，不存明文；可用环境变量覆盖哈希）；未带或错误返回 401。更新后端时：`ve vefaas fn push --id gzcdoiyx --yes` 后 `ve vefaas fn release --id gzcdoiyx --yes`。

本地启动：

```bash
cd v42/design07
ARK_API_KEY="<服务端密钥>" PORT=8787 python3 api/server.py
python3 -m http.server 8245 --bind 127.0.0.1   # 在 v42/ 下启动，用于预览
```

本地预览自动把 API 指向 `http://127.0.0.1:8787`。线上部署后，把函数 HTTPS 地址写入 `config.js`：

```js
window.DESIGN07_API = "https://<你的-design07-函数地址>";
```

未配置或服务不可达时，页面顶部会明确显示“实时服务未连接”，实时咨询不会伪造成功；方法库与 12 个演示仍可离线使用。

## 环境变量（仅服务端）

- `ARK_API_KEY`：方舟 API Key，必填；仓库与前端不保存密钥
- `ARK_BASE`：默认 `https://ark.cn-beijing.volces.com/api/v3`
- `DESIGN07_TEXT_MODEL` / `DESIGN07_VISION_MODEL`：默认 `doubao-seed-2-1-pro-260628`
- `DESIGN07_IMAGE_MODEL`：默认 `doubao-seedream-5-0-flash-260915`（平台按量；`doubao-seedream-5-0-pro-260628` 亦可按需配置）
- `ALLOWED_ORIGINS`：允许跨域的前端来源，默认包含 `https://zhanglingshare.github.io`
- `LING_RELAY_BASE`：旧中转（yutai-relay）网关，仅在服务端内部转发，供 02 实时更新、03 专家接单、3D 工坊队列使用
- `LING_RELAY_CLIENT_KEY`：服务端转发 3D 工坊队列任务时附带的客户端标识，前端不再硬编码
- `PORT`：默认 `8787`

部署为 veFaaS 函数时：运行时选 Python 3.12，启动命令 `python3 api/server.py`，配置 `ARK_API_KEY` 与 `ALLOWED_ORIGINS`，开放 HTTP 触发器并把函数地址写入 `config.js`。函数需要允许跨域（后端已内置 CORS 与 204 预检）。

## 12 个可交互演示

美术总监（5）：视觉重心对比、字体与空间层级、美术语言统一、构图演变（对称/编辑/对角）、材质与光影（哑光陶瓷/拉丝黄铜）。

动态交互总监（7）：路径跟随、空间拆解、几何滑块联动、连续形变、弹性反馈、交错节奏、洛伦兹吸引子实时绘制。

全部由 SVG / Canvas / JS 实时计算，不含 GIF 或静态截图冒充交互；支持键盘拖动滑块、播放/暂停与减少动态效果降级。

## 双总监活观察

- `audit-daily.json` 只做确定性实测；两位总监的今日观察不写死在 HTML 中，由 `scripts/design_director_review.py` 在每日巡检后调用方舟视觉接口生成 `director-review.json`。
- 页面加载读取 `director-review.json`；若当日缺失或与当日巡检 `generated_at` 不一致，会每个浏览器每日自动重看一次，也可点「让双总监重看」手动触发。
- 页面只展示方舟真实返回；接口失败时保留上一轮并明确标注失败，不用静态模板冒充。总监建议里的页面编号可点击，聚焦关系图并打开对应偏差。
- `director-review.json` 包含：`date / generated_at / ai_flavor_score / frames / directors.art / directors.motion / meta`；`directors.*.suggestions` 每条含 `page / action / why`。
- 更新后端时：在 `v42/design07` 目录运行 `ve vefaas fn push --id gzcdoiyx --yes` 再 `ve vefaas fn release --id gzcdoiyx --yes`。

## GPT 定时情报

页面读取同目录 `scheduled-feed.json`，兼容数组或 `{items:[...]}`，字段：`id、role、mode、date、title、source_url、demo_url、target、problem、prompt、acceptance、limitations`。

- 按 `id`（缺省用来源 URL/标题）去重，只展示最新一条并保留日期、角色、来源与历史数组原始数据
- 不覆盖、不伪造该文件；文件缺失或不可读时显示“尚未收到新情报”
- 点击“查看提示词”可切换对应总监并把该方法载入右侧工作台

## 验证记录（2026-12-18）

- 桌面 1440×900 / 移动 390×844 无横向溢出，无 JS 报错
- 上传真实页面截图，方舟视觉识别 + 文本生成完整提示词成功（约 37–52 秒）
- Seedream 生成视觉参考图成功（`doubao-seedream-5-0-flash-260915`，约 13–16 秒）
- 12 个演示全部逐项点击、播放，滑块/拖拽/复制均通过
- 模拟 GPT 情报（含重复 id）验证去重为 2 条且可载入方法面板