# 可能性工作室 · 凌哥工作台

张凌的公开作品，放在同一间屋子里看。生活、作品、变现、情报是四种气候，不是四套系统。轨迹可以穿过它们。

空白不是零。兴趣和亲子不计入收入。宇泰只作为概念演示，隔离在账外。模型系统和真实系统都算他干的活。多智能体工坊（豆包、GPT、Cursor、Workbuddy、火山引擎等）先用演示名册跑通。

线上：https://zhanglingshare.github.io/ling-studio/

本仓库即 `zhanglingshare/ling-studio`。覆盖前的旧站保存在 git tag `pre-possibility-studio`。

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

当前仓库的 GitHub Pages 仍从 `main` 根目录读取。因此发布结果会写进根目录的 `index.html`、`assets/`、`data/`（开发入口备份为 `index.vite.html`）。`docs/` 同步一份，便于以后改成 /docs 源。`push` 到 `main` 也会跑 `.github/workflows/pages.yml`；若仓库尚未改成 Actions 发布源，以根目录静态文件为准。

数据在 `public/data/`。GitHub 公开事实由 `python3 scripts/collect_github.py` 更新。模型接口不是必需的。
