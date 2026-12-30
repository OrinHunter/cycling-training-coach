#!/usr/bin/env node
/**
 * cycling-training-coach — Agent Skill 安装器
 *
 * 把本包自带的 Agent Skill（SKILL.md + references/ + scripts/）安装到本机
 * Agent 的 skills 目录（Claude Code / 通用 Agent Skills 目录）。
 * 零依赖，Node.js >= 18。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SKILL_NAME = 'cycling-training-coach';
const SKILL_ENTRIES = ['SKILL.md', 'references', 'scripts'];
const META_FILE = '.cycling-training-coach.json';

const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
const VERSION = PKG.version;

const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const paint = (code, text) => (useColor ? `\u001b[${code}m${text}\u001b[0m` : text);
const green = (t) => paint('32', t);
const yellow = (t) => paint('33', t);
const red = (t) => paint('31', t);
const dim = (t) => paint('2', t);
const bold = (t) => paint('1', t);

/** --agent 别名 → 实际目录目标（claude = Claude Code，agents = 通用 Agent Skills 目录） */
const AGENT_ALIASES = {
  claude: 'claude',
  'claude-code': 'claude',
  claudecode: 'claude',
  agents: 'agents',
  universal: 'agents',
  codex: 'agents',
  cursor: 'agents',
  opencode: 'agents',
  amp: 'agents',
  cline: 'agents',
  gemini: 'agents',
  'gemini-cli': 'agents',
  copilot: 'agents',
  'github-copilot': 'agents',
  windsurf: 'agents',
  continue: 'agents',
  droid: 'agents',
  'kiro-cli': 'agents',
  kiro: 'agents',
  goose: 'agents',
  roo: 'agents',
};

const TARGET_LABEL = {
  claude: 'Claude Code',
  agents: '通用 Agent Skills 目录（Codex / Cursor / OpenCode 等）',
  dir: '自定义目录',
};

class UsageError extends Error {}

function helpText() {
  return `
${bold('cycling-training-coach')} v${VERSION} — 骑行训练教练 Agent Skill 安装器

${bold('用法')}
  npx cycling-training-coach [install] [选项]      安装（默认命令）
  npx cycling-training-coach uninstall [选项]      卸载
  npx cycling-training-coach status [选项]         查看安装状态
  npx cycling-training-coach --help | --version

${bold('选项')}
  -a, --agent <name>     安装目标：claude | agents | all（默认：自动检测）
                           claude → ~/.claude/skills/（Claude Code）
                           agents → ~/.agents/skills/（Codex / Cursor / OpenCode / Cline 等通用的 Agent Skills 目录）
                           也接受 claude-code / codex / cursor / opencode 等别名
  -s, --scope <scope>    user（默认，用户级）或 project（当前项目）
  -p, --project          等价于 --scope project
  -g, --global           等价于 --scope user
      --dir <path>       自定义 skills 根目录（安装到 <path>/${SKILL_NAME}/）
  -f, --force            覆盖已存在且内容不同的安装
      --dry-run          只显示将执行的操作，不写入文件
  -h, --help             显示帮助
  -V, --version          显示版本号

${bold('示例')}
  npx cycling-training-coach                          # 自动检测并安装
  npx cycling-training-coach install --agent claude   # 只装 Claude Code
  npx cycling-training-coach install --agent all      # claude + agents 都装
  npx cycling-training-coach install --project        # 装到当前项目的 .claude / .agents
  npx cycling-training-coach@latest install --force   # 更新到最新版
  npx cycling-training-coach uninstall --agent agents # 卸载
  npx cycling-training-coach status                   # 查看安装位置与版本
`;
}

/* ------------------------------------------------------------------ args */

function splitList(value) {
  return value.split(',').map((s) => s.trim()).filter(Boolean);
}

