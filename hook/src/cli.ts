#!/usr/bin/env node

import path from 'node:path';
import { getClientAdapter, isClientId, listClientIds } from './clients';
import { writeDiagnostic } from './diagnostics';
import type { DiagnosticInput } from './diagnostics';
import { installHooks, uninstallHooks } from './install';
import { captureEvent, readHookInput, safeInputError } from './store';
import type { Client } from './types';

interface Arguments {
  command: 'run' | 'install' | 'uninstall' | 'help';
  client: Client | null;
  captureDirectory: string | null;
  hookPath: string | null;
  projectDirectory: string;
  configPath: string | null;
}

// 校验客户端标识；仅接受注册表中存在的客户端，输入为命令行参数值。
function parseClient(value: string): Client {
  if (isClientId(value)) return value;
  throw new Error(`client_must_be_${listClientIds().join('_or_')}`);
}

function parseArguments(argv: string[]): Arguments {
  let command: Arguments['command'] = 'run';
  const values = [...argv];
  if (values[0] === 'install' || values[0] === 'uninstall') command = values.shift() as 'install' | 'uninstall';

  let client: Client | null = null;
  let captureDirectory: string | null = null;
  let hookPath: string | null = null;
  let projectDirectory = process.cwd();
  let configPath: string | null = null;

  for (let index = 0; index < values.length; index += 1) {
    const argument = values[index];
    if (argument === '--help' || argument === '-h') return { command: 'help', client, captureDirectory, hookPath, projectDirectory, configPath };
    if (argument.startsWith('--whyweave-managed-by=')) continue;

    const [name, inlineValue] = argument.includes('=')
      ? [argument.slice(0, argument.indexOf('=')), argument.slice(argument.indexOf('=') + 1)]
      : [argument, null];
    const readValue = (): string => {
      if (inlineValue !== null) return inlineValue;
      const next = values[index + 1];
      if (!next || next.startsWith('--')) throw new Error(`missing_value_for_${name.replaceAll('-', '_')}`);
      index += 1;
      return next;
    };

    switch (name) {
      case '--client':
        client = parseClient(readValue());
        break;
      case '--capture-dir':
        captureDirectory = readValue();
        break;
      case '--hook-path':
        hookPath = readValue();
        break;
      case '--project-dir':
        projectDirectory = readValue();
        break;
      case '--config-path':
        configPath = readValue();
        break;
      default:
        throw new Error(`unknown_argument_${name.replaceAll('-', '_')}`);
    }
  }

  return { command, client, captureDirectory, hookPath, projectDirectory, configPath };
}

function printHelp(): void {
  const clientIds = listClientIds();
  const clientNames = clientIds.map((client) => getClientAdapter(client).displayName).join(' or ');
  process.stdout.write([
    'WhyWeave Hook v0.1',
    '',
    `Collect a ${clientNames} hook event from stdin into a local capture directory.`,
    '',
    'Run:',
    ...clientIds.map((client) => `  whyweave-hook --client ${client} --capture-dir <directory>`),
    '',
    'Install project hooks:',
    ...clientIds.map((client) => `  whyweave-hook install --client ${client} --capture-dir <directory>`),
    '',
    'Remove WhyWeave-managed hooks:',
    ...clientIds.map((client) => `  whyweave-hook uninstall --client ${client}`),
    '',
    'Optional install flags: --project-dir <directory>, --config-path <path>,',
    '  --hook-path <path> (overrides the executable path registered in the client;',
    '  defaults to this whyweave-hook binary)',
  ].join('\n') + '\n');
}

// 按客户端协议输出空操作响应；输入为已解析的客户端标识，未识别客户端时保持无输出。
function respondNoop(client: Client | null): void {
  if (!client || !isClientId(client)) return;
  const response = getClientAdapter(client).getNoopResponse();
  if (response) process.stdout.write(response);
}

// 从命令行参数中提取可识别的客户端标识，用于参数解析失败时仍按协议返回空操作响应。
function clientHint(argv: string[]): Client | null {
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argument.startsWith('--client=') ? argument.slice('--client='.length)
      : argument === '--client' ? argv[index + 1] : null;
    if (value && isClientId(value)) return value;
  }
  return null;
}

// pkg binaries report the snapshot path in argv[1], so packaged builds must use
// execPath; plain `node dist/cli.js` runs need argv[1] because execPath is node.
function detectHookPath(): string {
  const isPackaged = (process as NodeJS.Process & { pkg?: unknown }).pkg !== undefined;
  const executable = isPackaged ? process.execPath : process.argv[1] ?? process.execPath;
  return path.resolve(executable);
}

