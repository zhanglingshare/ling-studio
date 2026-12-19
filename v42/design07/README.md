# 07 创意设计局

凌哥所有作品的 UI、美术、动态交互能力供应中心。保留 GPT 原型的两总监双模式与交互机制，在原型基础上完成美术升级、演示扩充与实时服务接入。

## 文件

- `index.html`：页面结构（无第三方 CDN 依赖）
- `app.js`：12 个可交互演示、方法库、GPT 情报读取、实时咨询前端
- `config.js`：只配置实时服务地址 `window.DESIGN07_API`，不含任何密钥
- `assets/director-art.webp`、`assets/director-motion.webp`：两位总监 2.5D 透明立绘
- `api/server.py`：Python 标准库后端（无第三方依赖），服务端读取 `ARK_API_KEY`

## 实时服务（火山方舟 Agent Plan）

后端提供：

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 返回服务与模型在线状态 |
| POST | `/api/consult` | 输入 `role/target/request/url/image/html`；有截图时先由方舟视觉模型识别构图与层级，再由文本模型生成完整即插即用提示词 |
| POST | `/api/reference-image` | 按需调用 Seedream 生成一张视觉参考图（默认 `doubao-seedream-5.0-flash`） |
| GET | `/api/play/health` | 04 创作编辑部「新玩法」健康检查（返回文本/图像模型与真实尺寸） |
| POST | `/api/play/brief` | 04 新玩法第 1 步：题眼拆解、核心判断、备选标题与红队第一刀（真实流式语言模型 + Tokens 记账） |
| POST | `/api/play/script` | 04 新玩法第 2 步：推荐标题、60/90 秒口播、分镜、封面文案、红队终审与质检 |
| POST | `/api/play/cover` | 04 新玩法第 3/4 步：Seedream 真实出图 3:4（1152×1536）与 16:9（1536×864），返回 base64 图片与真实元数据 |

> 04 新玩法共用本函数线上地址，只走 Agent Plan 套餐、不自动切按量现金；前后端双边拦截带货与校园事务题眼。前端点击入口先验证访问密码（会话级），所有 `/api/play/*` 请求需带 `X-Play-Pass` 请求头，后端比对 `EDITORIAL_PLAY_PASS_SHA256`（代码只存 SHA-256 哈希，不存明文；可用环境变量覆盖哈希）；未带或错误返回 401。更新后端时：`ve vefaas fn push --id gzcdoiyx --yes` 后 `ve vefaas fn release --id gzcdoiyx --yes`。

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
- `ARK_BASE`：默认 `https://ark.cn-beijing.volces.com/api/plan/v3`
- `DESIGN07_TEXT_MODEL` / `DESIGN07_VISION_MODEL`：默认 `doubao-seed-2-1-pro-260628`
- `DESIGN07_IMAGE_MODEL`：默认 `doubao-seedream-5.0-flash`（Agent Plan 内更快更稳；`doubao-seedream-5.0-pro` 亦可按需配置）
- `ALLOWED_ORIGINS`：允许跨域的前端来源，默认包含 `https://zhanglingshare.github.io`
- `PORT`：默认 `8787`

部署为 veFaaS 函数时：运行时选 Python 3.12，启动命令 `python3 api/server.py`，配置 `ARK_API_KEY` 与 `ALLOWED_ORIGINS`，开放 HTTP 触发器并把函数地址写入 `config.js`。函数需要允许跨域（后端已内置 CORS 与 204 预检）。

## 12 个可交互演示

美术总监（5）：视觉重心对比、字体与空间层级、美术语言统一、构图演变（对称/编辑/对角）、材质与光影（哑光陶瓷/拉丝黄铜）。

动态交互总监（7）：路径跟随、空间拆解、几何滑块联动、连续形变、弹性反馈、交错节奏、洛伦兹吸引子实时绘制。

全部由 SVG / Canvas / JS 实时计算，不含 GIF 或静态截图冒充交互；支持键盘拖动滑块、播放/暂停与减少动态效果降级。

## GPT 定时情报

页面读取同目录 `scheduled-feed.json`，兼容数组或 `{items:[...]}`，字段：`id、role、mode、date、title、source_url、demo_url、target、problem、prompt、acceptance、limitations`。

- 按 `id`（缺省用来源 URL/标题）去重，只展示最新一条并保留日期、角色、来源与历史数组原始数据
- 不覆盖、不伪造该文件；文件缺失或不可读时显示“尚未收到新情报”
- 点击“查看提示词”可切换对应总监并把该方法载入右侧工作台

## 验证记录（2026-12-18）

- 桌面 1440×900 / 移动 390×844 无横向溢出，无 JS 报错
- 上传真实页面截图，方舟视觉识别 + 文本生成完整提示词成功（约 37–52 秒）
- Seedream 生成视觉参考图成功（`doubao-seedream-5.0-flash`，约 13–16 秒）
- 12 个演示全部逐项点击、播放，滑块/拖拽/复制均通过
- 模拟 GPT 情报（含重复 id）验证去重为 2 条且可载入方法面板