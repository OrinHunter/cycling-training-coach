# 07 · Garmin 中国区结构化骑行计划（ITP）逆向

> 数据来源：2026-12-30 从佳明中国账号（connect.garmin.cn）实测提取的 40 个骑行结构化计划（ITP）完整课表。
> 原始报告与工具：`D:\OTM_AI\garmin_reverse\`（`reports/real/cross_plan_reverse.md`、`summary.md`、40 份 `plan_*_analysis.md`、`extract_plans.py`、`analyze_plans.py`、`tools/cross_plan_report.py`）。仅个人研究，勿再分发 Garmin 专有课表原文。
>
> 口径：强度用 Garmin `zoneNumber`（1-7，对齐 Coggan %FTP）；近似 TSS 用区间中点（Z1 50 … Z7 165%）；整节 `no.target` 课按课程名/描述的唯一区间兜底；减量周 = 周总时长较前一周降 ≥15%，或 Z4+ 时长较前一周减半以上；内容去重按（周次、时长、各区间秒数、unknown）序列签名。

## 1. 目录结构

- 中国区目录共 121 个唯一计划；骑行 85 个 = **79 个 ITP 结构化**（39 `Power` + 39 `HeartRate` + 1 `Time`）+ 6 个 `FBT_ADAPTIVE`（Garmin Cycling Coach 自适应，未分析）。
- 骑行结构化计划全部在 **ITP** 类别；`STATIC` 只有跑步/铁三。
- 13 个「项目 × 级别」组合，各有完整 3 阶段（同一课表分 Power / HeartRate 两版）：
  - **P1 基础（Base）：8 周**
  - **P2 加强（Build）：8 周**
  - **P3 保持巅峰（Peak）：6 周**
  - 串起来为 **22 周**；每个阶段也可独立排。
- 项目子类型（6）：`Crit`（绕圈）、`FullCentury`、`GranFondo`、`HalfCentury`（Metric Century）、`MountainBiking`、`TimeTrial`。
- 级别可用组合（13）：
  - Beginner（3）：HalfCentury、MountainBiking、TimeTrial
  - Intermediate（5）：Crit、FullCentury、GranFondo、MountainBiking、TimeTrial
  - Advanced（5）：Crit、FullCentury、GranFondo、MountainBiking、TimeTrial
- `174675 百里乘骑`（Century / Intermediate）是独立 **Time 版 = 距离制**计划：8 周 27 课、约 1223 km，无功率/心率结构化目标。

## 2. 22 周骨架与减量/测试节律

| 阶段 | 周数 | 定位 | 测试周（FitnessTest） | 典型减量周 |
|---|---|---|---|---|
| P1 基础 | 8 | 有氧基础 + 节奏 + 阈值引入 | W1、W2（部分）、W5 | W4、W8（部分级别 W3 时长也降） |
| P2 加强 | 8 | 阈值/VO2max 比重增加 | W1、W5 | W4、W8（个别级别 W6） |
| P3 保持巅峰 | 6 | 比赛专项 + 减量 | W1 | W6 普遍；部分级别 W4/W5 |

- **8 周阶段减量幅度（中位数）**：Advanced 10-12h → 减量周 5-6h（约 −42%~−58%）；Intermediate 8.1h → 4.0h（约 −51%）；Beginner 5h → 3h 左右（约 −40%）。相当于峰值周 50-60%，与 `04` 的恢复周 60-65% 同量级。
- **FitnessTest 节奏**：W1 必有基线测试；P1/P2 在 W5 复测；部分 P1 在 W2 另有一次测试（10M / 3Mi / 20M）。
- **测试课模板（实测）**：
  - 10 分钟 TT：热身 5m Z1 → 5m Z2 → 5m Z4 → 2m Z1 → 30s Z5 → 2m Z1 → 5s Z7 → 3m Z1 → **10m Z5** → 10m Z1 → 15m Z2 → 5m Z2。
  - 3 分钟 TT + 10 分钟 TT：同样热身 → **3m Z5** → 20m Z2 → **10m Z4** → 5m Z1。

## 3. 周模板（级别 × 阶段，中位数 课次/总时长）

| 级别 | 阶段 | W1 | W2 | W3 | W4 | W5 | W6 | W7 | W8 |
|---|---|---|---|---|---|---|---|---|---|
| Beginner | P1 | 3课/3.1h | 4课/3.7h | 4课/2.9h | 3课/3.0h | 4课/4.2h | 5课/4.6h | 5课/4.3h | 2课/3.0h |
| Beginner | P2 | 4课/4.0h | 4课/5.0h | 4课/5.0h | 3课/3.0h | 4课/4.2h | 4课/5.1h | 4课/5.2h | 3课/3.0h |
| Beginner | P3 | 4课/5.0h | 4课/5.1h | 4课/5.1h | 3课/5.1h | 3课/4.0h | 2课/3.5h |  |  |
| Intermediate | P1 | 5课/6.0h | 5课/6.0h | 5课/8.1h | 3课/4.0h | 5课/6.0h | 5课/7.0h | 5课/7.4h | 3课/4.0h |
| Intermediate | P2 | 5课/6.0h | 5课/7.0h | 5课/8.1h | 3课/4.0h | 6课/7.0h | 6课/8.1h | 5课/8.2h | 3课/4.0h |
| Intermediate | P3 | 5课/6.0h | 5课/8.1h | 5课/8.1h | 4课/6.4h | 3课/4.1h | 3课/4.5h |  |  |
| Advanced | P1 | 6课/9.0h | 6课/10.0h | 6课/10.3h | 5课/6.0h | 6课/10.0h | 6课/10.0h | 6课/11.0h | 5课/5.0h |
| Advanced | P2 | 6课/11.0h | 6课/11.9h | 6课/11.9h | 5课/5.0h | 6课/9.0h | 6课/9.4h | 6课/10.4h | 5课/5.0h |
| Advanced | P3 | 6课/10.0h | 6课/10.2h | 6课/9.7h | 6课/9.0h | 6课/8.3h | 3课/4.5h |  |  |

- 课次/时长：Beginner 平均约 3.6 次/周、73 min/课；Intermediate 4.6 次/周、88 min/课；Advanced 5.6 次/周、95 min/课。
- 训练日分布（Power 版全部课次）：周六 19%、周四 17%、周二 16%、周日 15%、周五 14%、周三 14%、周一 5% → 周一极少排课，长课偏周末。
- 长课：Base 阶段常见 60-120 min Z2（多数 60-90 min，个别 2h）；最长课多放周末。

## 4. 强度分布（实测）

| 级别 | 去重计划数 | 平均课时长 | 平均每阶段总时长 | 平均课次/周 | 合并强度分布 Z1..Z7 |
|---|---:|---:|---:|---:|---|
| Beginner | 7 | 73 min | 30.9 h | 3.6 | 14% / 67% / 4% / 11% / 3% / 0% / 0% |
| Intermediate | 11 | 88 min | 48.2 h | 4.6 | 11% / 77% / 2% / 8% / 2% / 0% / 0% |
| Advanced | 8 | 95 min | 62.4 h | 5.6 | 8% / 80% / 3% / 7% / 2% / 0% / 0% |

- **Z2 绝对主导（67-80%）**；**Z4 是唯一显著强度（7-11%）**；Z3 2-4%；Z5 2-3%；Z6/Z7 通常为 0（只在测试热身与 Surge&Hold 里出现几秒到 30 秒）。
- 级别差异主要来自**总量（课次 × 时长）**，不是强度比例；Beginner 的 Z4 占比不低但绝对时长少很多。
- 与三书对照：与 01/03「Base 以 Z2 为主、Z2 需连续 8-12 周、阈值是主要强度」一致；但 Garmin 结构化计划几乎不排 Z6/Z7 专项——有冲刺/绕圈/无氧需求时要按 `05` 的 Z6/Z7 课程补足。

## 5. 课程模板（实测步骤）

**热身 ramp（质量课通用）**
- 节奏/力量/阈值：5m Z2 → 5m Z3 → 2m Z1（阈值课常再加 5m Z4）
- 阈值/测试：5m Z2 → 5m Z3 → 5m Z4 → 2m Z1
- 冲刺/VO2：上述 + 30s Z5 → 2m Z1 → 5s Z7 → 3m Z1

**主课模板**

| 类型 | 实测结构 | 说明 |
|---|---|---|
| 节奏 5m | 热身 → 5×(5m Z3 + 3m Z1) → 5m Z1 | 约 57 min；另一版 3×(8m Z3 + `lap.button` 自定恢复) |
| 阈值 5m | 热身 → `lap.button` Z2 → 4×(5m Z4 + `lap.button` 自定恢复) → `lap.button` Z2 | 另见 5×5m（2m Z1 恢复） |
| 力量（低踏频） | 热身 → 4×(5m Z3高/Z4低 @60 rpm + 2m Z1) → 15m Z2 → 5m Z1 | 约 65 min |
| VO2max 1 分钟 | 热身 → 3 组 × [4×(1m Z5 + 1m Z1) + 5m Z2] → 2m Z1 → 5m Z2 | 共 12×1m Z5 |
| VO2 20s/40s | 热身 → 4 组 × [4×(20s Z5 + 40s Z3)] + 组间 5m Z1 → 15m Z2 | 约 65 min |
| 冲坡 Surge & Hold | 热身 → 5×(30s Z6 冲刺 + 2m Z5 保持 + 3m Z1) | 找中等长度坡 |
| 长距离 Z2 | 60-120m 单段 `no.target`（名 `Zone 2 Aerobic`，描述要求 zone 2） | 也见 2h `Mountain Bike` 自由骑，由地形决定 |
| 恢复/冷身 | `no.target` 或 Z1；常用 `lap.button` 自由结束 | |

**课程命名规律**（导出名常截断到 15 字符）：`5Min.TempoInter`、`5Min.Threshold`、`1 Min. Repeats`、`20Sec.Zone5by40`、`SurgeandHoldHill`、`Zone 2 Aerobic`、`Mountain Bike`、`FitnessTest(10M/3Mi)`；距离制计划名为 `W01D2-Easy Ride` 这类。

## 6. 跨项目复用（这是“算法”的关键）

- 40 个计划去重后只有 **27 套不同训练内容**：同级别/同阶段的大量项目共享同一课表。
- 复用实例：
  - **Advanced P1**：Crit / FullCentury / GranFondo / MountainBiking / TimeTrial 五项目完全相同（46 课 / 8 周）
  - **Intermediate P1**：上述 5 个项目完全相同（36 课 / 8 周）
  - **Beginner P1**：HalfCentury / MountainBiking / TimeTrial 完全相同（30 课 / 8 周）
  - **Advanced P2**：FullCentury 与 GranFondo 相同（46 课 / 8 周）
  - **Crit P2**：Intermediate 与 Advanced 共用；**Crit P3**：Intermediate 与 Advanced 共用（34 课 / 6 周）
- 含义：Garmin 的结构化计划生成 ≈ **「按级别维护少量训练骨架（课表序列）+ 按项目/阶段复用」**；项目名/文案差异大于课表差异。
- 可复刻做法：先按级别定 3 阶段模板，再按赛事微调，不必为每个赛事单独造轮子。

## 7. 如何用于教练（与 04/05 衔接）

- 用户要“Garmin 风格”或长周期计划时，可直接套 22 周骨架：Base 8 → Build 8 → Peak 6；每阶段可独立使用。
- 仍需遵守本 skill 铁律：周 TSS 增幅 ≤10%、每 3-4 周恢复周、每周关键课 2-3 节、不连续两天高强度；Garmin 减量周幅度 40-50% 与恢复周规则一致。
- Garmin 模板可直接进 `05` 课程库（统一用 `%FTP` 表达）：
  - 阈值 4×5m Z4（恢复自定/2m Z1）
  - 节奏 5×5m Z3（休 3m Z1）
  - 力量 4×5m Z3高/Z4低 @60 rpm（休 2m Z1）
  - VO2max 3 组 × 4×(1m Z5 + 1m Z1)，组间 5m Z2
  - 冲坡 Surge&Hold 5×(30s Z6 + 2m Z5 + 3m Z1)
  - 长距离 Z2 60-120m；恢复/冷身 Z1
- 测试节奏参考：W1 基线、W5 复测（比 `03` 的“每 2-3 个月复测”更密）；用户若按 8 周阶段走，W8 也常作为测试+减量周。
- 不照搬：Garmin 几乎没有 Z6/Z7 结构化目标；需要冲刺/无氧专项时按 `05` 补。

## 8. 数据/工程知识（提取口径，复习用）

- 佳明中国：`Garmin(is_cn=True)` → connect.garmin.cn / sso.garmin.cn / diauth.garmin.cn；账号密码放 `.env`（已 gitignore）。
- 目录字段：`trainingPlanId`、`name`、`trainingPlanCategory`（ITP / STATIC / FBT_ADAPTIVE）、`trainingType.typeKey`、`trainingSubType.subTypeKey`、`trainingLevel.levelKey`、`durationInWeeks`、`seriesIndex`、`trainingVersion.versionName`（Power / HeartRate / Time）、`formatLocale`。
- ITP 无 phased 详情（`/phased/{id}` 返回 400）；周数取目录 `durationInWeeks`；`get_training_plan_tasks` 给 `weekId / dayOfWeekId / taskWorkout(workoutName, description) / taskNote / longWkt / priority`。
- 计划 workout 模板 `get_workout_by_id` 403；必须 `schedule_training_plan` → `get_workout_schedule_export(start,end)` 取完整步骤 → `delete_training_plan(返回的新实例 trainingPlanId)` 清理（用目录 id 删除会 403）。
- Power 版步骤同时带 `zoneNumber` 与 `targetValueOne/Two`；实测 `targetValue = 2 × %FTP` 边界（Z1 50-110、Z2 110-150、Z3 150-180、Z4 180-210、Z5 210-240、Z7 300）；分析以 `zoneNumber` 为准。
- 整节 `no.target` 常见（Zone 2 Aerobic / Mountain Bike）；区间写在名称/描述，需文本兜底并标记 `inferred_zone`。
- 距离制（Time 版 174675）：`endCondition=distance`（米）+ `lap.button`，无时长/功率目标。
- 相关脚本：`D:\OTM_AI\garmin_reverse\extract_plans.py`（CN 提取）、`analyze_plans.py`（逐计划报告）、`tools/cross_plan_report.py`（跨计划汇总）。

## 9. 局限

- 仅中国区、单次抓取（2026-12-30）；Garmin 可能改版。
- HeartRate 版（39 个）与 6 个 Garmin Cycling Coach 自适应计划未分析。
- 强度分布是基于 zoneNumber 中点的估算，非 Garmin 真实 TSS；`no.target` 课程靠名称/描述推断。
- “减量周”“课程分类”为启发式；百分比取整。
- 不构成医疗建议；训练计划需按个人情况调整。
