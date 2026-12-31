# cycling-training-coach

**骑行训练教练 · Agent Skill** —— 三书合一深度知识库，基于《公路自行车训练圣经（第 3 版）》《自行车功率训练完全指南》《自行车功率训练突破》的完整读书笔记，为骑行者制定训练计划、解读功率与负荷数据、设计训练课程并解释原理；可与 OTM（ONELAP）联动查课、排期、新建和修改自己的课程。

[![npm](https://img.shields.io/npm/v/cycling-training-coach?logo=npm)](https://www.npmjs.com/package/cycling-training-coach)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-compatible-2ea44f)](https://agentskills.io)
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)](#)

兼容所有支持 [Agent Skills](https://agentskills.io) 规范的 Agent：Claude Code、Codex、Cursor、OpenCode、Cline、Gemini CLI、GitHub Copilot、Windsurf 等。

## 安装

需要 Node.js ≥ 18（`npx` 随 Node 自带）；Windows / macOS / Linux 通用。

### 方式一：`npx`（推荐）

```bash
# 自动检测本机已安装的 Agent，安装到对应的 skills 目录
npx cycling-training-coach

# 也可以明确指定安装目标
npx cycling-training-coach install --agent claude   # Claude Code   → ~/.claude/skills/
npx cycling-training-coach install --agent agents   # 通用目录      → ~/.agents/skills/（Codex / Cursor / OpenCode 等）
npx cycling-training-coach install --agent all      # 两个都装

# 安装到当前项目（随仓库提交，团队共享）
npx cycling-training-coach install --project --agent all
```

其他常用命令：

```bash
npx cycling-training-coach status                   # 查看安装位置与版本
npx cycling-training-coach@latest install --force   # 更新到最新版
npx cycling-training-coach uninstall                # 卸载（同样支持 --agent / --scope / --dir）
npx cycling-training-coach --help                   # 全部选项
```

> 安装器零依赖，只做一件事：把本包里的 `SKILL.md`、`references/`、`scripts/` 复制到 Agent 的 skills 目录（先写临时目录再整体替换，不会留下半截文件）。重复执行会提示「已是最新」；目录内容被改过时会要求 `--force`（交互终端下会询问是否覆盖）。

### 方式二：`skills` CLI

[vercel-labs/skills](https://github.com/vercel-labs/skills) 是通用的 Agent Skill 管理 CLI，可直接从 GitHub 仓库安装：

```bash
npx skills add OrinHunter/cycling-training-coach -g
```

（`-g` 为全局安装；去掉 `-g` 则安装到当前项目。）

### 方式三：手动安装

```bash
# macOS / Linux（任选其一，或两个都装）
git clone https://github.com/OrinHunter/cycling-training-coach.git ~/.claude/skills/cycling-training-coach   # Claude Code
git clone https://github.com/OrinHunter/cycling-training-coach.git ~/.agents/skills/cycling-training-coach   # 通用目录
```

Windows（PowerShell）：

```powershell
git clone https://github.com/OrinHunter/cycling-training-coach.git "$env:USERPROFILE\.claude\skills\cycling-training-coach"
git clone https://github.com/OrinHunter/cycling-training-coach.git "$env:USERPROFILE\.agents\skills\cycling-training-coach"
```

### 安装位置一览

| 目标 | `--agent` | 用户级（默认，`--scope user`） | 项目级（`--project`） | 读取它的 Agent |
|---|---|---|---|---|
| Claude Code | `claude` | `~/.claude/skills/cycling-training-coach/` | `.claude/skills/cycling-training-coach/` | Claude Code |
| 通用 Agent Skills 目录 | `agents` | `~/.agents/skills/cycling-training-coach/` | `.agents/skills/cycling-training-coach/` | Codex、Cursor、OpenCode、Cline、Gemini CLI、GitHub Copilot、Windsurf 等 |

- 自定义目录：`npx cycling-training-coach install --dir <skills 根目录>`，会安装到 `<skills 根目录>/cycling-training-coach/`。
- Claude Code 设置了 `CLAUDE_CONFIG_DIR` 时，会安装到 `$CLAUDE_CONFIG_DIR/skills/`。
- `--agent` 也接受 `claude-code`、`codex`、`cursor`、`opencode` 等别名（除 Claude Code 外都映射到通用 `agents` 目录）。
- 安装或更新后，**新开一个 Agent 会话**即可生效。

## 使用

向 Agent 提出骑行训练相关问题即可自动触发，例如：

- 帮我排一份 12 周的备赛计划（目标赛事、日期、每周可练时间）
- 分析我的功率数据 / TSS / CTL / TSB / 状态是否过度训练
- 设计一门 3×20 分钟甜区课程，并排到我的日历
- 解释 FTP、LTHR、VO2max、解耦是什么意思

配套计算脚本（仅标准库，无需安装依赖）：

```bash
python3 scripts/training_math.py --help
python3 scripts/training_math.py zones --ftp 234 --lthr 165 --weight 78   # 功率 / 心率区间
python3 scripts/training_math.py ftp --p20 245                            # 20 分钟测试估算 FTP
python3 scripts/training_math.py tss --minutes 70 --np 210 --ftp 234      # TSS / IF
python3 scripts/training_math.py pmc --csv daily.csv --tail 14            # CTL / ATL / TSB / ramp
```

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
| `references/07-garmin-structured-plans.md` | Garmin 中国区 ITP 结构化骑行计划实测逆向：22 周骨架（8+8+6）、周模板、强度分布、课程模板、跨项目复用、提取口径 |
| `scripts/training_math.py` | 区间换算、FTP、TSS、EF、漂移、VAM、PMC 计算（仅标准库） |
| `bin/cli.js` | `npx` 安装器（零依赖，Node ≥ 18） |
| `package.json` | npm 包定义：`bin` 入口 + `files` 发布白名单 |

## 维护与发布

本仓库按标准 npm 包方式维护——**仓库根目录就是包目录**：`SKILL.md`、`references/`、`scripts/` 直接随包发布（由 `package.json` 的 `files` 白名单控制，`test/` 等开发文件不进入 tarball），安装器通过 `bin` 暴露为 `cycling-training-coach` 命令。

```bash
npm test                # 运行安装器测试（node:test，无第三方依赖）
npm pack --dry-run      # 预览将发布的文件
node bin/cli.js --help  # 本地直接运行安装器
```

发布新版本：

```bash
npm version patch       # 或 minor / major；会自动改版本号并打 git tag
npm publish             # 发布到 npm（prepublishOnly 会先跑测试）
git push --follow-tags
```

- 改动技能内容（`SKILL.md` / `references/` / `scripts/`）时，记得同步 `package.json` 的 `version`。
- `package.json` 的 `name` 需与技能名 `cycling-training-coach` 保持一致；npm 包名一旦发布不要改。
- 如尚未配置 npm 发布，可先用 `npx skills add OrinHunter/cycling-training-coach -g` 或手动 clone 方式分发。

## 版本

- **v1.0**：首个公开版本。三书合一知识库（6 份参考笔记 + 1 个计算脚本 + SKILL.md 工作流）；新增 npm 包与 `npx` 安装器。
- **v2.0**：新增 `07-garmin-structured-plans.md`（Garmin 中国区 ITP 结构化骑行计划实测逆向：22 周骨架 8+8+6、级别周模板、Z2 主导强度分布、实测课程模板、跨项目复用、提取口径），并在 SKILL.md 工作流/速查/口径差异与 05/06 中加入引用；npm 包版本同步 2.0.0。

## 说明

内容为个人读书笔记与训练经验整理，不构成医疗建议；训练计划请结合自身健康状况调整。
