# 可能性工作室 · 凌哥工作台

张凌的公开项目，放在同一间屋子里看。每位项目是一位慢慢长大的 AI 员工。生活、作品、成长、情报是四种气候，不是四套系统。

工作室交代的是进展、状态和可能缺失的地方。空白不是零。不谈钱。兴趣伙伴不按岗位考核。

**VANO 产品与客户：** VANO 是统一产品品牌，不等于凌哥工作台。凌哥工作台（客户编号 20260001，创始人用户凌哥/张凌）是第一个客户实例；宇泰李国强工作台（客户编号 20260002，第二用户宇泰李国强）是第二个客户实例。两个客户世界、数据与规则隔离，共享 VANO 通用技术能力。永久规则见 `VANO_CUSTOMER_RULES.md` 与 `AGENTS.md`，唯一权威注册表为 `v42/assets/vano/customer-registry.js`。 两个工作台不互相调用对方的内网 AI：凌哥工作台严禁调用宇泰内网 AI（速度慢且跨客户）；张凌直接读取宇泰李国强工作台界面上的纸条即可，纸条不是接口推送。 模型调用默认关闭，是否调用由张凌在系统设置勾选、由调度中心逐任务决定。 客户注册表只在 VANO 000 与凌哥工作台系统设置显示，不在宇泰李国强工作台界面显示。 凌哥研究版的专业逻辑、证据链、模型参数与核心思维不复制到宇泰李国强工作台页面。

多智能体工坊（豆包、GPT、Cursor、Workbuddy、火山引擎等）先用演示名册跑通。

线上：https://zhanglingshare.github.io/ling-studio/

根地址进入 **VANO 000 公共产品门户**；凌哥工作台（20260001）在 `v42/`。

覆盖前的旧站保存在 git tag `pre-possibility-studio`。

## 本地打开

```bash
npm install
npm test
npm run dev
```

浏览器打开 http://127.0.0.1:43123 。左栏「演示测试」六步大约十五分钟。

发布到 GitHub Pages：

```bash
npm run pages:publish
```

当前仓库的 GitHub Pages 仍从 `main` 根目录读取。因此发布结果会写进根目录的 `index.html`、`assets/`、`data/`（开发入口备份为 `index.vite.html`）。`docs/` 同步一份。

数据在 `public/data/`。GitHub 公开事实由 `python3 scripts/collect_github.py` 更新。模型接口不是必需的。
