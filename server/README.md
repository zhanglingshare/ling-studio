# Webhook 接收端 · 部署与验收

## 它做什么

GitHub 发生 push / PR / workflow_run → POST 到本服务 → 验签 → 转成
`repository_dispatch`（event_type = `github-push`）→ 触发 ling-studio 的 `sense.yml`
→ `discover.py` 扫真实 SHA → 有位移才采集、才分析。

**它不判断、不写数据、不改任何业务仓库。** 事件去重仍由 `events_archive.json` 的 event_id 负责。

## 为什么现在还没有真 Webhook

GitHub Pages 只能提供静态文件，没有接收 POST 的端点；云主机出网受限、没有公网入站。
所以接收端必须部署到一个真正有公网 HTTPS 的地方。首选火山引擎函数计算。

## 需要谁给什么（缺一项就跑不起来）

| 项 | 用途 | 谁提供 |
|---|---|---|
| 火山引擎 AccessKey / SecretKey | 部署函数计算、配 API 网关 | 凌哥在火山控制台创建 |
| 函数计算服务已开通 + 地域 | 选 `cn-beijing` | 控制台开通 |
| 一个 HTTPS 访问地址 | 填进 GitHub Webhook | 部署后自动得到 |
| `WEBHOOK_SECRET` | 验签，任意 32 位随机串 | 生成后两边都填 |
| `GH_DISPATCH_TOKEN` | 触发 repository_dispatch | 建议用现有 OBS_TOKEN |

## 部署步骤（函数计算）

1. 打包：`server/` 目录 + `requirements.txt`（flask 可去掉，函数计算直接用 `handler`）。
2. 运行时选 Python 3.11，入口 `webhook.handler`，超时 30s，内存 256MB。
3. 环境变量：`WEBHOOK_SECRET`、`GH_DISPATCH_TOKEN`、`REPO=zhanglingshare/ling-studio`。
4. 在 API 网关挂一条 `POST /webhook` 路由到该函数，开启 HTTPS。
5. GitHub → Settings → Webhooks → Add webhook：
   - Payload URL = `https://<网关域名>/webhook`
   - Content type = `application/json`
   - Secret = 与 `WEBHOOK_SECRET` 相同
   - 事件只勾 **Push**、**Pull requests**、**Workflow runs**（别全勾，省流量）

## 部署步骤（任意容器，备用）

```bash
cd server && pip install -r requirements.txt
WEBHOOK_SECRET=xxx GH_DISPATCH_TOKEN=ghp_xxx PORT=8080 python3 webhook.py
# 前面挂 nginx/caddy 提供 HTTPS
```

## 验收（必须逐条打勾，缺一条不算通）

1. `GET /health` 返回 `{"ok": true}` —— 只有 secret 与 token 都存在才为 true。
2. GitHub Webhook 页面点 "Redeliver" 一条历史 push，返回 202。
3. ling-studio 的 Actions 出现一条 `repository_dispatch` 触发的 run。
4. 该 run 的 `discover.py` 输出里能看到这次 push 的分支位移。
5. `events.json` 出现对应 `event_id`，且 `events_archive.json` 记下它（重复 redeliver 不再新增）。
6. 把 `WEBHOOK_SECRET` 改错一位，redeliver 应返回 401，且 Actions 不触发。

## 已知限制

- 函数计算冷启动 200–800ms，不影响正确性。
- GitHub 对同一 delivery 会重试 3 次；本服务只负责转发，重复转发由 `event_id` 去重。
- 没有做请求体大小限制（GitHub push payload 最大 ~25MB，建议网关侧限 1MB）。
