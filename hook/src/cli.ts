#!/usr/bin/env node

import path from 'node:path';
import { installHooks, uninstallHooks } from './install';
import { captureEvent, readHookInput, safeInputError, writeDiagnostic } from './store';
import type { Client } from './types';

interface Arguments {
  command: 'run' | 'install' | 'uninstall' | 'help';
  client: Client | null;
  captureDirectory: string | null;
  hookPath: string | null;
  projectDirectory: string;
  configPath: string | null;
}

function parseClient(value: string): Client {
  if (value === 'codex' || value === 'qoder') return value;
  throw new Error('client_must_be_codex_or_qoder');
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
  process.stdout.write([
    'WhyWeave Hook v0.1',
    '',
    'Collect a Codex or Qoder hook event from stdin into a local capture directory.',
    '',
    'Run:',
    '  whyweave-hook --client codex --capture-dir <directory>',
    '  whyweave-hook --client qoder --capture-dir <directory>',
    '',
    'Install project hooks:',
    '  whyweave-hook install --client codex --hook-path <absolute-path> --capture-dir <directory>',
    '  whyweave-hook install --client qoder --hook-path <absolute-path> --capture-dir <directory>',
    '',
    'Remove WhyWeave-managed hooks:',
    '  whyweave-hook uninstall --client codex',
    '  whyweave-hook uninstall --client qoder',
    '',
    'Optional install flags: --project-dir <directory>, --config-path <path>',
  ].join('\n') + '\n');
}

function respondNoop(client: Client | null): void {
  // Codex expects JSON on Stop; Qoder command hooks use stdout only for output data.
  if (client === 'codex') process.stdout.write('{}\n');
}

function clientHint(argv: string[]): Client | null {
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argument.startsWith('--client=') ? argument.slice('--client='.length)
      : argument === '--client' ? argv[index + 1] : null;
    if (value === 'codex' || value === 'qoder') return value;
  }
  return null;
}

async function runInstall(args: Arguments): Promise<void> {
  if (!args.client) throw new Error('client_required');
  const result = await installHooks(
    args.client,
    args.projectDirectory,
    args.configPath ?? undefined,
    args.hookPath ?? '',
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

async function runHook(args: Arguments): Promise<void> {
  if (!args.client || !args.captureDirectory) {
    process.stderr.write('whyweave-hook: missing client or capture directory\n');
    respondNoop(args.client);
    return;
  }

  try {
    const rawInput = await readHookInput();
    const result = await captureEvent(args.client, rawInput, args.captureDirectory);
    if (result.duplicate) {
      process.stderr.write('whyweave-hook: duplicate event ignored\n');
    }
  } catch (error) {
    const code = safeInputError(error);
    let diagnostic = 'unavailable';
    try {
      diagnostic = await writeDiagnostic(args.captureDirectory, args.client, 'capture', code);
    } catch {
      // The capture path may be the failing resource. Keep the fallback message free of input data.
    }
    process.stderr.write(`whyweave-hook: event capture failed (${code}; diagnostic ${diagnostic})\n`);
  }
  respondNoop(args.client);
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
      if (args.command === 'install' && (!args.hookPath || !args.captureDirectory)) {
        throw new Error('install_requires_hook_path_and_capture_dir');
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
