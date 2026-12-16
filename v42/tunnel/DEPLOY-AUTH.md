# 决策风洞 · veFaaS 服务端鉴权部署清单

更新时间：2026-12-15

## 1. 已实现接口

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/health` | 无 | 返回方舟、管理员令牌、报告密码是否配置 |
| POST | `/report/unlock` | 无 | 校验终端密码，返回 HMAC 签名的短期 Bearer Token |
| GET | `/report/session` | 报告 Token | 校验当前会话是否有效 |
| POST | `/analyze` | 报告 Token 或管理员 Token | 上传文件解析 + 方舟建模（可能产生模型调用） |
| POST | `/simulate` | 报告 Token 或管理员 Token | 云端蒙特卡洛复算 |

会话默认 12 小时过期；服务端不保存密码明文（推荐配置 SHA-256 摘要），并对连续密码错误加入温和退避。

## 2. veFaaS 函数配置

建议新建独立函数 `ling-tunnel`，不要直接并入 `ling-inspire`：

- 运行时：Python 3.12（与现有 `native-python3.12/v1` 同代）
- 代码目录：`v42/tunnel`
- 启动命令：`python3 server.py`（平台注入 `PORT`，服务监听 `0.0.0.0:$PORT`）
- 建议规格：1024 MB 内存、超时 180 秒
- 依赖：`python-docx`、`openpyxl`、`pypdf`；若使用原生运行时，需把 Linux x86_64 依赖一并打包，或使用自定义容器（目录内已有 `Dockerfile`）
- 触发器：公网 HTTPS；如复用现有 API 网关，新增路由到该函数即可

### 必需环境变量

```bash
# 二选一：推荐只配置密码摘要，而不是明文
REPORT_PASSWORD_HASH="<sha256-hex>"
# 或：REPORT_PASSWORD="<访问密码>"

# 生产必须固定为随机长字符串；不配置时实例重启会使所有会话失效
REPORT_SECRET="<python3 -c 'import secrets;print(secrets.token_urlsafe(48))'>"

# 精确到 GitHub Pages Origin，不带末尾斜杠和路径
ALLOWED_ORIGINS="https://zhanglingshare.github.io"

# 方舟文件建模；Agent Plan 套餐地址示例：
ARK_BASE_URL="https://ark.cn-beijing.volces.com/api/plan/v3"
ARK_MODEL="<套餐内支持 JSON Object 的文本模型>"
ARK_API_KEY="<方舟 API Key>"

# 可选：保留一个管理员/服务间长期令牌
TUNNEL_TOKEN="<随机长令牌>"

REPORT_TTL="43200"
```

生成密码摘要（不要把真实密码写进仓库、命令历史或工单）：

```bash
python3 - <<'PY'
import getpass, hashlib
pw=getpass.getpass('report password: ')
print(hashlib.sha256(pw.encode('utf-8')).hexdigest())
PY
```

> 若 Agent Plan 数据面不支持当前 `/chat/completions + response_format=json_object` 组合，可把 `ARK_BASE_URL` 与 `ARK_API_KEY` 切回按量平台线路；调用来源、模型、耗时和费用仍应按项目规则记录。

## 3. 前端配置

部署后得到函数 HTTPS 地址，例如：

```text
https://<function-or-gateway-domain>
```

三种配置方式任选：

1. 用户在「云端接入设置」或解锁卡片中手动填写一次，浏览器保存到 `localStorage`。
2. 发布链接携带参数：

   ```text
   https://zhanglingshare.github.io/ling-studio/v42/tunnel/index.html?api=https%3A%2F%2F<domain>
   ```

3. 在页面加载前注入全局配置（适合固定域名）：

   ```html
   <script>window.TUNNEL_API_BASE='https://<domain>';</script>
   ```

解锁成功后，短期 Token 只保存在当前标签页 `sessionStorage`，并自动填入原有请求层；刷新页面会调用 `/report/session` 恢复会话，点击「锁定」或收到 401 会立即清除。

## 4. 本地验收记录

已用真实 `server.py` 与浏览器完成：

- `/health`、错误密码 401、正确密码签发 Token
- 无 Token 调用 `/simulate` 返回 401，携带 Token 返回计算结果
- `/report/session` 与 CORS 预检通过
- 页面错误密码提示、正确解锁、云端复算 `python-xorshift32-v1`、打印调用、刷新会话恢复、手动锁定通过

## 5. 安全边界

- 服务端鉴权保护的是 `/analyze`、`/simulate`、方舟调用和未来的服务端报告/PDF 能力。
- 教学 demo 与用户主动导入的模型 JSON 仍在浏览器本地，JS 中可见；纯本地内容不能靠这层门实现 DRM。
- 授权用户拿到报告数据或导出 PDF 后仍可自行保存/传播；访问控制不能替代水印、报告 ID、TOS 私有对象或审计日志。
- 若要让真实上传报告/付费案例“未授权时全文不下发”，下一阶段应增加 `reportId + TOS 私有存储 + 解锁后签发只读 URL/全文`，而不是把完整报告放在静态 JS 中。
