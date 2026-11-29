#!/usr/bin/env python3
# 项目登记表 · 单一来源
# 原则：核对过才写 ok；核对不到写 unconfirmed；没独立仓库写 none。
# 新增仓库由 discover.py 自动发现，进入 discovery.json 的 unmapped 列表，
# 人工确认后再从「登记表」里补 id —— 不自动改这份文件。

OWNER = "zhanglingshare"

REG = {
    "region":      (None, None, "none"),
    "huizhou":     ("huizhou-simulator", None, "ok"),
    "huicheng":    ("huicheng-simulator", None, "ok"),
    "huiyang":     ("huiyang-simulator", None, "ok"),
    "huidong":     ("huidong-simulator", None, "ok"),
    "boluo":       ("boluo-simulator", None, "ok"),
    "longmen":     ("longmen-simulator", None, "ok"),
    "zhongkai":    ("zhongkai-simulator", None, "ok"),
    "dayawan":     ("dayawan-industrial-sandbox", None, "ok"),
    "lilin":       ("lilin-decision-simulator", None, "ok"),
    "newzk":       ("newzk-simulator", None, "ok"),
    "hainan":      ("hainan-simulator", None, "ok"),
    "math":        ("grade7-math-visualized", None, "ok"),
    "ch1":         ("grade7-math-visualized", "ct1128-chapter1/", "ok"),
    "ch2":         ("grade7-math-visualized", "ct1128-chapter2/", "ok"),
    "ch3":         ("grade7-math-visualized", "ct1128-chapter3/", "ok"),
    "ch4":         ("grade7-math-visualized", "ct1128-chapter4/", "ok"),
    "ch5":         ("grade7-math-visualized", "ct1128-chapter5/", "ok"),
    "ch6":         ("grade7-math-visualized", "ct1129-chapter6/", "ok"),
    "capstone":    ("grade7-math-visualized", "ct1128-capstone-chapters/", "ok"),
    "mistakes":    ("grade7-math-visualized", None, "unconfirmed"),   # 未找到"错题训练"目录，不猜
    "industry":    ("yutai-demo", None, "ok"),
    "xiaoyu":      ("yutai-demo", "yutai-v13-8/", "ok"),
    "devices":     ("yutai-demo", "yutai-v15-capability/", "ok"),
    "ai-office":   ("yutai-demo", None, "ok"),
    "game":        (None, None, "none"),
    "civilization":("life-simulator", None, "ok"),
    "father-son":  ("parent-vent-observatory", None, "ok"),
    "experiment":  ("shanhai-sandbox", None, "ok"),
    "huang":       ("huang-simulator", None, "ok"),
    "radar":       ("huizhou-radar", None, "ok"),
    "windtunnel":  ("decision-windtunnel", None, "ok"),
    "boluo-internal": ("boluo-internal", None, "ok"),
    "huicheng-archive": ("huicheng-simulator-archive", None, "ok"),
    "nosurvey":    ("nosurvey-lab", None, "ok"),
    "profile":     ("zhanglingshare", None, "ok"),
    "studio":      ("ling-studio", None, "ok"),
}
YUTAI = {"industry", "xiaoyu", "devices", "ai-office"}
# 自指仓库：仍观测、仍显示最近提交，但不计入"变化事件"——
# 否则工作台每次替别人提交数据，都会把自己算成一次变化，形成自我触发的死循环。
NO_CHANGE = {"studio"}

