#!/usr/bin/env python3
"""骑行训练小工具（三书融合版）：区间换算、FTP 估算、TSS、PMC(CTL/ATL/TSB/ramp)、EF、心率漂移、VAM。仅用标准库。

用法示例：
  python training_math.py zones --ftp 234 --lthr 165 --weight 78
  python training_math.py ftp --p20 245
  python training_math.py tss --minutes 70 --np 210 --ftp 234
  python training_math.py pmc --csv daily.csv --tail 14
  python training_math.py ef --np 180 --hr 140 --np2 178 --hr2 147
  python training_math.py drift --p1 175 --hr1 137 --p2 177 --hr2 144
  python training_math.py vam --gain 1200 --minutes 60
"""
import argparse
import csv
import datetime as dt
import sys

POWER_ZONES = [
    ("Z1", "主动恢复", None, 55),
    ("Z2", "有氧耐力", 56, 75),
    ("Z3", "节奏 Tempo", 76, 90),
    ("Z4", "乳酸阈值", 91, 105),
    ("Z5", "VO2max", 106, 120),
    ("Z6", "无氧耐力", 121, 150),
    ("Z7", "冲刺能力", 151, None),
]

HR_LTHR_ZONES = [
    ("Z1", "主动恢复", None, 81),
    ("Z2", "有氧耐力", 81, 89),
    ("Z3", "节奏 Tempo", 90, 93),
    ("Z4", "乳酸阈值", 94, 99),
    ("Z5", "VO2max", 100, 102),
    ("Z6", "无氧耐力", 103, 106),
    ("Z7", "冲刺能力", 107, None),
]

HR_MAX_ZONES = [
    ("Z1", "恢复", None, 60),
    ("Z2", "有氧耐力", 60, 70),
    ("Z3", "节奏", 70, 82),
    ("Z4", "乳酸阈值", 82, 89),
    ("Z5", "VO2max", 89, 100),
]

RPE = {"Z1": "1-2", "Z2": "2-4", "Z3": "4-5", "Z4": "6-7", "Z5": "7-8", "Z6": ">8", "Z7": "10"}


def fmt_range(base, lo, hi):
    if lo is None and hi is None:
        return "-"
    if lo is None:
        return "<=%.0f" % (base * hi / 100.0)
    if hi is None:
        return ">=%.0f" % (base * lo / 100.0)
    return "%.0f-%.0f" % (base * lo / 100.0, base * hi / 100.0)


def fmt_pct(lo, hi):
    if lo is None and hi is None:
        return "不适用"
    if lo is None:
        return "<=%d%%" % hi
    if hi is None:
        return ">=%d%%" % lo
    return "%d-%d%%" % (lo, hi)


def cmd_zones(args):
    ftp, lthr, hrmax = args.ftp, args.lthr, args.hrmax
    print("== 功率区间 (FTP=%g W%s) ==" % (ftp, "，%.2f W/kg" % (ftp / args.weight) if args.weight else ""))
    print("%-4s %-12s %-9s %-13s %-6s %s" % ("区", "名称", "%FTP", "瓦数", "RPE", "用途"))
    use = {
        "Z1": "恢复/热身/冷身", "Z2": "有氧基础/长距离", "Z3": "节奏/甜区边缘",
        "Z4": "阈值/甜区(88-93%)", "Z5": "VO2max 间歇", "Z6": "无氧耐力", "Z7": "冲刺/神经肌肉",
    }
    for code, name, lo, hi in POWER_ZONES:
        print("%-4s %-12s %-9s %-13s %-6s %s" % (
            code, name, fmt_pct(lo, hi), fmt_range(ftp, lo, hi), RPE[code], use[code]))
    print()
    if lthr:
        print("== 心率区间（基于 LTHR=%g bpm）==" % lthr)
        print("%-4s %-12s %-9s %s" % ("区", "名称", "%LTHR", "心率"))
        for code, name, lo, hi in HR_LTHR_ZONES:
            print("%-4s %-12s %-9s %s" % (code, name, fmt_pct(lo, hi), fmt_range(lthr, lo, hi)))
        print()
    else:
        print("（未提供 --lthr，跳过 LTHR 心率区间）")
    if hrmax:
        print("== 心率区间（基于最大心率=%g bpm，备用；Z6/Z7 不适用）==" % hrmax)
        for code, name, lo, hi in HR_MAX_ZONES:
            print("%-4s %-10s %-9s %s" % (code, name, fmt_pct(lo, hi), fmt_range(hrmax, lo, hi)))


