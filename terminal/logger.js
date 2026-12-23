// 创建时间：2026-12-23
// 创建者：pj
// 作用：将终端与快捷命令的诊断日志追加写入用户数据目录下的日志文件，便于排查 Windows 卡住等时序问题。

const fs = require('node:fs');
const path = require('node:path');

const TERMINAL_LOG_DIRECTORY = 'logs';
const TERMINAL_LOG_FILE = 'terminal.log';
const MAX_LOG_BYTES = 2 * 1024 * 1024;

let terminalLogPath = null;

// 初始化终端日志路径并创建日志目录；目录无效或创建失败时禁用日志而不影响终端功能。
// 输入：userDataDirectory 应用用户数据目录；输出：无。
function configureTerminalLogger(userDataDirectory) {
  if (typeof userDataDirectory !== 'string' || !userDataDirectory.trim()) {
    terminalLogPath = null;
    return;
  }
  const logDirectory = path.join(userDataDirectory, TERMINAL_LOG_DIRECTORY);
  try {
    fs.mkdirSync(logDirectory, { recursive: true });
    terminalLogPath = path.join(logDirectory, TERMINAL_LOG_FILE);
  } catch {
    terminalLogPath = null;
  }
}

// 日志超过上限时滚动为 .1 备份文件，避免长期运行持续膨胀。
// 输入：无；输出：无。
function rotateTerminalLogIfNeeded() {
  try {
    if (fs.statSync(terminalLogPath).size < MAX_LOG_BYTES) return;
    const backupPath = `${terminalLogPath}.1`;
    fs.rmSync(backupPath, { force: true });
    fs.renameSync(terminalLogPath, backupPath);
  } catch {
    // 文件不存在或暂时无法滚动时直接追加。
  }
}

// 追加写入一条带时间戳与来源的 JSON 诊断日志，写入失败时静默忽略。
// 输入：source 来源标识（main/renderer）、event 事件名、details 附加信息对象；输出：无。
function writeTerminalLog(source, event, details = {}) {
  if (!terminalLogPath) return;
  try {
    rotateTerminalLogIfNeeded();
    const entry = {
      time: new Date().toISOString(),
      source: typeof source === 'string' ? source : 'main',
      event: typeof event === 'string' ? event : String(event),
      ...(details && typeof details === 'object' && !Array.isArray(details) ? details : {}),
    };
    fs.appendFileSync(terminalLogPath, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch {
    // 日志写入失败不影响终端功能。
  }
}

// 返回当前日志文件路径，未初始化时为 null。
// 输入：无；输出：字符串路径或 null。
function getTerminalLogPath() {
  return terminalLogPath;
}

module.exports = {
  configureTerminalLogger,
  writeTerminalLog,
  getTerminalLogPath,
};