function parseArgs(argv) {
  const opts = {
    cmd: null,
    agentArgs: [],
    scope: null,
    dir: null,
    force: false,
    dryRun: false,
    help: false,
    version: false,
  };
  const commands = new Set(['install', 'add', 'uninstall', 'remove', 'rm', 'status', 'ls', 'list', 'help']);
  const valueOf = (flag, i) => {
    const v = argv[i];
    if (v === undefined || (v.startsWith('-') && v !== '-')) throw new UsageError(`缺少参数值：${flag}`);
    return v;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-V' || arg === '--version') opts.version = true;
    else if (arg === '-f' || arg === '--force') opts.force = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '-g' || arg === '--global') opts.scope = 'user';
    else if (arg === '-p' || arg === '--project') opts.scope = 'project';
    else if (arg === '-a' || arg === '--agent') opts.agentArgs.push(...splitList(valueOf(arg, ++i)));
    else if (arg.startsWith('--agent=')) opts.agentArgs.push(...splitList(arg.slice('--agent='.length)));
    else if (arg === '-s' || arg === '--scope') opts.scope = valueOf(arg, ++i);
    else if (arg.startsWith('--scope=')) opts.scope = arg.slice('--scope='.length);
    else if (arg === '--dir') opts.dir = valueOf(arg, ++i);
    else if (arg.startsWith('--dir=')) opts.dir = arg.slice('--dir='.length);
    else if (arg === '-y' || arg === '--yes') { /* 兼容脚本写法，无实际作用 */ }
    else if (arg.startsWith('-')) throw new UsageError(`未知选项：${arg}`);
    else if (!opts.cmd) {
      if (!commands.has(arg)) throw new UsageError(`未知命令：${arg}`);
      opts.cmd = arg;
    } else {
      throw new UsageError(`多余的参数：${arg}`);
    }
  }

  if (opts.scope === null) opts.scope = 'user';
  if (opts.scope !== 'user' && opts.scope !== 'project') {
    throw new UsageError(`--scope 只能是 user 或 project（收到：${opts.scope}）`);
  }
  return opts;
}

function normalizeAgents(list) {
  const out = new Set();
  for (const raw of list) {
    const name = raw.trim().toLowerCase();
    if (!name) continue;
    if (name === 'all' || name === '*') {
      out.add('claude');
      out.add('agents');
      continue;
    }
    const mapped = AGENT_ALIASES[name];
    if (!mapped) throw new UsageError(`未知的 --agent 值：${raw}（可选：claude / agents / all）`);
    out.add(mapped);
  }
  return ['claude', 'agents'].filter((k) => out.has(k));
}

/* ----------------------------------------------------------------- paths */

function exists(p) {
  try {
    fs.statSync(p);
    return true;
  } catch {
    return false;
  }
}

function resolveRoots(scope) {
  const home = os.homedir();
  if (scope === 'project') {
    const cwd = process.cwd();
    return {
      claude: path.join(cwd, '.claude', 'skills'),
      agents: path.join(cwd, '.agents', 'skills'),
    };
  }
  const claudeBase = process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude');
  return {
    claude: path.join(claudeBase, 'skills'),
    agents: path.join(home, '.agents', 'skills'),
  };
}

function detectAgents(scope) {
  if (scope === 'project') {
    const cwd = process.cwd();
    const claude = exists(path.join(cwd, '.claude')) || exists(path.join(cwd, 'CLAUDE.md'));
    const agents =
      exists(path.join(cwd, '.agents')) ||
      exists(path.join(cwd, '.codex')) ||
      exists(path.join(cwd, 'AGENTS.md')) ||
      exists(path.join(cwd, '.cursor'));
    if (claude || agents) return ['claude', 'agents'].filter((k) => (k === 'claude' ? claude : agents));
    return ['agents'];
  }
  const home = os.homedir();
  const claudeBase = process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude');
  const claude = exists(claudeBase);
  const agents =
    exists(path.join(home, '.agents')) ||
    exists(path.join(home, '.codex')) ||
    exists(path.join(home, '.cursor')) ||
    exists(path.join(home, '.config', 'opencode')) ||
    exists(path.join(home, '.gemini')) ||
    exists(path.join(home, '.cline')) ||
    exists(path.join(home, '.continue')) ||
    exists(path.join(home, '.windsurf')) ||
    exists(path.join(home, '.codeium'));
  if (claude || agents) return ['claude', 'agents'].filter((k) => (k === 'claude' ? claude : agents));
  return ['agents'];
}

