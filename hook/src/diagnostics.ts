// Created 2026-12-13 by Qoder.
// Writes best-effort WhyWeave diagnostic JSON files without prompts or source code.

import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { writeJsonAtomic } from './atomic';
import type { Client } from './types';

export type DiagnosticStage =
  | 'read_input'
  | 'parse_event'
  | 'adapt_event'
  | 'git_capture'
  | 'write_snapshot'
  | 'write_event';

export interface DiagnosticInput {
  severity: 'warning' | 'error';
  stage: DiagnosticStage;
  errorCode: string;
  message: string;
  client: Client | null;
  hookEvent: string | null;
  sessionId: string | null;
  eventId: string | null;
  snapshotId: string | null;
  retryable: boolean;
}

// Writes one diagnostic file under capture/v1/diagnostics; callers treat failures as best effort.
export async function writeDiagnostic(
  captureDirectory: string,
  input: DiagnosticInput,
): Promise<string> {
  const diagnosticId = randomUUID();
  const diagnosticsDirectory = path.join(path.resolve(captureDirectory), 'v1', 'diagnostics');
  await mkdir(diagnosticsDirectory, { recursive: true, mode: 0o700 });
  await writeJsonAtomic(path.join(diagnosticsDirectory, `${diagnosticId}.json`), {
    schema_version: 1,
    diagnostic_id: diagnosticId,
    occurred_at: new Date().toISOString(),
    severity: input.severity,
    stage: input.stage,
    error_code: input.errorCode,
    message: input.message,
    source: {
      client: input.client,
      hook_event: input.hookEvent,
      adapter_version: input.client ? 1 : null,
    },
    session_id: input.sessionId,
    event_id: input.eventId,
    snapshot_id: input.snapshotId,
    retryable: input.retryable,
  });
  return diagnosticId;
}
