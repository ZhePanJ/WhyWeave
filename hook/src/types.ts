export type Client = 'codex' | 'qoder';
export type KnownHookEvent = 'SessionStart' | 'UserPromptSubmit' | 'Stop';
export type CaptureState = 'complete' | 'partial' | 'failed';

export interface RepositoryInfo {
  root: string | null;
  repository_id: null;
  remote_identity: string | null;
  branch: string | null;
  head_sha: string | null;
}

export interface NormalizedInput {
  client: Client;
  hookEvent: string;
  sessionId: string | null;
  turnId: string | null;
  cwd: string | null;
  workspaceDirectories: string[];
  sessionStartReason: string | null;
  userPrompt: string | null;
  lastAssistantMessage: string | null;
  clientVersion: string | null;
}

export interface WhyWeaveEvent {
  schema_version: 2;
  event_id: string;
  idempotency_key: string;
  captured_at: string;
  source: {
    client: Client;
    client_version: string | null;
    adapter_version: 1;
    hook_event: string;
  };
  project_id: null;
  session: {
    session_id: string | null;
    turn_id: string | null;
  };
  workspace: {
    cwd: string | null;
    directories: string[];
    repositories: RepositoryInfo[];
  };
  payload: {
    session_start_reason: string | null;
    user_prompt: string | null;
    last_assistant_message: string | null;
  };
  snapshot_refs: string[];
  capture_state: CaptureState;
  warnings: string[];
}

export type ExcludedReason =
  | 'secret_pattern'
  | 'binary'
  | 'size_limit'
  | 'excluded_path'
  | 'unreadable';

export interface GitStatusEntry {
  status: string;
  path: string;
  original_path: string | null;
}

export interface SnapshotFileRecord {
  path: string;
  sha256: string;
  bytes: number;
}

export interface UntrackedFileRecord {
  path: string;
  stored_path: string;
  sha256: string;
  bytes: number;
}

export interface ExcludedFileRecord {
  path: string;
  reason: ExcludedReason;
  bytes: number | null;
}

export interface SnapshotManifest {
  schema_version: 1;
  snapshot_id: string;
  event_id: string;
  captured_at: string;
  scope: 'worktree_vs_head';
  repository: RepositoryInfo;
  git_status: GitStatusEntry[];
  tracked_patch: SnapshotFileRecord;
  untracked_files: UntrackedFileRecord[];
  excluded_files: ExcludedFileRecord[];
  capture_state: CaptureState;
  warnings: string[];
}