def cmd_tss(args):
    if args.np is not None and args.ftp:
        hours = args.minutes / 60.0 if args.minutes is not None else args.hours
        if_ = args.np / args.ftp
        tss = hours * if_ * if_ * 100.0
        print("IF = NP/FTP = %g/%g = %.3f" % (args.np, args.ftp, if_))
        print("TSS = %.2f h × %.3f² × 100 = %.1f" % (hours, if_, tss))
    elif args.hours is not None and args.if_ is not None:
        tss = args.hours * (args.if_ ** 2) * 100.0
        print("TSS = %.2f h × %.3f² × 100 = %.1f" % (args.hours, args.if_, tss))
    else:
        raise SystemExit("tss 需要 --hours 与 --if，或 --minutes/--hours + --np + --ftp")


def cmd_ftp(args):
    if args.p20:
        print("FTP ≈ 20 分钟平均功率 × 0.95 = %.1f × 0.95 = %.1f W" % (args.p20, args.p20 * 0.95))
    elif args.p30:
        print("30 分钟独骑平均功率 ≈ FTP = %.1f W（若比赛/结伴测试则 ×0.95 = %.1f W）" % (args.p30, args.p30 * 0.95))
    else:
        raise SystemExit("ftp 需要 --p20 或 --p30")


def cmd_ef(args):
    ef = args.np / args.hr
    print("EF = %.1f / %.1f = %.3f" % (args.np, args.hr, ef))
    if args.hr2 and args.np2:
        ef2 = args.np2 / args.hr2
        drift = (ef - ef2) / ef * 100.0
        print("后半 EF = %.1f / %.1f = %.3f" % (args.np2, args.hr2, ef2))
        print("心率漂移(解耦) = (%.3f - %.3f)/%.3f × 100%% = %.1f%%" % (ef, ef2, ef, drift))
        print("判读: %s" % ("<=5% 可接受" if drift <= 5 else ">5% 有氧基础不足/疲劳/环境因素"))
    elif args.np2 or args.hr2:
        raise SystemExit("计算漂移需要同时提供 --np2 与 --hr2")


def cmd_drift(args):
    ef1 = args.p1 / args.hr1
    ef2 = args.p2 / args.hr2
    drift = (ef1 - ef2) / ef1 * 100.0
    print("前半 EF=%.3f，后半 EF=%.3f，心率漂移=%.1f%%（%s）" % (
        ef1, ef2, drift, "<=5% 可接受" if drift <= 5 else ">5% 需关注"))


def cmd_vam(args):
    vam = args.gain * 60.0 / args.minutes
    print("VAM = (%.0f × 60) / %.0f = %.0f m/h" % (args.gain, args.minutes, vam))


def read_csv(path):
    rows = []
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames or "date" not in reader.fieldnames or "tss" not in reader.fieldnames:
            raise SystemExit("CSV 需要表头: date,tss")
        for i, r in enumerate(reader, 2):
            try:
                d = dt.date.fromisoformat(r["date"].strip())
                t = float(r["tss"] or 0)
            except Exception:
                raise SystemExit("第 %d 行无法解析: %r" % (i, r))
            rows.append((d, t))
    if not rows:
        raise SystemExit("CSV 没有数据行")
    return rows


