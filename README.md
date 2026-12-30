# cycling-training-coach

骑行训练教练技能（Agent Skill）——三书合一深度知识库，基于《公路自行车训练圣经（第3版）》《自行车功率训练完全指南》《自行车功率训练突破》的完整读书笔记，为骑行者制定训练计划、解读功率与负荷数据、设计训练课程并解释原理；可与 OTM（ONELAP）联动查课、排期、新建和修改自己的课程。

## 包含内容

| 文件 | 内容 |
|---|---|
| `SKILL.md` | 技能入口与标准工作流（画像 → 基线 → 评估 → 目标 → ATP → 周计划 → 落地 → 复盘） |
| `references/01-training-bible.md` | 《公路自行车训练圣经（第3版）》18 章完整笔记 |
| `references/02-power-meter-handbook.md` | 《自行车功率训练完全指南》完整笔记 |
| `references/03-power-training-breakthrough.md` | 《自行车功率训练突破》完整笔记 |
| `references/04-planning-playbook.md` | 排计划操作手册（含调整规则与输出模板） |
| `references/05-workout-library.md` | 统一课程库 + 周微循环模板 + OTM 课程 JSON 写法 |
| `references/06-quickref.md` | 三书合并速查 |
| `scripts/training_math.py` | 区间换算、FTP、TSS、EF、漂移、VAM、PMC 计算（仅标准库） |

## 安装

把整个 `cycling-training-coach` 目录放到你的 Agent skills 目录中：

```bash
# 通用（Claude Code / 支持 ~/.agents/skills 的 Agent）
git clone git@github.com:OrinHunter/cycling-training-coach.git ~/.agents/skills/cycling-training-coach
```

Windows（PowerShell）：

```powershell
git clone git@github.com:OrinHunter/cycling-training-coach.git "$env:USERPROFILE\.agents\skills\cycling-training-coach"
```

## 使用

向 Agent 提出骑行训练相关问题即可自动触发，例如：

- 帮我排一份 12 周的备赛计划（目标赛事、日期、每周可练时间）
- 分析我的功率数据 / TSS / CTL / TSB / 状态是否过度训练
- 设计一门 3×20 分钟甜区课程，并排到我的日历
- 解释 FTP、LTHR、VO2max、解耦是什么意思

## 版本

- **v1.0**：首个公开版本。三书合一知识库（6 份参考笔记 + 1 个计算脚本 + SKILL.md 工作流）。

## 说明

内容为个人读书笔记与训练经验整理，不构成医疗建议；训练计划请结合自身健康状况调整。
