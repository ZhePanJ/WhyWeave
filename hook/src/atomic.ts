import { createHash } from 'node:crypto';
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    const keys = Object.keys(object).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export async function writeBufferAtomic(filePath: string, data: Buffer, mode = 0o600): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
  try {
    await writeFile(temporaryPath, data, { flag: 'wx', mode });
    await rename(temporaryPath, filePath);
  } catch (error) {
    await rm(temporaryPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

export async function writeJsonAtomic(filePath: string, value: unknown, mode = 0o600): Promise<void> {
  const data = `${JSON.stringify(value, null, 2)}\n`;
  await writeBufferAtomic(filePath, Buffer.from(data, 'utf8'), mode);
}

export async function acquireDirectoryLock(lockPath: string, timeoutMs = 5000): Promise<() => Promise<void>> {
  await mkdir(path.dirname(lockPath), { recursive: true });
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      await mkdir(lockPath);
      try {
        const ownerPath = path.join(lockPath, 'owner');
        const handle = await open(ownerPath, 'wx', 0o600);
        await handle.writeFile(`${process.pid}\n${Date.now()}\n`);
        await handle.close();
      } catch (error) {
        await rm(lockPath, { recursive: true, force: true });
        throw error;
      }
      return async () => rm(lockPath, { recursive: true, force: true });
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      try {
        const owner = (await readFile(path.join(lockPath, 'owner'), 'utf8')).split('\n');
        const processId = Number(owner[0]);
        let processIsAlive = Number.isInteger(processId) && processId > 0;
        if (processIsAlive) {
          try {
            process.kill(processId, 0);
          } catch (processError) {
            processIsAlive = (processError as NodeJS.ErrnoException).code === 'EPERM';
          }
        }
        const lockAgeMs = Date.now() - (await stat(lockPath)).mtimeMs;
        const hasProcessId = Number.isInteger(processId) && processId > 0;
        if ((hasProcessId && !processIsAlive) || lockAgeMs > 10 * 60 * 1000) {
          await rm(lockPath, { recursive: true, force: true });
          continue;
        }
      } catch {
        // Another process may be creating the owner file; retry until it appears or times out.
      }
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
  }
  throw new Error('idempotency_lock_timeout');
}
