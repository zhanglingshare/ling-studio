#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把工作台 index.html 的 05 页接线切到新模块（可重复执行；已打过会自动跳过）。
用法：
    python3 v42/ops/patch_index_05.py                # 改 ./v42/index.html
    python3 v42/ops/patch_index_05.py 路径/index.html
    python3 v42/ops/patch_index_05.py --check        # 只报告，不写文件
"""
import sys, os, re, shutil, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
V42 = os.path.dirname(HERE)
DEFAULT = os.path.join(V42, "index.html")

NEW_RENDER5 = ("function render5(){E('decompose').innerHTML='<div id=\"needs05\"></div>';"
               "if(window.mountNeeds05)window.mountNeeds05(E('needs05'));}")


def main():
    args = [a for a in sys.argv[1:] if a != "--check"]
    check = "--check" in sys.argv
    path = args[0] if args else DEFAULT
    if not os.path.exists(path):
        sys.exit("找不到文件：%s" % path)

    s0 = open(path, encoding="utf-8").read()
    s = s0
    notes = []

    # 1) 05 页名称（覆盖顶栏 / 下拉 / N 数组 / 上页下页）
    if "全球机会观察" in s:
        n = s.count("全球机会观察")
        s = s.replace("全球机会观察", "人类需求与机会场")
        notes.append("05 页名称 × %d" % n)

    # 2) render5 挂载入口（正则，容忍细微差异）
    m = re.search(r"function render5\(\)\{[^\n]*?\}", s)
    if m and m.group(0) != NEW_RENDER5:
        s = s[:m.start()] + NEW_RENDER5 + s[m.end():]
        notes.append("render5 挂载入口")

    # 3) 资源引用
    if "opportunity05.css" in s or "opportunity05.js" in s:
        s = re.sub(r"opportunity05\.(css|js)", r"needs05.\1", s)
        notes.append("资源引用 opportunity05 → needs05")

    if not notes:
        print("已是最新，无需修改。")
        return

    print("将修改 %d 项：%s" % (len(notes), "；".join(notes)))
    if check:
        print("（--check 模式，未写入）")
        return

    backup = path + ".bak-" + datetime.datetime.now().strftime("%Y%m%d%H%M%S")
    shutil.copy2(path, backup)
    open(path, "w", encoding="utf-8").write(s)
    print("已写入：", path)
    print("备份：", backup)

    # 自检
    left = s.count("opportunity05")
    print("残留 opportunity05 引用：", left, "（应为 0）")
    print("needs05.js 引用：", s.count("needs05.js"), "（应为 1）")
    print("05 名称出现：", s.count("人类需求与机会场"), "（应为 3–4）")


if __name__ == "__main__":
    main()