def cmd_pmc(args):
    rows = read_csv(args.csv)
    rows.sort(key=lambda x: x[0])
    amap = {}
    for d, t in rows:
        amap[d] = amap.get(d, 0.0) + t
    daily = []
    cur, end = rows[0][0], rows[-1][0]
    while cur <= end:
        daily.append((cur, amap.get(cur, 0.0)))
        cur += dt.timedelta(days=1)

    ctl = args.seed_ctl or 0.0
    atl = args.seed_atl or 0.0
    hist = []
    for d, t in daily:
        tsb = ctl - atl  # 昨日 CTL/ATL
        ctl += (t - ctl) / 42.0
        atl += (t - atl) / 7.0
        hist.append((d, t, ctl, atl, tsb))

    tail = hist[-args.tail:] if args.tail else hist
    print("%-10s %7s %8s %8s %8s %7s" % ("日期", "TSS", "CTL", "ATL", "TSB", "7dTSS"))
    start = len(hist) - len(tail)
    for i, (d, t, c, a, s) in enumerate(tail):
        idx = start + i
        tss7 = sum(x[1] for x in hist[max(0, idx - 6):idx + 1])
        print("%-10s %7.0f %8.1f %8.1f %8.1f %7.0f" % (d.isoformat(), t, c, a, s, tss7))

    last = hist[-1]
    cur_ctl = last[2]
    ramp = (cur_ctl - hist[-8][2]) if len(hist) > 7 else None
    tss7 = sum(x[1] for x in hist[-7:])
    print()
    print("最新 %s: CTL=%.1f  ATL=%.1f  TSB=%.1f  近7天TSS=%.0f" % (
        last[0].isoformat(), cur_ctl, last[3], cur_ctl - last[3], tss7))
    print("提示: 历史 %d 天；建议至少 8-12 周数据（更短时 CTL 偏低，可用 --seed-ctl/--seed-atl 设初值）" % len(hist))
    if ramp is not None:
        print("7天 CTL 变化 (ramp): %+.1f 点/周" % ramp)
        if ramp > 8:
            print("提示: ramp > 8，加量过快（建议 <=5-8 点/周，保守 3-5）")
        elif ramp > 5:
            print("提示: ramp > 5，偏快（建议 <=5-8 点/周，保守 3-5）")
        elif ramp < -8:
            print("提示: CTL 下降较快，注意是否停训或恢复过度")
    tsb = last[2] - last[3]
    if tsb < -30:
        print("提示: TSB < -30，疲劳累积明显（长期不应低于 -30，新手 -20），考虑恢复/减量")
    elif tsb < -20:
        print("提示: TSB < -20，处于较深疲劳区间，留意恢复与睡眠")
    elif 5 <= tsb <= 25:
        print("提示: TSB 处于 5~25 区间，适合比赛/测试（仍需结合减量安排）")
    elif tsb > 25:
        print("提示: TSB > 25，可能减量过久/停训，体能或已下降")


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    p = argparse.ArgumentParser(description="骑行训练数学小工具（三书融合版）")
    sub = p.add_subparsers(dest="cmd", required=True)

    z = sub.add_parser("zones", help="按 FTP / LTHR / HRmax 打印功率与心率区间")
    z.add_argument("--ftp", type=float, required=True, help="FTP（瓦）")
    z.add_argument("--lthr", type=float, help="阈值心率 LTHR（bpm）")
    z.add_argument("--hrmax", type=float, help="最大心率（bpm）")
    z.add_argument("--weight", type=float, help="体重（kg），用于 W/kg")
    z.set_defaults(func=cmd_zones)

    t = sub.add_parser("tss", help="由时长与 IF 或 NP/FTP 估算 TSS")
    t.add_argument("--hours", type=float)
    t.add_argument("--minutes", type=float)
    t.add_argument("--if", dest="if_", type=float)
    t.add_argument("--np", type=float, help="标准化功率（W）")
    t.add_argument("--ftp", type=float, help="FTP（W），与 --np 搭配")
    t.set_defaults(func=cmd_tss)

    f = sub.add_parser("ftp", help="由 20 分钟/30 分钟测试功率估算 FTP")
    f.add_argument("--p20", type=float, help="20 分钟最大平均功率（W）")
    f.add_argument("--p30", type=float, help="30 分钟独骑平均功率（W）")
    f.set_defaults(func=cmd_ftp)

    e = sub.add_parser("ef", help="计算 EF（可选前后半段计算心率漂移）")
    e.add_argument("--np", type=float, required=True, help="前/整体 NP（W）")
    e.add_argument("--hr", type=float, required=True, help="前/整体平均心率")
    e.add_argument("--np2", type=float, help="后半段 NP（W）")
    e.add_argument("--hr2", type=float, help="后半段平均心率")
    e.set_defaults(func=cmd_ef)

    d = sub.add_parser("drift", help="计算心率漂移（解耦）百分比")
    d.add_argument("--p1", type=float, required=True)
    d.add_argument("--hr1", type=float, required=True)
    d.add_argument("--p2", type=float, required=True)
    d.add_argument("--hr2", type=float, required=True)
    d.set_defaults(func=cmd_drift)

    v = sub.add_parser("vam", help="计算 VAM（平均爬升速度 m/h）")
    v.add_argument("--gain", type=float, required=True, help="总爬升（m）")
    v.add_argument("--minutes", type=float, required=True, help="总用时（分钟）")
    v.set_defaults(func=cmd_vam)

    m = sub.add_parser("pmc", help="由每日 TSS CSV 计算 CTL/ATL/TSB/ramp")
    m.add_argument("--csv", required=True, help="CSV 文件，表头: date,tss")
    m.add_argument("--tail", type=int, default=14, help="输出最后 N 天（0=全部），默认 14")
    m.add_argument("--seed-ctl", dest="seed_ctl", type=float, default=0.0, help="CTL 初始值（默认 0）")
    m.add_argument("--seed-atl", dest="seed_atl", type=float, default=0.0, help="ATL 初始值（默认 0）")
    m.set_defaults(func=cmd_pmc)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
