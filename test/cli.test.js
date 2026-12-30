import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CLI = path.join(ROOT, 'bin', 'cli.js');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function mkTmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ctc-test-'));
}

/** 在隔离的 HOME 中运行 CLI，避免污染真实环境 */
function run(args, { home, cwd } = {}) {
  const env = { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: '1' };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.CODEX_HOME;
  const res = spawnSync(process.execPath, [CLI, ...args], {
    cwd: cwd ?? home,
    env,
    encoding: 'utf8',
  });
  return { code: res.status, out: res.stdout + res.stderr };
}

const SKILL_BASENAME = 'cycling-training-coach';

test('--help 与 --version', () => {
  const home = mkTmp();
  const help = run(['--help'], { home });
  assert.equal(help.code, 0);
  assert.match(help.out, /cycling-training-coach/);
  assert.match(help.out, /--agent/);

  const ver = run(['--version'], { home });
  assert.equal(ver.code, 0);
  assert.equal(ver.out.trim(), PKG.version);
});

test('install --agent agents 安装到 ~/.agents/skills 且文件完整', () => {
  const home = mkTmp();
  const res = run(['install', '--agent', 'agents'], { home });
  assert.equal(res.code, 0, res.out);

  const dest = path.join(home, '.agents', 'skills', SKILL_BASENAME);
  assert.ok(fs.existsSync(path.join(dest, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(dest, 'references', '06-quickref.md')));
  assert.ok(fs.existsSync(path.join(dest, 'scripts', 'training_math.py')));

  const meta = JSON.parse(fs.readFileSync(path.join(dest, '.cycling-training-coach.json'), 'utf8'));
  assert.equal(meta.name, SKILL_BASENAME);
  assert.equal(meta.version, PKG.version);

  // 没有装到 claude 目录
  assert.equal(fs.existsSync(path.join(home, '.claude', 'skills', SKILL_BASENAME)), false);
});

test('重复安装是幂等的（已是最新），内容被修改后需要 --force 才会覆盖', () => {
  const home = mkTmp();
  assert.equal(run(['install', '--agent', 'agents'], { home }).code, 0);

  const again = run(['install', '--agent', 'agents'], { home });
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /已是最新/);

  const dest = path.join(home, '.agents', 'skills', SKILL_BASENAME);
  fs.appendFileSync(path.join(dest, 'SKILL.md'), '\nlocal edit\n');

  const blocked = run(['install', '--agent', 'agents'], { home });
  assert.equal(blocked.code, 1);
  assert.match(blocked.out, /--force/);

  const forced = run(['install', '--agent', 'agents', '--force'], { home });
  assert.equal(forced.code, 0, forced.out);
  assert.equal(
    fs.readFileSync(path.join(dest, 'SKILL.md'), 'utf8'),
    fs.readFileSync(path.join(ROOT, 'SKILL.md'), 'utf8')
  );
});

test('status 与 uninstall', () => {
  const home = mkTmp();
  const empty = run(['status', '--agent', 'agents'], { home });
  assert.equal(empty.code, 0);
  assert.match(empty.out, /未安装/);

  assert.equal(run(['install', '--agent', 'agents'], { home }).code, 0);

  const st = run(['status', '--agent', 'agents'], { home });
  assert.equal(st.code, 0);
  assert.match(st.out, /已安装/);
  assert.match(st.out, new RegExp(PKG.version.replace(/\./g, '\\.')));

  const un = run(['uninstall', '--agent', 'agents'], { home });
  assert.equal(un.code, 0, un.out);
  assert.equal(fs.existsSync(path.join(home, '.agents', 'skills', SKILL_BASENAME)), false);

  const un2 = run(['uninstall', '--agent', 'agents'], { home });
  assert.equal(un2.code, 0);
  assert.match(un2.out, /未安装/);
});

test('自动检测：只有 ~/.claude 时安装到 claude 目录', () => {
  const home = mkTmp();
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  const res = run(['install'], { home });
  assert.equal(res.code, 0, res.out);
  assert.ok(fs.existsSync(path.join(home, '.claude', 'skills', SKILL_BASENAME, 'SKILL.md')));
  assert.equal(fs.existsSync(path.join(home, '.agents', 'skills', SKILL_BASENAME)), false);
});

test('自动检测：检测到 ~/.codex 时安装到通用 ~/.agents/skills', () => {
  const home = mkTmp();
  fs.mkdirSync(path.join(home, '.codex'), { recursive: true });
  const res = run(['install'], { home });
  assert.equal(res.code, 0, res.out);
  assert.ok(fs.existsSync(path.join(home, '.agents', 'skills', SKILL_BASENAME, 'SKILL.md')));
});

test('--project 安装到当前项目的 .claude / .agents 目录', () => {
  const home = mkTmp();
  const proj = mkTmp();
  const res = run(['install', '--project', '--agent', 'all'], { home, cwd: proj });
  assert.equal(res.code, 0, res.out);
  assert.ok(fs.existsSync(path.join(proj, '.claude', 'skills', SKILL_BASENAME, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(proj, '.agents', 'skills', SKILL_BASENAME, 'SKILL.md')));
  assert.equal(fs.existsSync(path.join(home, '.claude')), false);
  assert.equal(fs.existsSync(path.join(home, '.agents')), false);
});

test('--dry-run 不写入文件', () => {
  const home = mkTmp();
  const res = run(['install', '--agent', 'claude', '--dry-run'], { home });
  assert.equal(res.code, 0, res.out);
  assert.match(res.out, /将安装/);
  assert.equal(fs.existsSync(path.join(home, '.claude')), false);
});

test('--dir 安装到自定义目录', () => {
  const home = mkTmp();
  const custom = mkTmp();
  const res = run(['install', '--dir', custom], { home });
  assert.equal(res.code, 0, res.out);
  assert.ok(fs.existsSync(path.join(custom, SKILL_BASENAME, 'SKILL.md')));
});

test('非法参数返回非零退出码', () => {
  const home = mkTmp();
  assert.equal(run(['install', '--agent', 'nope'], { home }).code, 1);
  assert.equal(run(['nope'], { home }).code, 1);
  assert.equal(run(['install', '--scope', 'nope'], { home }).code, 1);
  assert.equal(run(['install', '--agent'], { home }).code, 1);
});
