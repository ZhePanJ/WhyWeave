import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getClientAdapter } from './clients';
import type { Client } from './types';

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// 在单个事件的 hook 分组中替换或删除受管条目，输入为分组数组、客户端、新条目和是否卸载，
// 返回更新后的分组数组以及是否发生变更，并保留非受管条目。
function installIntoGroups(
  groups: unknown[],
  client: Client,
  entry: JsonObject,
  remove: boolean,
): { groups: unknown[]; changed: boolean } {
  let changed = false;
  let found = false;
  let replacementWritten = false;
  const nextGroups: unknown[] = [];
  const adapter = getClientAdapter(client);

  for (const groupValue of groups) {
    if (!isObject(groupValue) || !Array.isArray(groupValue.hooks)) {
      nextGroups.push(groupValue);
      continue;
    }
    const nextHooks: unknown[] = [];
    for (const hookValue of groupValue.hooks) {
      if (!adapter.isManagedHookEntry(hookValue)) {
        nextHooks.push(hookValue);
        continue;
      }
      found = true;
      changed = true;
      if (!remove && !replacementWritten) {
        nextHooks.push(entry);
        replacementWritten = true;
      }
    }
    if (nextHooks.length > 0 || groupValue.hooks.length === 0) {
      nextGroups.push({ ...groupValue, hooks: nextHooks });
    }
  }

  if (!remove && !found) {
    nextGroups.push({ hooks: [entry] });
    changed = true;
  }
  return { groups: nextGroups, changed };
}

function defaultConfigPath(client: Client, projectDirectory: string): string {
  return getClientAdapter(client).defaultConfigPath(projectDirectory);
}

// 读取现有配置文件并校验根对象，输入为配置路径，
// 返回解析后的配置对象与文件权限；文件不存在时返回空配置与 0600 权限。
async function readConfig(configPath: string): Promise<{ config: JsonObject; mode: number }> {
  try {
    const [contents, metadata] = await Promise.all([readFile(configPath, 'utf8'), stat(configPath)]);
    let config: unknown;
    try {
      config = JSON.parse(contents) as unknown;
    } catch {
      throw new Error('configuration_json_invalid');
    }
    if (!isObject(config)) throw new Error('configuration_root_not_object');
    return { config, mode: metadata.mode & 0o777 };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { config: {}, mode: 0o600 };
    throw error;
  }
}

async function writeConfigAtomic(configPath: string, config: JsonObject, mode: number): Promise<void> {
  await mkdir(path.dirname(configPath), { recursive: true });
  const tempPath = `${configPath}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(tempPath, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx', mode });
    await rename(tempPath, configPath);
  } catch (error) {
    await rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

// 读取并原子更新指定客户端的 Hook 配置，输入为客户端、项目目录、可选配置路径、安装/卸载动作，
// 以及安装时的 Hook 可执行路径与采集目录，返回实际配置路径以及是否发生修改。
async function updateConfig(
  client: Client,
  projectDirectory: string,
  configPathArgument: string | undefined,
  operation: 'install' | 'uninstall',
  hookPath?: string,
  captureDirectory?: string,
): Promise<{ configPath: string; changed: boolean }> {
  const adapter = getClientAdapter(client);
  const configPath = configPathArgument
    ? path.resolve(projectDirectory, configPathArgument)
    : defaultConfigPath(client, projectDirectory);
  const { config, mode } = await readConfig(configPath);
  const hooksValue = config.hooks;
  if (hooksValue !== undefined && !isObject(hooksValue)) throw new Error('hooks_configuration_not_object');
  const hooks = isObject(hooksValue) ? { ...hooksValue } : {};
  const entry = operation === 'install'
    ? adapter.createHookEntry(hookPath!, captureDirectory!)
    : {};
  let changed = false;

  for (const eventName of adapter.configEvents) {
    const currentGroups = hooks[eventName];
    if (currentGroups !== undefined && !Array.isArray(currentGroups)) {
      throw new Error(`invalid_${eventName}_hook_groups`);
    }
    const update = installIntoGroups(Array.isArray(currentGroups) ? currentGroups : [], client, entry, operation === 'uninstall');
    if (update.changed) changed = true;
    if (update.groups.length > 0) hooks[eventName] = update.groups;
    else if (currentGroups !== undefined) delete hooks[eventName];
  }

  if (changed) {
    config.hooks = hooks;
    await writeConfigAtomic(configPath, config, mode);
  }
  return { configPath, changed };
}

export async function installHooks(
  client: Client,
  projectDirectoryArgument: string,
  configPathArgument: string | undefined,
  hookPathArgument: string,
  captureDirectoryArgument: string,
): Promise<{ configPath: string; changed: boolean }> {
  const projectDirectory = path.resolve(projectDirectoryArgument);
  const hookPath = path.resolve(hookPathArgument);
  const captureDirectory = path.resolve(captureDirectoryArgument);
  return updateConfig(client, projectDirectory, configPathArgument, 'install', hookPath, captureDirectory);
}

export async function uninstallHooks(
  client: Client,
  projectDirectoryArgument: string,
  configPathArgument: string | undefined,
): Promise<{ configPath: string; changed: boolean }> {
  return updateConfig(client, path.resolve(projectDirectoryArgument), configPathArgument, 'uninstall');
}

export function defaultHookConfigPath(client: Client, projectDirectory: string): string {
  return defaultConfigPath(client, path.resolve(projectDirectory));
}
