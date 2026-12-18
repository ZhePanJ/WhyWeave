// 创建时间：2026-12-18
// 创建者：pj
// 作用：在 userData/intent-inferences/v1 中原子读写分支意图结果、历史快照与最近结果指针。

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SAFE_KEY_PATTERN = /^[0-9a-f]{8,64}$/;

export class ResultStore {
  readonly root: string;

  constructor(userDataDirectory: string) {
    this.root = path.join(userDataDirectory, 'intent-inferences', 'v1');
  }

  // 输入作用域 ID 与缓存键，读取对应结果文件；不存在或损坏时返回 null。
  async read(scopeId: string, cacheKey: string): Promise<WhyWeaveIntent.IntentResult | null> {
    if (!SAFE_KEY_PATTERN.test(scopeId) || !SAFE_KEY_PATTERN.test(cacheKey)) return null;
    return this.readResultFile(path.join(this.root, 'results', scopeId, `${cacheKey}.json`));
  }

  // 输入作用域 ID，读取 latest 指针中的最近结果并补齐旧结果的 historyId；不存在或损坏时返回 null。
  async readLatest(scopeId: string): Promise<WhyWeaveIntent.IntentResult | null> {
    if (!SAFE_KEY_PATTERN.test(scopeId)) return null;
    const latest = await this.readResultFile(path.join(this.root, 'latest', `${scopeId}.json`));
    if (!latest) return null;
    return normalizeHistoryId(latest.historyId) ? latest : { ...latest, historyId: deriveHistoryId(latest) };
  }

  // 输入作用域 ID，读取全部历史快照（含尚未迁移的 latest 旧结果），按生成时间倒序返回。
  async list(scopeId: string): Promise<WhyWeaveIntent.IntentResult[]> {
    if (!SAFE_KEY_PATTERN.test(scopeId)) return [];
    const byIdentity = new Map<string, WhyWeaveIntent.IntentResult>();
    const directory = path.join(this.root, 'history', scopeId);
    try {
      const entries = await fs.promises.readdir(directory, { withFileTypes: true });
      const results = await Promise.all(entries
        .filter((entry) => entry.isFile() && /^[0-9a-f]{8,64}\.json$/.test(entry.name))
        .map((entry) => this.readHistoryFile(path.join(directory, entry.name), entry.name.slice(0, -5))));
      for (const result of results) {
        if (result) byIdentity.set(historyIdentity(result), result);
      }
    } catch {
      // 历史目录不存在时继续尝试读取 latest 旧结果。
    }
    const latest = await this.readLatest(scopeId);
    if (latest) {
      const identity = historyIdentity(latest);
      if (!byIdentity.has(identity)) byIdentity.set(identity, latest);
    }
    return [...byIdentity.values()].sort(compareNewestFirst);
  }

  // 输入完整结果对象，保留旧 latest 到历史目录，再原子写入新历史快照、缓存结果与 latest 文件并限制权限为 0o600。
  async write(result: WhyWeaveIntent.IntentResult): Promise<void> {
    if (!SAFE_KEY_PATTERN.test(result.scopeId) || !SAFE_KEY_PATTERN.test(result.cacheKey)) {
      throw new Error('结果作用域或缓存键无效。');
    }
    const historyId = normalizeHistoryId(result.historyId) || deriveHistoryId(result);
    const normalized: WhyWeaveIntent.IntentResult = { ...result, historyId };
    const previous = await this.readLatest(result.scopeId);
    if (previous) await this.preserveLatest(previous);
    const historyPath = path.join(this.root, 'history', result.scopeId, `${historyId}.json`);
    const resultPath = path.join(this.root, 'results', result.scopeId, `${result.cacheKey}.json`);
    const latestPath = path.join(this.root, 'latest', `${result.scopeId}.json`);
    await this.atomicWrite(historyPath, normalized);
    await this.atomicWrite(resultPath, normalized);
    await this.atomicWrite(latestPath, normalized);
  }

  // 输入旧 latest 结果，若其历史文件尚不存在则以稳定 historyId 复制一份，避免覆盖后丢失旧结果。
  private async preserveLatest(result: WhyWeaveIntent.IntentResult): Promise<void> {
    const historyId = normalizeHistoryId(result.historyId) || deriveHistoryId(result);
    const historyPath = path.join(this.root, 'history', result.scopeId, `${historyId}.json`);
    try {
      await fs.promises.access(historyPath, fs.constants.F_OK);
      return;
    } catch {
      // 历史文件不存在时补写。
    }
    const normalized: WhyWeaveIntent.IntentResult = { ...result, historyId };
    await this.atomicWrite(historyPath, normalized);
  }

  // 输入文件路径与结果对象，写入临时文件后 rename 原子替换并设置文件权限。
  private async atomicWrite(filePath: string, result: WhyWeaveIntent.IntentResult): Promise<void> {
    const directory = path.dirname(filePath);
    await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
    const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(temp, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
    await fs.promises.chmod(temp, 0o600);
    await fs.promises.rename(temp, filePath);
  }

  // 输入历史文件路径与文件名中的 historyId，读取结果并在缺失 historyId 时回填文件名标识。
  private async readHistoryFile(filePath: string, fallbackHistoryId: string): Promise<WhyWeaveIntent.IntentResult | null> {
    const result = await this.readResultFile(filePath);
    if (!result) return null;
    return normalizeHistoryId(result.historyId) ? result : { ...result, historyId: fallbackHistoryId };
  }

  // 输入结果文件路径，读取并解析 JSON；文件不存在或格式非法时返回 null。
  private async readResultFile(filePath: string): Promise<WhyWeaveIntent.IntentResult | null> {
    try {
      const raw = await fs.promises.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as WhyWeaveIntent.IntentResult;
      if (!parsed || parsed.resultVersion !== 2 || !Array.isArray(parsed.decisions)) return null;
      return parsed;
    } catch {
      return null;
    }
  }
}

// 输入可选历史 ID，合法十六进制标识原样返回，否则返回空字符串。
function normalizeHistoryId(value: unknown): string {
  return typeof value === 'string' && SAFE_KEY_PATTERN.test(value) ? value : '';
}

// 输入缺少 historyId 的旧结果，派生稳定的十六进制历史标识，便于迁移和去重。
function deriveHistoryId(result: WhyWeaveIntent.IntentResult): string {
  return createHash('sha256')
    .update(`${result.scopeId}\n${result.cacheKey}\n${result.generatedAt}`)
    .digest('hex')
    .slice(0, 24);
}

// 输入结果对象，返回用于去重的历史标识或缓存键与时间组合。
function historyIdentity(result: WhyWeaveIntent.IntentResult): string {
  return normalizeHistoryId(result.historyId) || `${result.cacheKey}:${result.generatedAt}`;
}

// 输入两条结果，按生成时间倒序比较，时间相同或非法时以 historyId 倒序作为稳定次序。
function compareNewestFirst(a: WhyWeaveIntent.IntentResult, b: WhyWeaveIntent.IntentResult): number {
  const aTime = Date.parse(a.generatedAt);
  const bTime = Date.parse(b.generatedAt);
  const aValid = Number.isFinite(aTime);
  const bValid = Number.isFinite(bTime);
  if (aValid && bValid && aTime !== bTime) return bTime - aTime;
  if (aValid !== bValid) return aValid ? -1 : 1;
  return (b.historyId || '').localeCompare(a.historyId || '');
}
