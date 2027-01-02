#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""04 深挖档 c090 · 本地复算脚本（Python 标准库，无外部依赖）.

run_id: 04-deep-c090-20270102-s1s3
Reads model_card.json + params.csv in this directory and produces:
  results.json, model_report.md, subsidy_table.csv,
  sensitivity_usage_advantage.csv, sensitivity_pass_through.csv,
  decision_grid_15w.csv
All numbers on 04-deep-c090.html come from c090.json, which mirrors results.json.
No network, no LLM arithmetic.
"""
from __future__ import annotations
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRICES = [100_000, 150_000, 200_000, 250_000]
TIERS = {
    "scrap": {"label": "报废旧车购新能源", "rate": 0.12, "cap": 20_000},
    "replace": {"label": "置换旧车购新能源", "rate": 0.08, "cap": 15_000},
    "direct": {"label": "直接新购新能源", "rate": 0.06, "cap": 13_000},
}


def subsidy(price: int, rate: float, cap: int) -> int:
    return int(round(min(price * rate, cap)))


def main() -> None:
    model_card = json.loads((ROOT / "model_card.json").read_text(encoding="utf-8"))
    with (ROOT / "params.csv").open(encoding="utf-8-sig", newline="") as f:
        params = list(csv.DictReader(f))

    # 1) 政策补贴表（事实层）
    subsidy_rows = []
    for price in PRICES:
        row = {"price": price}
        for key, t in TIERS.items():
            row[key] = subsidy(price, t["rate"], t["cap"])
            row[f"{key}_formula"] = f"min({int(t['rate']*100)}%*{price}, {t['cap']})"
        subsidy_rows.append(row)

    # 2) 基准追平线：D_f* = S_e + D_e + L + A，基准 D_e=L=A=0
    break_even_rows = [{"price": r["price"], **{k: r[k] for k in TIERS}} for r in subsidy_rows]

    # 3) A 敏感性（15 万 / 报废档）：D_f* = 18,000 + A
    base_price = 150_000
    base_scrap = subsidy(base_price, TIERS["scrap"]["rate"], TIERS["scrap"]["cap"])
    usage_rows = []
    for a in range(-20_000, 40_001, 5_000):
        usage_rows.append({
            "price": base_price,
            "tier": "scrap",
            "subsidy": base_scrap,
            "usage_advantage_A": a,
            "breakeven_fuel_discount": base_scrap + a,
            "note": "A<0：新能源持有期更吃亏；A>0：新能源全周期更省",
        })

    # 4) M2 转嫁情景：消费者承担 θ×S，卖方吸收 (1−θ)×S；θ 非实测
    pass_rows = []
    for theta in [0.0, 0.25, 0.5, 0.75, 1.0]:
        pass_rows.append({
            "price": base_price,
            "tier": "scrap",
            "subsidy_difference_S": base_scrap,
            "theta": theta,
            "consumer_burden": round(theta * base_scrap, 2),
            "seller_burden": round((1 - theta) * base_scrap, 2),
            "note": "theta 为外生情景，不是实测转嫁率",
        })

    # 5) 15 万决策网格：ΔC = D_f − S_e（基准 A=0，D_e=L=0）
    grid_rows = []
    for df in [0, 5_000, 10_000, 12_000, 15_000, 18_000, 20_000]:
        row = {"fuel_discount_Df": df}
        for key in TIERS:
            s = subsidy(base_price, TIERS[key]["rate"], TIERS[key]["cap"])
            delta = df - s
            row[f"{key}_subsidy"] = s
            row[f"{key}_delta_C"] = delta
            row[f"{key}_status"] = "NEV更贵（燃油车更便宜）" if delta > 0 else ("NEV更便宜" if delta < 0 else "追平")
        grid_rows.append(row)

    # 硬断言：15 万三档 + 追平点 + A 端点
    assert [subsidy(150_000, TIERS[k]["rate"], TIERS[k]["cap"]) for k in ("scrap", "replace", "direct")] == [18_000, 12_000, 9_000]
    assert usage_rows[0]["breakeven_fuel_discount"] == -2_000
    assert usage_rows[-1]["breakeven_fuel_discount"] == 58_000
    assert next(r for r in grid_rows if r["fuel_discount_Df"] == 12_000)["replace_delta_C"] == 0
    assert next(r for r in grid_rows if r["fuel_discount_Df"] == 18_000)["scrap_delta_C"] == 0
    # 直购档追平点 9,000 不在网格采样点中；按公式 D_f − S_e = 9,000 − 9,000 = 0 直接核对
    assert 9_000 - subsidy(base_price, TIERS["direct"]["rate"], TIERS["direct"]["cap"]) == 0

    results = {
        "schema": "ling04.deep_results.v1",
        "run_id": model_card["run_id"],
        "status": model_card["status"],
        "generated_by": "v42/data/deep-dive/c090/calc.py (stdlib only)",
        "source_files": ["model_card.json", "params.csv"],
        "input_param_count": len(params),
        "formula": {
            "delta_C": "(P_e - P_f) + D_f - D_e - S_e - L - A",
            "breakeven_Df": "S_e + D_e + L + A - (P_e - P_f)",
            "baseline": {"P_e_minus_P_f": 0, "D_e": 0, "L": 0, "A": 0},
            "sign_convention": "delta_C > 0 => 新能源总成本更高；delta_C < 0 => 新能源更低；0=追平",
        },
        "subsidy_by_price": subsidy_rows,
        "break_even_fuel_discount_baseline": break_even_rows,
        "cap_binding_price_yuan": {
            "scrap": 20_000 / 0.12,
            "replace": 15_000 / 0.08,
            "direct": 13_000 / 0.06,
        },
        "usage_advantage_sensitivity_15w_scrap": usage_rows,
        "pass_through_sensitivity_15w_scrap": pass_rows,
        "decision_grid_15w": grid_rows,
        "facts_vs_assumptions": {
            "facts": "三档补贴比例/封顶/燃油车不纳入中央以旧换新范围，来自发改委 2027 PDF 与 07 R2 交叉核验",
            "assumptions": "P_e=P_f=150000、D_e=0、L=0、基准 A=0；是情景，不是市场预测",
            "unknowns": "P_e-P_f、D_f、A、theta、地方补贴、真实终端成交价与库存；未取得真实样本，不能下市场结论",
        },
    }
    (ROOT / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def write_csv(name: str, rows: list[dict]) -> None:
        with (ROOT / name).open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)

    write_csv("subsidy_table.csv", subsidy_rows)
    write_csv("sensitivity_usage_advantage.csv", usage_rows)
    write_csv("sensitivity_pass_through.csv", pass_rows)
    write_csv("decision_grid_15w.csv", grid_rows)

    lines = []
    lines.append("# 04 深挖档首个正式样例：c090 燃油车退出国补\n")
    lines.append(f"- run_id：`{model_card['run_id']}`")
    lines.append("- 上游：07 R2 `c090`（燃油车退出国补，汽车大省面临大考）")
    lines.append("- 状态：04 深挖档首个正式样例 v1（S1–S3）；只做文案定稿前深挖，未写口播、未配音、未出片")
    lines.append("- 性质：**可复算条件命题**；政策补贴是事实，市场变量是假设/待补，不是市场预测\n")
    lines.append("## 1. 模型卡\n")
    lines.append(f"**问题**：{model_card['question']}\n")
    lines.append("**主模型 M1**：净支出临界 / 阈值模型。\n")
    lines.append("- 公式：`ΔC = (P_e - P_f) + D_f - D_e - S_e - L - A`")
    lines.append("- 追平条件：`D_f* = S_e + D_e + L + A - (P_e - P_f)`")
    lines.append("- 基准同价位：`P_e=P_f=150,000`，`D_e=0, L=0, A=0`，所以 `D_f* = S_e`。")
    lines.append("- 备选模型 M2：补贴退坡转嫁，`消费者承担 = θ×S`；θ 只做情景，不当作实测。\n")
    lines.append("## 2. 政策补贴基准表（事实层）\n")
    lines.append("| 车价 | 报废旧车（12%，上限 2 万） | 置换旧车（8%，上限 1.5 万） | 直接新购（6%，上限 1.3 万） |")
    lines.append("|---:|---:|---:|---:|")
    for r in subsidy_rows:
        lines.append(f"| {r['price']:,} | {r['scrap']:,} | {r['replace']:,} | {r['direct']:,} |")
    lines.append("\n来源：国家发改委《2027 年消费品以旧换新支持内容和补助标准》PDF；财新 / 每经交叉；燃油乘用车不再纳入中央以旧换新支持范围。\n")
    lines.append("## 3. 基准结果：15 万元档\n")
    lines.append("- 报废旧车：补 **18,000**；燃油车终端至少让 **18,000** 才在购置价追平。")
    lines.append("- 置换旧车：补 **12,000**；燃油车至少让 **12,000**。")
    lines.append("- 直接新购：补 **9,000**；燃油车至少让 **9,000**。")
    lines.append("- 三档不是同一个“2 万”：同一辆 15 万新能源，仅因旧车处置方式就相差 **9,000**。\n")
    lines.append("## 4. 敏感性：新能源持有期净优势 A（15 万 / 报废档）\n")
    lines.append("`D_f* = 18,000 + A`。A 为正 = 新能源全周期更省；A 为负 = 新能源持有 / 残值更吃亏。\n")
    lines.append("| A（元） | 燃油车追平所需折扣 D_f*（元） | 含义 |")
    lines.append("|---:|---:|---|")
    for r in usage_rows:
        a = r["usage_advantage_A"]
        meaning = "A=0：只看购置价" if a == 0 else ("新能源全周期更省" if a > 0 else "新能源全周期更吃亏")
        lines.append(f"| {a:,} | {r['breakeven_fuel_discount']:,} | {meaning} |")
    lines.append("\n> A 范围 −2 万~+4 万是情景扫描，不是实测。\n")
    lines.append("## 5. 敏感性：转嫁率 θ（M2，15 万 / 报废档）\n")
    lines.append("| θ | 消费者承担（元） | 卖方吸收（元） |")
    lines.append("|---:|---:|---:|")
    for r in pass_rows:
        lines.append(f"| {r['theta']:.2f} | {r['consumer_burden']:,.0f} | {r['seller_burden']:,.0f} |")
    lines.append("\n> θ 为外生情景，不是实测转嫁率；没有终端价格 / 库存数据，不能预测车价一定涨或一定不涨。\n")
    lines.append("## 6. 15 万元决策网格：燃油车实际让价 vs 三档补贴\n")
    lines.append("| 燃油车折扣 D_f | 报废档 ΔC | 置换档 ΔC | 直购档 ΔC |")
    lines.append("|---:|---:|---:|---:|")
    for r in grid_rows:
        lines.append(f"| {r['fuel_discount_Df']:,} | {r['scrap_delta_C']:,} | {r['replace_delta_C']:,} | {r['direct_delta_C']:,} |")
    lines.append("\n## 7. 边界与红队\n")
    for b in model_card["boundary_and_falsification"]:
        lines.append(f"- {b}")
    lines.append("\n**结论**：本模型只回答「要让多少才追平」，不回答「市场最终会让多少」；D_f* 是门槛，不是预测。\n")
    (ROOT / "model_report.md").write_text("\n".join(lines), encoding="utf-8")
    print(json.dumps({"status": "ok", "run_id": model_card["run_id"], "files": ["results.json", "model_report.md", "subsidy_table.csv", "sensitivity_usage_advantage.csv", "sensitivity_pass_through.csv", "decision_grid_15w.csv"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
