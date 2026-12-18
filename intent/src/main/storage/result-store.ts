// 创建时间：2026-12-18
// 创建者：pj
// 作用：在 userData/intent-inferences/v1 中原子读写分支意图结果与最近结果指针。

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

  // 输入作用域 ID，读取 latest 指针中的最近结果；不存在或损坏时返回 null。
  async readLatest(scopeId: string): Promise<WhyWeaveIntent.IntentResult | null> {
    if (!SAFE_KEY_PATTERN.test(scopeId)) return null;
    return this.readResultFile(path.join(this.root, 'latest', `${scopeId}.json`));
  }

  // 输入完整结果对象，原子写入结果文件与 latest 文件并限制权限为 0o600。
  async write(result: WhyWeaveIntent.IntentResult): Promise<void> {
    if (!SAFE_KEY_PATTERN.test(result.scopeId) || !SAFE_KEY_PATTERN.test(result.cacheKey)) {
      throw new Error('结果作用域或缓存键无效。');
    }
    const resultPath = path.join(this.root, 'results', result.scopeId, `${result.cacheKey}.json`);
    const latestPath = path.join(this.root, 'latest', `${result.scopeId}.json`);
    await this.atomicWrite(resultPath, result);
    await this.atomicWrite(latestPath, result);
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
