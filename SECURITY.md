# 安全说明

## 这间工作室碰什么

只读取 GitHub 上已经公开的用户、仓库和少数网页的 HTTP 状态。采集脚本是 `scripts/collect_github.py`。页面是静态的，数据是 `public/data/` 里的 JSON。

## 密钥

- 仓库、网页和 JSON 里不应该出现模型密钥、GitHub 个人访问令牌或支付密钥。`npm test` 会用一个粗略的模式扫一遍。
- 本地如果设置 `GITHUB_TOKEN`，它只进入采集进程的请求头，不写入快照。
- GitHub Actions 使用运行时自带的 `github.token` 提高 API 额度。这个令牌不进入提交的 JSON。
- `MODEL_API_KEY` 即使被配置，`scripts/optional_model_pass.py` 当前也不外呼、不打印。变化检测不依赖它。
- 不要把密钥写进 issue、README 或前端环境变量。

## 故意不连接的东西

- 付款、发票、银行和订单系统。没有这些接口，收款格保持空白，不显示 0 元。
- 私有仓库。不出现在公开列表里，不等于数量是 0。
- 宇泰的设备、生产记录、内网和凭证。公开仓库 `yutai-demo` 的描述写明是概念演示和合成数据。页面把它隔离在账外。
- 覆盖前的旧站：git tag `pre-possibility-studio`。不要把旧站演练数据 mixed 进今天的事实曲线。
- 上游 README 里的邮箱。诊断引用了公开句子，不转载邮箱。

## 浏览器里留下的东西

演示测试的勾选记录在这台浏览器的 `localStorage`，键名是 `possibility-studio-seen-v1`。里面只有气候是否点过、轨迹是否走完、按钮是否按过。没有账号，没有分析脚本。可以在左栏重置。

## 静态页面的边界

页面一旦公开，任何能打开它的人都能看到这些公开事实。这不是权限系统。不要把未公开的客户、报价或内网材料加进 `public/data/`。

GitHub 的 `open_issues_count` 包含未关闭的 Pull Request。不要把它当成机密的需求列表，它本来就是公开字段。

## 依赖

运行时依赖是 React。构建依赖是 Vite 和 TypeScript。版本锁在 `package-lock.json`。采集脚本只用 Python 标准库。
