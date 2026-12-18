// 创建时间：2026-12-18
// 创建者：pj
// 作用：为分支意图推断测试提供临时 Git 仓库、事件 fixture 与通用文件工具。

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function makeTempDir(prefix = 'whyweave-intent-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim();
}

function createRepo(dir, branch = 'main') {
  fs.mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', branch]);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'user.name', 'Test User']);
  return dir;
}

function writeFile(dir, relativePath, content) {
  const absolute = path.join(dir, relativePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content, 'utf8');
  return absolute;
}

function commitAll(dir, message) {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', message]);
  return git(dir, ['rev-parse', 'HEAD']);
}

function writeEvent(eventsDirectory, event) {
  fs.mkdirSync(eventsDirectory, { recursive: true });
  const target = path.join(eventsDirectory, `${event.event_id}.json`);
  fs.writeFileSync(target, `${JSON.stringify(event, null, 2)}\n`, 'utf8');
  return target;
}

function makeEvent(overrides = {}) {
  return {
    schema_version: 2,
    event_id: overrides.event_id || 'evt-1',
    idempotency_key: `key-${overrides.event_id || '1'}`,
    captured_at: overrides.captured_at || '2026-12-18T10:00:00.000Z',
    source: {
      client: overrides.client || 'codex',
      client_version: '1.0.0',
      adapter_version: 1,
      hook_event: overrides.hook_event || 'UserPromptSubmit',
    },
    project_id: null,
    session: {
      session_id: overrides.session_id === undefined ? 'session-1' : overrides.session_id,
      turn_id: overrides.turn_id === undefined ? 'turn-1' : overrides.turn_id,
    },
    workspace: {
      cwd: overrides.cwd || null,
      directories: [],
      repositories: overrides.repositories || [],
    },
    payload: {
      session_start_reason: null,
      user_prompt: overrides.user_prompt === undefined ? null : overrides.user_prompt,
      last_assistant_message: overrides.last_assistant_message === undefined ? null : overrides.last_assistant_message,
    },
    snapshot_refs: [],
    capture_state: { status: 'complete', reason: null },
    warnings: [],
  };
}

module.exports = { makeTempDir, git, createRepo, writeFile, commitAll, writeEvent, makeEvent };
