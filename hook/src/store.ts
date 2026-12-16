import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { acquireDirectoryLock, canonicalJson, sha256, writeJsonAtomic } from './atomic';
import { isKnownEvent, isSnapshotEvent, normalizeEvent } from './adapters';
import { captureWorkspaceSnapshot, inspectWorkspace } from './snapshot';
import type { Client, NormalizedInput, RepositoryInfo, WhyWeaveEvent } from './types';

const MAX_INPUT_BYTES = 10 * 1024 * 1024;

export class HookInputError extends Error {
  constructor(readonly code: 'input_too_large' | 'invalid_json' | 'input_not_object') {
    super(code);
  }
}

export async function readHookInput(): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of process.stdin) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += bytes.byteLength;
    if (totalBytes > MAX_INPUT_BYTES) throw new HookInputError('input_too_large');
    chunks.push(bytes);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new HookInputError('invalid_json');
  }
}

function idempotencyKey(input: NormalizedInput): string {
  return `sha256:${sha256(canonicalJson({
    client: input.client,
    hook_event: input.hookEvent,
    session_id: input.sessionId,
    turn_id: input.turnId,
    cwd: input.cwd,
    session_start_reason: input.sessionStartReason,
    user_prompt: input.userPrompt,
    last_assistant_message: input.lastAssistantMessage,
    client_version: input.clientVersion,
  }))}`;
}

function eventIdForIdempotencyKey(key: string): string {
  const namespace = Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex');
  const bytes = createHash('sha1').update(namespace).update(key).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function alreadyCaptured(eventPath: string, key: string): Promise<boolean> {
  try {
    const event = JSON.parse(await readFile(eventPath, 'utf8')) as Partial<WhyWeaveEvent>;
    if (event.idempotency_key === key) return true;
    throw new Error('event_id_collision');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

export async function captureEvent(
  client: Client,
  raw: unknown,
  captureDirectory: string,
): Promise<{ eventId: string; duplicate: boolean; eventPath?: string }> {
  const input = await normalizeEvent(client, raw);
  const key = idempotencyKey(input);
  const capturedAt = new Date().toISOString();
  const eventId = eventIdForIdempotencyKey(key);
  const captureV1Directory = path.join(path.resolve(captureDirectory), 'v1');
  const eventsDirectory = path.join(captureV1Directory, 'events');
  await mkdir(captureV1Directory, { recursive: true, mode: 0o700 });
  await mkdir(eventsDirectory, { recursive: true, mode: 0o700 });
  const eventPath = path.join(eventsDirectory, `${eventId}.json`);

  const releaseLock = await acquireDirectoryLock(
    path.join(eventsDirectory, '.locks', `${sha256(key)}.lock`),
  );
  try {
    if (await alreadyCaptured(eventPath, key)) return { eventId, duplicate: true };

    const warnings: string[] = [];
    let captureState: WhyWeaveEvent['capture_state'] = 'complete';
    let snapshotRefs: string[] = [];
    let directories: string[] = [];
    let repositories: RepositoryInfo[] = [];

    if (!isKnownEvent(input.hookEvent)) {
      warnings.push('Unknown hook event was captured as a minimal envelope.');
      captureState = 'partial';
    } else if (isSnapshotEvent(input.hookEvent)) {
      const snapshot = await captureWorkspaceSnapshot(captureV1Directory, input, eventId, capturedAt);
      directories = snapshot.directories;
      repositories = snapshot.repositories;
      warnings.push(...snapshot.warnings);
      snapshotRefs = snapshot.snapshotIds;
      captureState = snapshot.captureState;
    } else if (input.cwd || input.workspaceDirectories.length > 0) {
      const inspection = inspectWorkspace(input);
      directories = inspection.directories;
      repositories = inspection.repositories;
      warnings.push(...inspection.warnings);
      captureState = inspection.captureState;
    }

    const event: WhyWeaveEvent = {
      schema_version: 2,
      event_id: eventId,
      idempotency_key: key,
      captured_at: capturedAt,
      source: {
        client: input.client,
        client_version: input.clientVersion,
        adapter_version: 1,
        hook_event: input.hookEvent,
      },
      project_id: null,
      session: {
        session_id: input.sessionId,
        turn_id: input.turnId,
      },
      workspace: {
        cwd: input.cwd ? path.resolve(input.cwd) : null,
        directories,
        repositories,
      },
      payload: {
        session_start_reason: input.sessionStartReason,
        user_prompt: input.userPrompt,
        last_assistant_message: input.lastAssistantMessage,
      },
      snapshot_refs: snapshotRefs,
      capture_state: captureState,
      warnings,
    };

    await writeJsonAtomic(eventPath, event);
    return { eventId, duplicate: false, eventPath };
  } finally {
    await releaseLock();
  }
}

export function safeInputError(error: unknown): string {
  if (error instanceof HookInputError) return error.code;
  if (error instanceof Error && ['input_not_object', 'idempotency_lock_timeout'].includes(error.message)) {
    return error.message;
  }
  return 'capture_failed';
}