function buildTargets(opts) {
  if (opts.dir) {
    return [{ key: 'dir', dir: path.join(path.resolve(opts.dir), SKILL_NAME) }];
  }
  const roots = resolveRoots(opts.scope);
  const keys = opts.agentArgs.length > 0 ? normalizeAgents(opts.agentArgs) : detectAgents(opts.scope);
  return keys.map((key) => ({ key, dir: path.join(roots[key], SKILL_NAME) }));
}

/* ------------------------------------------------------------- file utils */

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function walkFiles(root, rel, out) {
  const abs = path.join(root, rel);
  let st;
  try {
    st = fs.statSync(abs);
  } catch {
    return;
  }
  if (st.isDirectory()) {
    for (const entry of fs.readdirSync(abs).sort()) {
      if (entry === '.DS_Store') continue;
      walkFiles(root, path.join(rel, entry), out);
    }
  } else if (st.isFile()) {
    out.push(rel.split(path.sep).join('/'));
  }
}

/** 描述一个 skill 目录的内容（相对路径 → sha256） */
function snapshot(root) {
  const files = [];
  for (const rel of SKILL_ENTRIES) walkFiles(root, rel, files);
  const map = new Map();
  for (const rel of files.sort()) {
    map.set(rel, sha256(fs.readFileSync(path.join(root, rel))));
  }
  return map;
}

function sameSnapshot(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

function readMeta(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, META_FILE), 'utf8'));
  } catch {
    return null;
  }
}

function writeSkillDir(dest, srcFiles) {
  const parent = path.dirname(dest);
  fs.mkdirSync(parent, { recursive: true });
  const tmp = path.join(parent, `.${SKILL_NAME}.tmp-${process.pid}-${Date.now()}`);
  try {
    fs.mkdirSync(tmp, { recursive: true });
    for (const rel of srcFiles) {
      const to = path.join(tmp, rel);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(path.join(PKG_ROOT, rel), to);
    }
    fs.writeFileSync(
      path.join(tmp, META_FILE),
      JSON.stringify({ name: SKILL_NAME, version: VERSION, installedAt: new Date().toISOString() }, null, 2) + '\n'
    );
    fs.rmSync(dest, { recursive: true, force: true });
    fs.renameSync(tmp, dest);
  } catch (err) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw err;
  }
}

/* --------------------------------------------------------------- commands */

