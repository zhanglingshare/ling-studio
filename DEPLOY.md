# 部署与评审

给第一次打开这个仓库的人。不需要 API 密钥，不需要额外服务器。

## 环境

- Node.js 20 或更新版本
- Python 3.11 或更新版本（只在重新采集 GitHub 时需要；阅读已提交的 JSON 可以不跑 Python）

## 跑起来

在仓库根目录：

```bash
npm install
npm test
npm run dev
```

浏览器打开：

http://127.0.0.1:43123

`npm test` 做两件事：离线检查变化检测，以及检查数据没有把宇泰放进收入账、没有把兴趣作品放进收入账、情报数字带有出处、仓库里没有密钥形状的字符串。

不要用 `file://` 直接双击 `index.html`。页面用 `fetch` 读取 JSON，浏览器会拦截本地文件请求。

## 只看构建结果

```bash
npm run build
npm run preview
```

同样打开 http://127.0.0.1:43123 。`dist/` 是静态文件，也可以放到任意静态托管。构建会把根目录的 `v3.2/` 一并复制进 `dist/`，所以产物里同时有主站和小镇。

## 数据怎么到页面

页面读的是仓库根目录的 `data/*.json`，不是 `public/data`。每天 15:00（北京时间）的 `collect-public-facts` 会：

1. 采 GitHub 公开事实，写 `public/data/github-snapshot.json`、`changes.json`、`scans.json`；
2. 刷新公开 PushEvent 窗口，写 `public/data/github-activity.json`；
3. 把变化标准化成 `public/data/town-events.json`（`ling-town.events/v1`，全部 `simulated:false`，每条带 GitHub 证据）；
4. 用 `scripts/sync_data.py` 把 `public/data` 原样镜像到 `data/` 与 `docs/data/`；
5. 只提交这些数据文件。Pages 从 `main` 根目录直接提供，所以刷新后页面拿到的是当次事实。

代码改动不会自动上 Pages。改完前端后运行 `npm run pages:publish`，再把根目录的 `index.html`、`assets/`、`data/`、`docs/` 一起提交。`deploy-pages` 工作流已改为手动，避免和根目录发布互相覆盖。

## 演示测试

打开页面后，使用左栏（窄屏上是顶部）的「演示测试」。六步大约十五分钟。每步先做动作，看见之后按钮才会变成「我看见了」。

1. **四种气候，还是同一间屋子**（约 2 分钟）  
   点生活、作品、变现、情报，或按键盘 1 到 4。屋子还在，气质变了，作品不会消失。

2. **沿轨迹穿过三处气候**（约 3 分钟）  
   点「做出来，为什么还不是收入」，再按「走到下一站」直到第 3 站。同一件惠城作品从作品走到变现，再走到情报。变现那一站的收款是空白。

3. **读一份带来源的个案**（约 3 分钟）  
   在情报气候看图。三月是 17% 的点，九月是「多于 40%」，两点之间没有编造的曲线。阅读席里有定义、局限和 GitHub Blog 链接。按下「局限和定义我核对过了」。

4. **读完惠城的商业诊断**（约 4 分钟）  
   打开完整诊断，读到「不能回答的事」并按下那里的按钮。确认「钱去哪了」不是作者的流水，宇泰不在收款列，三条可能各自写着还缺什么证据。

5. **分清沉默、空白和测到的零**（约 2 分钟）  
   在作品气候看日期柱和没有点的变化曲线。打开「演示 · 若下一次扫描没有 SHA 变化」。那一段盖着「演示，不是本次事实」。星标上的 0 写着「测到的」，收款格是空框，两者不要读成同一件事。

6. **核对接入、防火墙和隔离**（约 1 分钟）  
   打开「接入」。GitHub 公开读取是已接入。模型 API 是未接入且不需要。付款是未接入。宇泰内部系统是禁止接入。

## 重新采集公开 GitHub

```bash
python3 scripts/collect_github.py
```

不设置令牌也可以跑。无令牌时只为少数焦点仓库读取分支 SHA，其余用 `pushed_at` 比较，并在数据里写明跳过原因。

若要提高额度，在环境里提供 `GITHUB_TOKEN`，不要把它写进文件、命令历史以外的仓库，或网页。脚本不会把令牌保存到 JSON。

第二次运行如果没有差异，会在 `public/data/scans.json` 追加一条比较记录，但不会为了「没有变化」往曲线上画一个 0 点。变化只追加在 `public/data/changes.json`。

## 定时草稿

`.github/workflows/collect.yml` 在北京时间 15:00（UTC 7:00，中国无夏令时）以及手动 `workflow_dispatch` 时运行。模型步骤缺失密钥或失败，都不会挡住 GitHub 采集。

这个工作流写在本仓库里。它还没有在本仓库里被观察到跑成功。不要把文件存在理解成已经有每日记录。

本仓库即 `zhanglingshare/ling-studio`。推送到 `main` 后，Pages 工作流会发布到 https://zhanglingshare.github.io/ling-studio/ 。
