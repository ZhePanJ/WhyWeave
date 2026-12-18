// 创建时间：2026-12-18
// 创建者：pj
// 作用：定义分支级代码意图推断在主进程、preload 与渲染进程之间共享的数据契约。

declare namespace WhyWeaveIntent {
  type EvidenceType = 'code_diff' | 'project_doc' | 'user_input' | 'author_note' | 'comment' | 'commit';
  type Association = 'branch_exact' | 'session_linked';
  type Basis = 'evidence' | 'mixed' | 'inference';
  type Support = 'direct' | 'indirect' | 'conflict' | 'none';
  type Confidence = 'high' | 'medium' | 'low';
  type RepositoryState =
    | 'ready'
    | 'detached'
    | 'no_base'
    | 'no_changes'
    | 'not_git'
    | 'error';

  interface EvidenceLocator {
    type: EvidenceType;
    repoRoot?: string;
    path?: string;
    lineStart?: number;
    lineEnd?: number;
    commit?: string;
    eventId?: string;
    sessionId?: string;
    turnId?: string;
    roundIndex?: number;
    materialId?: string;
  }

  interface EvidenceChunk {
    id: string;
    type: EvidenceType;
    sourceId: string;
    title: string;
    headingPath?: string;
    repoRoot?: string;
    path?: string;
    lineStart?: number;
    lineEnd?: number;
    commit?: string;
    eventId?: string;
    sessionId?: string;
    turnId?: string;
    roundIndex?: number;
    association?: Association;
    content: string;
    contentHash: string;
    metadata?: Record<string, unknown>;
  }

  interface EvidenceSnippet {
    id: string;
    type: EvidenceType;
    title: string;
    excerpt: string;
    locator: EvidenceLocator;
    contentHash: string;
    association?: Association;
  }

  interface CodeRef {
    repoRoot?: string;
    path: string;
    lineStart: number;
    lineEnd: number;
  }

  interface IntentDecision {
    id: string;
    text: string;
    basis: Basis;
    support: Support;
    confidence: Confidence;
    evidenceRefs: EvidenceSnippet[];
    codeRefs: CodeRef[];
  }

  interface EvidenceStats {
    documents: number;
    userInputs: number;
    authorNotes: number;
    comments: number;
    commits: number;
    codeFiles: number;
    discardedEvents: number;
    unassociatedEvents: number;
    truncated: boolean;
    omittedCandidates: number;
    totalCharacters: number;
  }

  interface ScopeRepository {
    root: string;
    name: string;
    branch: string | null;
    headSha: string | null;
    mergeBase: string | null;
    baseRef: string | null;
    baseSha: string | null;
    baselineSource: 'origin_head' | 'main' | 'master' | 'user' | null;
    state: RepositoryState;
    message?: string;
    changedFiles: number;
    hasUncommittedChanges?: boolean;
    hasUntrackedFiles?: boolean;
  }

  interface BranchScope {
    spaceId: string;
    scopeId: string;
    repositories: ScopeRepository[];
    includeUncommitted: boolean;
    includeUntracked: boolean;
    worktreeFingerprint: string;
    changedFiles: number;
    headKey: string;
    baseKey: string;
  }

  interface ScopeRequest {
    spaceId: string;
    repositoryPaths?: string[];
    baseRef?: string;
    includeUncommitted?: boolean;
    includeUntracked?: boolean;
    baseRefByRepository?: Record<string, string>;
  }

  interface IntentPreview {
    previewHash: string;
    confirmationToken: string;
    scope: BranchScope;
    stats: EvidenceStats;
    generatedAt: string;
    payloadCharacters: number;
    evidence: Array<{
      id: string;
      type: EvidenceType;
      title: string;
      path?: string;
      roundIndex?: number;
      characters: number;
    }>;
    truncated: boolean;
    ignoredFiles: string[];
    secretFindings: Array<{ kind: string; count: number }>;
  }

  interface IntentResult {
    resultVersion: 2;
    scopeId: string;
    cacheKey: string;
    historyId?: string;
    status: 'ready' | 'stale';
    staleReasons: string[];
    generatedAt: string;
    provider: string;
    model: string;
    promptVersion: string;
    validatorVersion: string;
    evidenceHash: string;
    scope: BranchScope;
    goal: string;
    summary: string;
    decisions: IntentDecision[];
    uncertainties: string[];
    stats: EvidenceStats;
    excludedUserInputIds: string[];
    excludedRecordIds: string[];
  }

  interface IntentStateResponse {
    scope: BranchScope | null;
    result: IntentResult | null;
    preview: IntentPreview | null;
    conflict?: string;
  }

  interface IntentGenerateRequest extends ScopeRequest {
    confirmationToken: string;
    excludedUserInputIds?: string[];
    excludedRecordIds?: string[];
    selectedMaterialIds?: string[];
  }

  interface IntentCancelRequest {
    spaceId: string;
  }

  interface IntentHistoryRequest {
    spaceId: string;
    offset?: number;
    limit?: number;
  }

  interface IntentPreviewRequest extends ScopeRequest {
    excludedUserInputIds?: string[];
    excludedRecordIds?: string[];
    selectedMaterialIds?: string[];
  }

  interface ProjectMaterial {
    id: string;
    name: string;
    size: number;
    uploadedAt: string;
    contentHash: string;
  }

  interface MaterialUploadRequest {
    spaceId: string;
    filePaths?: string[];
    overwrite?: boolean;
  }

  interface MaterialDeleteRequest {
    spaceId: string;
    id: string;
  }

  interface IntentUpdatedEvent {
    spaceId: string;
    scope: BranchScope | null;
    status: 'running' | 'ready' | 'stale' | 'error' | 'cancelled';
    error?: string;
  }
}
