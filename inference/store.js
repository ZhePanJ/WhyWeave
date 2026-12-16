// 创建时间：2026-12-15
// 创建者：pj
// 作用：持久化每条编码记录的第三方 AI 推断结果，与 Hook 采集目录隔离并限制记录标识防止路径穿越。

const fs = require('node:fs/promises');
const path = require('node:path');

const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

function isValidRecordId(recordId) {
  return typeof recordId === 'string' && RECORD_ID_PATTERN.test(recordId);
}

function getInferenceDirectory(userDataDirectory) {
  return path.join(userDataDirectory, 'inferences', 'v1');
}

function getInferenceFilePath(directory, recordId) {
  if (!isValidRecordId(recordId)) return null;
  return path.join(directory, `${recordId}.json`);
}

// 读取已保存的推断结果；文件不存在或损坏时返回 null，由调用方按未生成处理。
async function readStoredInference(directory, recordId) {
  const filePath = getInferenceFilePath(directory, recordId);
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

// 原子写入推断结果：先写临时文件再重命名，权限限制为仅当前用户可读写。
async function writeStoredInference(directory, recordId, data) {
  const filePath = getInferenceFilePath(directory, recordId);
  if (!filePath) throw new Error('记录标识无效。');
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    await fs.rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

module.exports = {
  isValidRecordId,
  getInferenceDirectory,
  readStoredInference,
  writeStoredInference,
};
