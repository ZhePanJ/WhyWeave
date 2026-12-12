import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Client, KnownHookEvent } from './types';

const MANAGED_MARKER = '--whyweave-managed-by=whyweave-hook-v1';
const EVENTS: KnownHookEvent[] = ['SessionStart', 'UserPromptSubmit', 'Stop'];

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function shellQuote(value: string): string {
  if (process.platform === 'win32') {
    return `"${value.replaceAll('"', '\\"')}"`;
  }
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function commandArguments(client: Client, captureDirectory: string): string[] {
  return ['--client', client, '--capture-dir', captureDirectory, MANAGED_MARKER];
}

function createManagedEntry(client: Client, hookPath: string, captureDirectory: string): JsonObject {
  const args = commandArguments(client, captureDirectory);
  if (client === 'codex') {
    const command = [hookPath, ...args].map(shellQuote).join(' ');
    return { type: 'command', command, timeout: 60 };
  }
  return {
    type: 'command',
    command: hookPath,
    args,
    timeout: 60,
  };
}

function isManagedEntry(client: Client, value: unknown): boolean {
  if (!isObject(value) || value.type !== 'command') return false;
  if (client === 'codex') return typeof value.command === 'string' && value.command.includes(MANAGED_MARKER);
  return Array.isArray(value.args) && value.args.includes(MANAGED_MARKER);
}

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

  for (const groupValue of groups) {
    if (!isObject(groupValue) || !Array.isArray(groupValue.hooks)) {
      nextGroups.push(groupValue);
      continue;
    }
    const nextHooks: unknown[] = [];
    for (const hookValue of groupValue.hooks) {
      if (!isManagedEntry(client, hookValue)) {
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
  const relative = client === 'codex'
    ? path.join('.codex', 'hooks.json')
    : path.join('.qoder', 'settings.local.json');
  return path.join(projectDirectory, relative);
}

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

async function updateConfig(
  client: Client,
  projectDirectory: string,
  configPathArgument: string | undefined,
  operation: 'install' | 'uninstall',
  hookPath?: string,
  captureDirectory?: string,
): Promise<{ configPath: string; changed: boolean }> {
  const configPath = configPathArgument
    ? path.resolve(projectDirectory, configPathArgument)
    : defaultConfigPath(client, projectDirectory);
  const { config, mode } = await readConfig(configPath);
  const hooksValue = config.hooks;
  if (hooksValue !== undefined && !isObject(hooksValue)) throw new Error('hooks_configuration_not_object');
  const hooks = isObject(hooksValue) ? { ...hooksValue } : {};
  const entry = operation === 'install'
    ? createManagedEntry(client, hookPath!, captureDirectory!)
    : {};
  let changed = false;

  for (const eventName of EVENTS) {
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
