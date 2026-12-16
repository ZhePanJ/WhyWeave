// 创建时间：2026-12-15
// 创建者：pj
// 作用：持久化开发者对编码记录作者说明的确认状态，与 Hook 采集目录隔离并限制记录标识防止路径穿越。

const fs = require('node:fs/promises');
const path = require('node:path');

const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

function isValidRecordId(recordId) {
  return typeof recordId === 'string' && RECORD_ID_PATTERN.test(recordId);
}

function getConfirmationsDirectory(userDataDirectory) {
  return path.join(userDataDirectory, 'confirmations', 'v1');
}

function getConfirmationFilePath(directory, recordId) {
  if (!isValidRecordId(recordId)) return null;
  return path.join(directory, `${recordId}.json`);
}

// 读取单条记录的确认状态；文件不存在、损坏或字段非法时返回 null。
async function readRecordConfirmation(directory, recordId) {
  const filePath = getConfirmationFilePath(directory, recordId);
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
    if (!parsed || parsed.record_id !== recordId || typeof parsed.confirmed_at !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// 扫描确认目录并返回 recordId 到确认记录的映射；目录不存在时返回空 Map。
async function listRecordConfirmations(userDataDirectory) {
  const directory = getConfirmationsDirectory(userDataDirectory);
  const confirmations = new Map();
  let names;
  try {
    names = await fs.readdir(directory);
  } catch (error) {
    if (error.code === 'ENOENT') return confirmations;
    throw error;
  }
  for (const name of names) {
    if (!name.endsWith('.json')) continue;
    const recordId = name.slice(0, -'.json'.length);
    const confirmation = await readRecordConfirmation(directory, recordId);
    if (confirmation) confirmations.set(recordId, confirmation);
  }
  return confirmations;
}

// 写入确认状态：已确认时保持原确认时间，未确认时以原子方式创建仅当前用户可读写的文件。
async function confirmRecord(userDataDirectory, recordId) {
  if (!isValidRecordId(recordId)) {
    return { ok: false, message: '记录标识无效。' };
  }
  const directory = getConfirmationsDirectory(userDataDirectory);
  const existing = await readRecordConfirmation(directory, recordId);
  if (existing) {
    return { ok: true, confirmation: existing };
  }
  const confirmation = {
    schema_version: 1,
    record_id: recordId,
    confirmed_at: new Date().toISOString(),
  };
  const filePath = getConfirmationFilePath(directory, recordId);
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    await fs.writeFile(temporaryPath, `${JSON.stringify(confirmation, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    return { ok: false, message: `保存确认状态失败：${error.message}` };
  }
  return { ok: true, confirmation };
}

module.exports = {
  isValidRecordId,
  getConfirmationsDirectory,
  listRecordConfirmations,
  confirmRecord,
};
