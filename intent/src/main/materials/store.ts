// 创建时间：2026-12-18
// 创建者：pj
// 作用：管理项目空间隔离的 Markdown 项目资料存储、上传、列表、读取与删除。

import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface MaterialRecord {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  contentHash: string;
}

interface MaterialIndex {
  version: 1;
  items: MaterialRecord[];
}

const MAX_MATERIAL_BYTES = 5 * 1024 * 1024;

export class MaterialsStore {
  readonly root: string;

  constructor(userDataDirectory: string, spaceId: string) {
    const spaceKey = createHash('sha256').update(spaceId).digest('hex').slice(0, 24);
    this.root = path.join(userDataDirectory, 'intent-materials', 'v1', spaceKey);
  }

  // 输入上传文件路径列表，校验扩展名与大小后复制保存并原子更新索引；返回更新后的资料列表。
  async uploadFiles(filePaths: string[]): Promise<MaterialRecord[]> {
    await fs.promises.mkdir(this.root, { recursive: true, mode: 0o700 });
    const index = await this.readIndex();
    for (const filePath of filePaths) {
      if (typeof filePath !== 'string' || !filePath) continue;
      const originalName = path.basename(filePath);
      if (path.extname(originalName).toLowerCase() !== '.md') {
        throw new Error(`仅支持上传 .md 文件：${originalName}`);
      }
      const stat = await fs.promises.stat(filePath);
      if (!stat.isFile()) throw new Error(`不是有效文件：${originalName}`);
      if (stat.size > MAX_MATERIAL_BYTES) throw new Error(`文件超过 5MB 限制：${originalName}`);
      const content = await fs.promises.readFile(filePath);
      const contentHash = createHash('sha256').update(content).digest('hex');
      const existing = index.items.find((item) => item.name === originalName);
      if (existing) {
        await fs.promises.rm(path.join(this.root, `${existing.id}.md`), { force: true });
        index.items = index.items.filter((item) => item.id !== existing.id);
      }
      const id = createHash('sha256')
        .update(`${originalName}\n${contentHash}\n${randomUUID()}`)
        .digest('hex')
        .slice(0, 20);
      const target = path.join(this.root, `${id}.md`);
      const temp = `${target}.${process.pid}.tmp`;
      await fs.promises.writeFile(temp, content, { mode: 0o600 });
      await fs.promises.rename(temp, target);
      index.items.push({
        id,
        name: originalName,
        size: content.length,
        uploadedAt: new Date().toISOString(),
        contentHash,
      });
    }
    await this.writeIndex(index);
    return index.items;
  }

  // 输入原始 Markdown 内容与文件名，供测试或内部调用保存资料；返回保存后的记录。
  async saveContent(name: string, content: Buffer | string): Promise<MaterialRecord> {
    await fs.promises.mkdir(this.root, { recursive: true, mode: 0o700 });
    const cleanName = path.basename(name);
    if (path.extname(cleanName).toLowerCase() !== '.md') throw new Error('仅支持保存 .md 文件。');
    const data = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    if (data.length > MAX_MATERIAL_BYTES) throw new Error('文件超过 5MB 限制。');
    const index = await this.readIndex();
    const existing = index.items.find((item) => item.name === cleanName);
    if (existing) {
      await fs.promises.rm(path.join(this.root, `${existing.id}.md`), { force: true });
      index.items = index.items.filter((item) => item.id !== existing.id);
    }
    const contentHash = createHash('sha256').update(data).digest('hex');
    const id = createHash('sha256').update(`${cleanName}\n${contentHash}\n${randomUUID()}`).digest('hex').slice(0, 20);
    const target = path.join(this.root, `${id}.md`);
    const temp = `${target}.${process.pid}.tmp`;
    await fs.promises.writeFile(temp, data, { mode: 0o600 });
    await fs.promises.rename(temp, target);
    const record: MaterialRecord = { id, name: cleanName, size: data.length, uploadedAt: new Date().toISOString(), contentHash };
    index.items.push(record);
    await this.writeIndex(index);
    return record;
  }

  // 读取当前项目空间的资料索引；目录不存在或索引损坏时返回空列表。
  async list(): Promise<MaterialRecord[]> {
    const index = await this.readIndex();
    return index.items.slice().sort((a, b) => a.name.localeCompare(b.name));
  }

  // 输入资料 ID，读取对应 Markdown 内容与记录；不存在时返回 null。
  async read(id: string): Promise<{ record: MaterialRecord; content: string } | null> {
    if (!/^[0-9a-f]{20}$/.test(id)) return null;
    const index = await this.readIndex();
    const record = index.items.find((item) => item.id === id);
    if (!record) return null;
    try {
      const content = await fs.promises.readFile(path.join(this.root, `${id}.md`), 'utf8');
      return { record, content };
    } catch {
      return null;
    }
  }

  // 输入资料 ID，删除文件与索引记录；返回删除后是否仍存在（false 表示已删除）。
  async delete(id: string): Promise<boolean> {
    if (!/^[0-9a-f]{20}$/.test(id)) return false;
    const index = await this.readIndex();
    const exists = index.items.some((item) => item.id === id);
    if (!exists) return false;
    index.items = index.items.filter((item) => item.id !== id);
    await fs.promises.rm(path.join(this.root, `${id}.md`), { force: true });
    await this.writeIndex(index);
    return true;
  }

  // 读取索引文件并校验结构，非法时降级为空索引。
  private async readIndex(): Promise<MaterialIndex> {
    try {
      const raw = await fs.promises.readFile(path.join(this.root, 'index.json'), 'utf8');
      const parsed = JSON.parse(raw) as MaterialIndex;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.items)) {
        return { version: 1, items: parsed.items.filter((item) => item && /^[0-9a-f]{20}$/.test(item.id)) };
      }
    } catch {
      // 首次使用或索引损坏时返回空索引。
    }
    return { version: 1, items: [] };
  }

  // 输入索引对象，通过临时文件与 rename 原子写入，权限限制为仅当前用户可读写。
  private async writeIndex(index: MaterialIndex): Promise<void> {
    await fs.promises.mkdir(this.root, { recursive: true, mode: 0o700 });
    const target = path.join(this.root, 'index.json');
    const temp = `${target}.${process.pid}.tmp`;
    await fs.promises.writeFile(temp, `${JSON.stringify(index, null, 2)}\n`, { mode: 0o600 });
    await fs.promises.rename(temp, target);
  }
}