async function confirm(question) {
  const readline = await import('node:readline/promises');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(question);
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

function loadSource() {
  const snap = snapshot(PKG_ROOT);
  if (!snap.has('SKILL.md')) {
    throw new UsageError('安装包不完整：找不到 SKILL.md');
  }
  return { snap, files: [...snap.keys()] };
}

async function cmdInstall(opts) {
  const { snap: srcSnap, files } = loadSource();
  const targets = buildTargets(opts);
  let exitCode = 0;
  let installedAny = false;

  for (const t of targets) {
    const label = TARGET_LABEL[t.key];
    const dest = t.dir;
    let state;
    if (!exists(dest)) state = 'new';
    else {
      const cur = snapshot(dest);
      state = cur.size === 0 ? 'new' : sameSnapshot(cur, srcSnap) ? 'same' : 'diff';
    }

    if (state === 'same') {
      console.log(`${green('✓')} 已是最新 v${VERSION} → ${dest} ${dim(label)}`);
      continue;
    }

    let action;
    if (state === 'new') action = 'install';
    else if (opts.force) action = 'overwrite';
    else if (opts.dryRun) action = 'blocked';
    else if (process.stdin.isTTY && process.stdout.isTTY) {
      const ok = await confirm(`${yellow('?')} ${dest} 已存在且内容不同，是否覆盖？[y/N] `);
      action = ok ? 'overwrite' : 'skip';
    } else action = 'blocked';

    if (opts.dryRun) {
      if (action === 'blocked') {
        console.log(`${yellow('!')} 将被跳过（已存在且内容不同，需要 --force）：${dest}`);
        exitCode = 1;
      } else {
        console.log(`${dim('·')} ${action === 'overwrite' ? '将覆盖' : '将安装'} v${VERSION} → ${dest} ${dim(label)}`);
      }
      continue;
    }

    if (action === 'skip') continue;
    if (action === 'blocked') {
      console.error(`${red('✗')} 已存在且内容不同：${dest}`);
      console.error(`  使用 ${bold('--force')} 覆盖，或手动备份后重试。`);
      exitCode = 1;
      continue;
    }

    writeSkillDir(dest, files);
    installedAny = true;
    console.log(
      `${green('✓')} ${action === 'overwrite' ? '已更新' : '已安装'} v${VERSION} → ${dest} ${dim(label)}`
    );
  }

  if (!opts.dryRun && installedAny) {
    console.log('');
    console.log('新开一个 Agent 会话即可使用，试试对 Agent 说：');
    console.log(`  ${dim('·')} 帮我排一份 12 周的备赛计划（目标赛事、日期、每周可练时间）`);
    console.log(`  ${dim('·')} 分析我最近的 TSS / CTL / TSB，看看是否过度训练`);
    console.log(`  ${dim('·')} 设计一门 3×20 分钟甜区课程，并排到我的日历`);
  }
  return exitCode;
}

function cmdUninstall(opts) {
  const targets = buildTargets(opts);
  let exitCode = 0;
  for (const t of targets) {
    const dest = t.dir;
    if (!exists(dest)) {
      console.log(`${dim('·')} 未安装：${dest}`);
      continue;
    }
    if (opts.dryRun) {
      console.log(`${dim('·')} 将删除：${dest}`);
      continue;
    }
    try {
      fs.rmSync(dest, { recursive: true, force: true });
      console.log(`${green('✓')} 已卸载：${dest}`);
    } catch (err) {
      console.error(`${red('✗')} 卸载失败：${dest}（${err.message}）`);
      exitCode = 1;
    }
  }
  return exitCode;
}

function cmdStatus(opts) {
  const { snap: srcSnap } = loadSource();
  const targets = buildTargets(opts);
  for (const t of targets) {
    const dest = t.dir;
    if (!exists(dest)) {
      console.log(`${dim('·')} 未安装  ${dest} ${dim(TARGET_LABEL[t.key])}`);
      continue;
    }
    const cur = snapshot(dest);
    const meta = readMeta(dest);
    const ver = meta && meta.version ? `v${meta.version}` : '版本未知';
    if (cur.size === 0) {
      console.log(`${yellow('!')} 目录存在但为空：${dest}`);
    } else if (sameSnapshot(cur, srcSnap)) {
      console.log(`${green('✓')} 已安装 ${ver}（与当前包 v${VERSION} 一致）→ ${dest}`);
    } else {
      const missingSkill = !cur.has('SKILL.md');
      console.log(
        `${yellow('!')} 已安装 ${ver}${missingSkill ? '，但缺少 SKILL.md' : ''}（与当前包 v${VERSION} 不同，可用 install --force 覆盖）→ ${dest}`
      );
    }
  }
  return 0;
}

/* ------------------------------------------------------------------- main */

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof UsageError) {
      console.error(`${red('✗')} ${err.message}`);
      console.error(`运行 ${bold('npx cycling-training-coach --help')} 查看用法。`);
      return 1;
    }
    throw err;
  }

  if (opts.version) {
    console.log(VERSION);
    return 0;
  }
  if (opts.help || opts.cmd === 'help') {
    console.log(helpText());
    return 0;
  }

  const cmd = opts.cmd ?? 'install';
  if (cmd === 'install' || cmd === 'add') return cmdInstall(opts);
  if (cmd === 'uninstall' || cmd === 'remove' || cmd === 'rm') return cmdUninstall(opts);
  return cmdStatus(opts);
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error(`${red('✗')} ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  });
