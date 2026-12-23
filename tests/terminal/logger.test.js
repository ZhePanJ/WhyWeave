// 创建时间：2026-12-23
// 创建者：pj
// 作用：验证终端诊断日志初始化与追加写入行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  configureTerminalLogger,
  writeTerminalLog,
  getTerminalLogPath,
} = require('../../terminal/logger');

test('终端日志写入用户数据目录下的 logs/terminal.log', async () => {
  const tempRoot = await fsPromises.mkdtemp(path.join(os.tmpdir(), 'whyweave-terminal-log-'));
  try {
    configureTerminalLogger(tempRoot);
    const logPath = getTerminalLogPath();
    assert.equal(logPath, path.join(tempRoot, 'logs', 'terminal.log'));

    writeTerminalLog('main', 'terminal-spawned', { sessionId: 'session-1234', pid: 42 });
    writeTerminalLog('renderer', 'ui-terminal-ready', { sessionId: 'session-1234' });

    const lines = fs.readFileSync(logPath, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert.equal(lines.length, 2);
    assert.equal(lines[0].source, 'main');
    assert.equal(lines[0].event, 'terminal-spawned');
    assert.equal(lines[0].sessionId, 'session-1234');
    assert.equal(lines[0].pid, 42);
    assert.ok(lines[0].time);
    assert.equal(lines[1].source, 'renderer');
    assert.equal(lines[1].event, 'ui-terminal-ready');
  } finally {
    await fsPromises.rm(tempRoot, { recursive: true, force: true });
  }
});
