// 创建时间：2026-12-15
// 创建者：pj
// 作用：持久化编码记录的已查看状态，用于计算变更理解待查看角标与列表状态筛选。

const fs = require('node:fs/promises');
const path = require('node:path');

const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

function isValidRecordId(recordId) {
  return typeof recordId === 'string' && RECORD_ID_PATTERN.test(recordId);
}

function getViewsDirectory(userDataDirectory) {
  return path.join(userDataDirectory, 'views', 'v1');
}

function getViewFilePath(directory, recordId) {
  if (!isValidRecordId(recordId)) return null;
  return path.join(directory, `${recordId}.json`);
}

// 读取单条记录的查看状态；文件不存在、损坏或字段非法时返回 null。
async function readRecordView(directory, recordId) {
  const filePath = getViewFilePath(directory, recordId);
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
    if (!parsed || parsed.record_id !== recordId || typeof parsed.viewed_at !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// 扫描查看状态目录并返回 recordId 到查看记录的映射；目录不存在时返回空 Map。
async function listRecordViews(userDataDirectory) {
  const directory = getViewsDirectory(userDataDirectory);
  const views = new Map();
  let names;
  try {
    names = await fs.readdir(directory);
  } catch (error) {
    if (error.code === 'ENOENT') return views;
    throw error;
  }
  for (const name of names) {
    if (!name.endsWith('.json')) continue;
    const recordId = name.slice(0, -'.json'.length);
    const view = await readRecordView(directory, recordId);
    if (view) views.set(recordId, view);
  }
  return views;
}

// 标记记录为已查看：已查看时保持原查看时间，未查看时以原子方式创建仅当前用户可读写的文件。
async function markRecordViewed(userDataDirectory, recordId) {
  if (!isValidRecordId(recordId)) {
    return { ok: false, message: '记录标识无效。' };
  }
  const directory = getViewsDirectory(userDataDirectory);
  const existing = await readRecordView(directory, recordId);
  if (existing) {
    return { ok: true, view: existing };
  }
  const view = {
    schema_version: 1,
    record_id: recordId,
    viewed_at: new Date().toISOString(),
  };
  const filePath = getViewFilePath(directory, recordId);
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    await fs.writeFile(temporaryPath, `${JSON.stringify(view, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    return { ok: false, message: `保存查看状态失败：${error.message}` };
  }
  return { ok: true, view };
}

module.exports = {
  isValidRecordId,
  getViewsDirectory,
  listRecordViews,
  markRecordViewed,
};
