import type { Client, KnownHookEvent, NormalizedInput } from './types';

type JsonObject = Record<string, unknown>;

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function firstText(object: JsonObject, keys: string[]): string | null {
  for (const key of keys) {
    const value = text(object[key]);
    if (value !== null) return value;
  }
  return null;
}

function eventName(client: Client, raw: JsonObject): string {
  const value = firstText(raw, client === 'qoder'
    ? ['hook_event_name', 'event_name', 'eventName']
    : ['hook_event_name', 'event_name']);
  return value?.trim() || 'Unknown';
}

function sessionStartReason(client: Client, raw: JsonObject): string | null {
  const reason = firstText(raw, client === 'qoder'
    ? ['source', 'reason', 'session_start_reason']
    : ['source', 'session_start_reason']);
  return reason;
}

export function normalizeEvent(client: Client, value: unknown): NormalizedInput {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('input_not_object');
  }

  const raw = value as JsonObject;
  const hookEvent = eventName(client, raw);
  const allowedPayloadField = (event: KnownHookEvent, field: string | null): string | null =>
    hookEvent === event ? field : null;

  const prompt = firstText(raw, client === 'qoder'
    ? ['prompt', 'user_prompt']
    : ['prompt', 'user_prompt']);
  const reply = firstText(raw, ['last_assistant_message', 'lastAssistantMessage']);

  return {
    client,
    hookEvent,
    sessionId: firstText(raw, client === 'qoder' ? ['session_id', 'sessionId'] : ['session_id']),
    turnId: firstText(raw, ['turn_id', 'request_id', 'turnId']),
    cwd: firstText(raw, client === 'qoder' ? ['cwd', 'working_directory'] : ['cwd']),
    sessionStartReason: allowedPayloadField('SessionStart', sessionStartReason(client, raw)),
    userPrompt: allowedPayloadField('UserPromptSubmit', prompt),
    lastAssistantMessage: allowedPayloadField('Stop', reply),
    clientVersion: firstText(raw, ['client_version', client === 'codex' ? 'codex_version' : 'qoder_version']),
  };
}

export function isKnownEvent(event: string): event is KnownHookEvent {
  return event === 'SessionStart' || event === 'UserPromptSubmit' || event === 'Stop';
}

export function isSnapshotEvent(event: string): event is 'SessionStart' | 'Stop' {
  return event === 'SessionStart' || event === 'Stop';
}