async function runInstall(args: Arguments): Promise<void> {
  if (!args.client) throw new Error('client_required');
  const result = await installHooks(
    args.client,
    args.projectDirectory,
    args.configPath ?? undefined,
    args.hookPath ?? detectHookPath(),
    args.captureDirectory ?? '',
  );
  const action = result.changed ? 'Installed or updated' : 'Already installed';
  process.stdout.write(`${action} ${args.client} hooks in ${result.configPath}\n`);
  process.stdout.write('Trust this project in the client, then trigger each configured event and check the capture directory.\n');
}

async function runUninstall(args: Arguments): Promise<void> {
  if (!args.client) throw new Error('client_required');
  const result = await uninstallHooks(args.client, args.projectDirectory, args.configPath ?? undefined);
  process.stdout.write(`${result.changed ? 'Removed' : 'No WhyWeave-managed hooks found'} in ${result.configPath}\n`);
}

async function writeDiagnosticSafely(
  captureDirectory: string,
  client: Client,
  input: Omit<DiagnosticInput, 'client'>,
): Promise<string> {
  try {
    return await writeDiagnostic(captureDirectory, { ...input, client });
  } catch {
    // The capture path may be the failing resource. Keep the fallback message free of input data.
    return 'unavailable';
  }
}

async function runHook(args: Arguments): Promise<void> {
  if (!args.client || !args.captureDirectory) {
    process.stderr.write('whyweave-hook: missing client or capture directory\n');
    respondNoop(args.client);
    return;
  }
  const client = args.client;
  const captureDirectory = args.captureDirectory;

  let rawInput: unknown;
  try {
    rawInput = await readHookInput();
  } catch (error) {
    const code = safeInputError(error);
    const diagnostic = await writeDiagnosticSafely(captureDirectory, client, {
      severity: 'error',
      stage: 'read_input',
      errorCode: code.toUpperCase(),
      message: 'Hook input from stdin could not be read.',
      hookEvent: null,
      sessionId: null,
      eventId: null,
      snapshotId: null,
      retryable: false,
    });
    process.stderr.write(`whyweave-hook: event capture failed (${code}; diagnostic ${diagnostic})\n`);
    respondNoop(client);
    return;
  }

  try {
    const result = await captureEvent(client, rawInput, captureDirectory);
    if (result.duplicate) {
      process.stderr.write('whyweave-hook: duplicate event ignored\n');
    }
  } catch (error) {
    const code = safeInputError(error);
    const diagnostic = await writeDiagnosticSafely(captureDirectory, client, {
      severity: 'error',
      stage: code === 'input_not_object' ? 'parse_event' : 'write_event',
      errorCode: code.toUpperCase(),
      message: 'Hook event could not be captured.',
      hookEvent: null,
      sessionId: null,
      eventId: null,
      snapshotId: null,
      retryable: code === 'idempotency_lock_timeout',
    });
    process.stderr.write(`whyweave-hook: event capture failed (${code}; diagnostic ${diagnostic})\n`);
  }
  respondNoop(client);
}

async function main(): Promise<void> {
  let args: Arguments;
  try {
    args = parseArguments(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid_arguments';
    process.stderr.write(`whyweave-hook: ${message}\n`);
    const argv = process.argv.slice(2);
    if (argv[0] === 'install' || argv[0] === 'uninstall') process.exitCode = 1;
    else respondNoop(clientHint(argv));
    return;
  }

  if (args.command === 'help') {
    printHelp();
    return;
  }
  if (args.command === 'install' || args.command === 'uninstall') {
    try {
      if (args.command === 'install' && !args.captureDirectory) {
        throw new Error('install_requires_capture_dir');
      }
      await (args.command === 'install' ? runInstall(args) : runUninstall(args));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'configuration_update_failed';
      process.stderr.write(`whyweave-hook: ${message}\n`);
      process.exitCode = 1;
    }
    return;
  }
  await runHook(args);
}

void main().catch(() => {
  process.stderr.write(`whyweave-hook: unexpected failure in ${path.basename(process.argv[1] ?? 'hook')}\n`);
  const argv = process.argv.slice(2);
  if (argv[0] === 'install' || argv[0] === 'uninstall') process.exitCode = 1;
  else respondNoop(clientHint(argv));
});
