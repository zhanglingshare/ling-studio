# VANO · 公共产品门户

VANO 是统一产品品牌。`000` 页是 VANO 公共产品门户，用于展示产品与客户实例。

## 客户实例

- **凌哥工作台**（客户编号 20260001）
- **宇泰李国强工作室**（客户编号 20260002）

两个客户实例彼此独立；`000` 页仅展示李国强工作室，不提供其工作台入口。

## 页面地址

- VANO 000 产品门户（根入口）：https://zhanglingshare.github.io/ling-studio/
- VANO 000 产品门户（直达）：https://zhanglingshare.github.io/ling-studio/v42/000.html
- 凌哥工作台（20260001）：https://zhanglingshare.github.io/ling-studio/v42/
- 凌哥工作台 · 今天指挥场（新增，00 页未改动）：https://zhanglingshare.github.io/ling-studio/v42/today.html

## 本地运行

```bash
npm install
npm test
npm run dev
```

浏览器打开 http://127.0.0.1:43123 。

## 发布

当前仓库的 GitHub Pages 从 `main` 根目录读取。发布前运行：

```bash
npm run pages:publish
```
