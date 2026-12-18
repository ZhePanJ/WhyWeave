// 创建时间：2026-12-18
// 创建者：pj
// 作用：编排分支范围、证据采集索引检索、校验、确认令牌、模型请求、结果存储与取消的状态机。

import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { resolveBranchScope } from './git/branch-scope';
import { buildBranchDiff } from './git/diff-builder';
import { extractChangeUnits, type ChangeUnit, type SymbolLookup } from './git/change-units';
import { MaterialsStore } from './materials/store';
import { collectMaterialEvidence } from './evidence/source-reader';
import { readCaptureEvents } from './capture/event-reader';
import { associateEvents } from './capture/association';
import { collectUserInputEvidence } from './evidence/user-input';
import { collectAuthorNoteEvidence } from './capture/author-notes';
import { collectCommentEvidence } from './evidence/comments';
import { collectCommitEvidence } from './evidence/commits';
import { EvidenceIndexStore } from './index/store';
import { EvidenceIndexer } from './index/indexer';
import { buildRetrievalQuery } from './retrieval/query-builder';
import { retrieveHybridEvidence } from './retrieval/hybrid';
import { validateEvidence } from './validation/evidence-validator';
import { buildBranchInferencePrompts, BRANCH_PROMPT_VERSION, RESULT_VALIDATOR_VERSION } from './prompt/branch-inference';
import { validateModelResult, type ResultValidationContext, type ResultValidationOutcome } from './validation/result-validator';
import { scanSecrets } from './validation/secret-scan';
import {
  LegacyProviderAdapter,
  loadLegacyProviderModule,
  type LegacyProviderConfig,
  type ProviderRequestResult,
} from './provider/legacy-adapter';
import { computeCacheKey, computePreviewHash, hashDiff, hashEvidence } from './storage/cache-key';
import { ResultStore } from './storage/result-store';
import { PreviewCache } from './storage/preview-cache';

const TRUNCATION_RETRY_MIN_TOKENS = 4096;
const TRUNCATION_RETRY_MAX_TOKENS = 16384;

export interface IntentServiceOptions {
  userDataDirectory: string;
  captureV1Directory: string;
  resolveSpaceRoots(spaceId: string): Promise<string[] | null>;
  provider?: LegacyProviderAdapter;
  symbolLookup?: SymbolLookup;
  notify?: (event: WhyWeaveIntent.IntentUpdatedEvent) => void;
}

export interface ServiceError extends Error {
  code: string;
  scope?: WhyWeaveIntent.BranchScope;
}

interface PreparedFull {
  scope: WhyWeaveIntent.BranchScope;
  diff: Awaited<ReturnType<typeof buildBranchDiff>>;
  units: ChangeUnit[];
  evidence: WhyWeaveIntent.EvidenceChunk[];
  prompts: { system: string; user: string };
  payloadText: string;
  cacheKey: string;
  previewHash: string;
  evidenceHash: string;
  diffHash: string;
  stats: WhyWeaveIntent.EvidenceStats;
  preview: WhyWeaveIntent.IntentPreview;
  model: string;
  provider: string;
  invalidEvidenceCount: number;
}

interface ActiveJob {
  spaceId: string;
  scopeId: string;
  controller: AbortController;
}

// 输入请求与配置，创建服务实例并装配存储、索引、令牌缓存与 provider 适配器。
export class IntentService {
  readonly userDataDirectory: string;
  readonly captureV1Directory: string;
  private readonly resolveSpaceRoots: IntentServiceOptions['resolveSpaceRoots'];
  private readonly provider: LegacyProviderAdapter;
  private readonly symbolLookup?: SymbolLookup;
  private readonly notify?: (event: WhyWeaveIntent.IntentUpdatedEvent) => void;
  private readonly resultStore: ResultStore;
  private readonly previewCache = new PreviewCache();
  private readonly indexStores = new Map<string, EvidenceIndexStore>();
  private readonly activeJobs = new Map<string, ActiveJob>();

  constructor(options: IntentServiceOptions) {
    this.userDataDirectory = options.userDataDirectory;
    this.captureV1Directory = options.captureV1Directory;
    this.resolveSpaceRoots = options.resolveSpaceRoots;
    this.provider = options.provider || new LegacyProviderAdapter(loadLegacyProviderModule(), options.userDataDirectory);
    this.symbolLookup = options.symbolLookup;
    this.notify = options.notify;
    this.resultStore = new ResultStore(options.userDataDirectory);
  }

  // 输入预览请求，构建完整只读预览与证据校验结果并签发短期确认令牌；命中密钥时阻止签发。
  async preview(request: WhyWeaveIntent.IntentPreviewRequest): Promise<{
    ok: boolean;
    preview?: WhyWeaveIntent.IntentPreview;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
    blocked?: boolean;
  }> {
    try {
      const prepared = await this.prepareFull(request);
      const state = await this.buildState(prepared.scope, prepared.cacheKey);
      if (prepared.preview.secretFindings.length > 0) {
        return {
          ok: true,
          blocked: true,
          message: '发送内容命中密钥模式，已阻止生成；请移除敏感信息后重试。',
          preview: prepared.preview,
          state,
        };
      }
      const token = this.previewCache.create(
        request.spaceId,
        prepared.scope.scopeId,
        prepared.previewHash,
        prepared.cacheKey,
        request.excludedUserInputIds || [],
        request.excludedRecordIds || [],
      );
      return { ok: true, preview: { ...prepared.preview, confirmationToken: token }, state };
    } catch (error) {
      return serviceErrorResult(error);
    }
  }

  // 输入范围请求，返回当前分支范围与持久化结果，并在缓存键变化时将旧结果标记为 stale。
  async getState(request: WhyWeaveIntent.IntentPreviewRequest): Promise<{
    ok: boolean;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
  }> {
    try {
      const prepared = await this.prepareBase(request);
      const state = await this.buildState(prepared.scope, prepared.cacheKey);
      return { ok: true, state };
    } catch (error) {
      if (isServiceError(error) && error.scope) {
        return {
          ok: false,
          message: error.message,
          state: { scope: error.scope, result: null, preview: null },
        };
      }
      return serviceErrorResult(error);
    }
  }

  // 输入带确认令牌的生成请求，重新计算预览哈希校验令牌后请求模型、校验结果并原子存储；若输出因长度截断而无效，会临时扩大输出预算重试一次。
  async generate(request: WhyWeaveIntent.IntentGenerateRequest): Promise<{
    ok: boolean;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
    code?: string;
  }> {
    if (!isSafeSpaceId(request.spaceId)) return { ok: false, code: 'INVALID_SPACE', message: '项目空间标识无效。' };
    if (this.activeJobs.has(request.spaceId)) {
      return { ok: false, code: 'BUSY', message: '当前项目空间已有分支推断任务正在运行。' };
    }
    const controller = new AbortController();
    const job: ActiveJob = { spaceId: request.spaceId, scopeId: '', controller };
    this.activeJobs.set(request.spaceId, job);
    try {
      const prepared = await this.prepareFull(request);
      job.scopeId = prepared.scope.scopeId;
      const consumed = this.previewCache.consume(request.confirmationToken, {
        spaceId: request.spaceId,
        scopeId: prepared.scope.scopeId,
        previewHash: prepared.previewHash,
        cacheKey: prepared.cacheKey,
        excludedUserInputIds: request.excludedUserInputIds || [],
        excludedRecordIds: request.excludedRecordIds || [],
      });
      if (!consumed.ok) return { ok: false, code: 'TOKEN_INVALID', message: consumed.message };
      if (prepared.preview.secretFindings.length > 0) {
        return { ok: false, code: 'SECRET_BLOCKED', message: '发送内容命中密钥模式，已阻止生成。' };
      }
      const config = await this.provider.getConfig();
      this.emitUpdate({ spaceId: request.spaceId, scope: prepared.scope, status: 'running' });
      if (controller.signal.aborted) throw abortError();
      const evidenceById = new Map(prepared.evidence.map((chunk) => [chunk.id, chunk]));
      const validationContext: ResultValidationContext = {
        evidenceById,
        repositories: prepared.scope.repositories,
        diff: prepared.diff,
        hasTruncation: prepared.stats.truncated,
        invalidEvidenceCount: prepared.invalidEvidenceCount,
      };
      const { response, outcome } = await this.requestWithTruncationRetry(
        prepared.prompts,
        config,
        controller.signal,
        validationContext,
      );
      if (!outcome.ok || !outcome.result) {
        const truncated = response.finishReason === 'length';
        const message = truncated
          ? '模型输出达到最大输出 tokens 限制，JSON 被截断。请在 AI 设置中提高“最大输出 tokens”后重试。'
          : (outcome.error || '模型结果校验失败。');
        this.emitUpdate({ spaceId: request.spaceId, scope: prepared.scope, status: 'error', error: message });
        return { ok: false, code: 'RESULT_INVALID', message };
      }
      const result: WhyWeaveIntent.IntentResult = {
        resultVersion: 2,
        scopeId: prepared.scope.scopeId,
        cacheKey: prepared.cacheKey,
        historyId: createHistoryId(),
        status: 'ready',
        staleReasons: [],
        generatedAt: new Date().toISOString(),
        provider: response.provider,
        model: response.model || prepared.model,
        promptVersion: BRANCH_PROMPT_VERSION,
        validatorVersion: RESULT_VALIDATOR_VERSION,
        evidenceHash: prepared.evidenceHash,
        scope: prepared.scope,
        goal: outcome.result.goal,
        summary: outcome.result.summary,
        decisions: outcome.result.decisions,
        uncertainties: outcome.result.uncertainties,
        stats: prepared.stats,
        excludedUserInputIds: request.excludedUserInputIds || [],
        excludedRecordIds: request.excludedRecordIds || [],
      };
      await this.resultStore.write(result);
      this.emitUpdate({ spaceId: request.spaceId, scope: prepared.scope, status: 'ready' });
      return { ok: true, state: { scope: prepared.scope, result, preview: null } };
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) {
        this.emitUpdate({ spaceId: request.spaceId, scope: null, status: 'cancelled' });
        return { ok: false, code: 'CANCELLED', message: '已取消分支意图推断。' };
      }
      const message = error instanceof Error ? error.message : '分支意图推断失败。';
      this.emitUpdate({ spaceId: request.spaceId, scope: isServiceError(error) ? error.scope || null : null, status: 'error', error: message });
      if (isServiceError(error) && error.scope) {
        return { ok: false, code: error.code, message, state: { scope: error.scope, result: null, preview: null } };
      }
      return { ok: false, code: 'GENERATE_FAILED', message };
    } finally {
      this.activeJobs.delete(request.spaceId);
    }
  }

  // 输入项目空间，取消当前运行中的分支推断任务；返回是否存在并取消了任务。
  cancel(spaceId: unknown): { ok: boolean; cancelled: boolean; message?: string } {
    if (!isSafeSpaceId(spaceId)) return { ok: false, cancelled: false, message: '项目空间标识无效。' };
    const job = this.activeJobs.get(spaceId);
    if (!job) return { ok: true, cancelled: false };
    job.controller.abort();
    return { ok: true, cancelled: true };
  }

  // 输入项目空间与分页参数，按生成时间倒序返回该空间的历史推断结果；每页默认 10 条、最多 50 条。
  async listHistory(request: WhyWeaveIntent.IntentHistoryRequest): Promise<{
    ok: boolean;
    items?: WhyWeaveIntent.IntentResult[];
    total?: number;
    hasMore?: boolean;
    message?: string;
  }> {
    if (!isSafeSpaceId(request.spaceId)) return { ok: false, message: '项目空间标识无效。' };
    const offset = normalizeOffset(request.offset);
    const limit = normalizeLimit(request.limit);
    try {
      const roots = await this.resolveSpaceRoots(request.spaceId);
      if (!roots || roots.length === 0) return { ok: true, items: [], total: 0, hasMore: false };
      const scope = await resolveBranchScope(request.spaceId, roots);
      const all = await this.resultStore.list(scope.scopeId);
      const items = all.slice(offset, offset + limit);
      return { ok: true, items, total: all.length, hasMore: offset + items.length < all.length };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '读取历史推断结果失败。' };
    }
  }

  // 输入项目空间与文件路径，上传 .md 项目资料并返回最新资料列表。
  async listMaterials(spaceId: string): Promise<{ ok: boolean; materials?: WhyWeaveIntent.ProjectMaterial[]; message?: string }> {
    if (!isSafeSpaceId(spaceId)) return { ok: false, message: '项目空间标识无效。' };
    try {
      const materials = await new MaterialsStore(this.userDataDirectory, spaceId).list();
      return { ok: true, materials };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '读取项目资料失败。' };
    }
  }

  // 输入项目空间、所选文件路径与是否确认覆盖，校验同名冲突后上传 .md 资料并返回最新列表或覆盖确认信息。
  async uploadMaterials(
    spaceId: string,
    filePaths: string[],
    options: { overwrite?: boolean } = {},
  ): Promise<{
    ok: boolean;
    materials?: WhyWeaveIntent.ProjectMaterial[];
    message?: string;
    requiresOverwriteConfirmation?: boolean;
    conflicts?: string[];
    filePaths?: string[];
  }> {
    if (!isSafeSpaceId(spaceId)) return { ok: false, message: '项目空间标识无效。' };
    if (!Array.isArray(filePaths) || filePaths.length === 0) return { ok: false, message: '未选择要上传的 .md 文件。' };
    try {
      const store = new MaterialsStore(this.userDataDirectory, spaceId);
      const normalizedPaths = filePaths.filter((item): item is string => typeof item === 'string');
      const existingNames = new Set((await store.list()).map((item) => item.name));
      const conflicts = Array.from(new Set(
        normalizedPaths.map((filePath) => path.basename(filePath)).filter((name) => existingNames.has(name)),
      ));
      if (conflicts.length > 0 && !options.overwrite) {
        return {
          ok: false,
          requiresOverwriteConfirmation: true,
          conflicts,
          filePaths: normalizedPaths,
          message: '会覆盖原有同名文件',
        };
      }
      const materials = await store.uploadFiles(normalizedPaths);
      return { ok: true, materials };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '上传项目资料失败。' };
    }
  }

  // 输入项目空间与资料 ID，删除对应 Markdown 资料并返回最新列表。
  async deleteMaterial(spaceId: string, id: string): Promise<{ ok: boolean; materials?: WhyWeaveIntent.ProjectMaterial[]; message?: string }> {
    if (!isSafeSpaceId(spaceId)) return { ok: false, message: '项目空间标识无效。' };
    if (typeof id !== 'string') return { ok: false, message: '资料标识无效。' };
    try {
      const store = new MaterialsStore(this.userDataDirectory, spaceId);
      const deleted = await store.delete(id);
      if (!deleted) return { ok: false, message: '未找到该资料。' };
      return { ok: true, materials: await store.list() };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : '删除项目资料失败。' };
    }
  }

  // 关闭所有已打开的证据索引数据库连接，释放资源。
  dispose(): void {
    for (const store of this.indexStores.values()) store.close();
    this.indexStores.clear();
  }

  // 输入提示词、模型配置、取消信号与校验上下文，调用模型并校验结果；若因输出长度截断导致无效，临时提高 maxTokens 重试一次。
  private async requestWithTruncationRetry(
    prompts: { system: string; user: string },
    config: LegacyProviderConfig,
    signal: AbortSignal,
    validationContext: ResultValidationContext,
  ): Promise<{ response: ProviderRequestResult; outcome: ResultValidationOutcome }> {
    let response = await this.provider.request(prompts, config, signal);
    if (signal.aborted) throw abortError();
    let outcome = validateModelResult(response.content, validationContext);
    if (outcome.ok && outcome.result) return { response, outcome };
    if (response.finishReason !== 'length') return { response, outcome };
    const retryMaxTokens = computeTruncationRetryMaxTokens(config.maxTokens);
    if (retryMaxTokens === null) return { response, outcome };
    response = await this.provider.request(prompts, { ...config, maxTokens: retryMaxTokens }, signal);
    if (signal.aborted) throw abortError();
    outcome = validateModelResult(response.content, validationContext);
    return { response, outcome };
  }

  // 输入请求，构建完整预览所需的分支、Diff、证据、索引、检索、校验与提示词载荷。
  private async prepareFull(request: WhyWeaveIntent.IntentPreviewRequest): Promise<PreparedFull> {
    const base = await this.prepareBase(request, true);
    const { scope, diff, units, allChunks, materials, eventsById, selectedMaterialIds } = base;
    const store = this.getIndexStore(request.spaceId);
    new EvidenceIndexer(store).indexEvidence(allChunks);
    const query = buildRetrievalQuery(units, allChunks);
    const retrieval = retrieveHybridEvidence(store, query, units, {
      excludedUserInputIds: request.excludedUserInputIds || [],
      excludedRecordIds: request.excludedRecordIds || [],
    });
    const validation = await validateEvidence(retrieval.chunks, { materials, eventsById, scope });
    const validated = validation.valid;
    const prompts = buildBranchInferencePrompts(scope, diff, units, validated);
    const secretFindings = scanSecrets(prompts.user);
    const evidenceHash = hashEvidence(allChunks);
    const diffHash = hashDiff(diff);
    const cacheKey = computeCacheKey({
      scope,
      evidenceHash,
      diffHash,
      worktreeFingerprint: scope.worktreeFingerprint,
      promptVersion: BRANCH_PROMPT_VERSION,
      validatorVersion: RESULT_VALIDATOR_VERSION,
      provider: base.providerName,
      model: base.model,
      excludedUserInputIds: request.excludedUserInputIds || [],
      excludedRecordIds: request.excludedRecordIds || [],
      selectedMaterialIds,
    });
    const previewHash = computePreviewHash(cacheKey, prompts.user, request.excludedUserInputIds || [], request.excludedRecordIds || []);
    const stats = buildStats(base, retrieval.totalCharacters, retrieval.omitted + validation.invalid.length, diff.truncatedFiles.length > 0 || retrieval.truncated);
    const preview: WhyWeaveIntent.IntentPreview = {
      previewHash,
      confirmationToken: '',
      scope,
      stats,
      generatedAt: new Date().toISOString(),
      payloadCharacters: prompts.user.length,
      evidence: validated.map((chunk) => ({
        id: chunk.id,
        type: chunk.type,
        title: chunk.title,
        path: chunk.path,
        roundIndex: chunk.roundIndex,
        characters: chunk.content.length,
      })),
      truncated: stats.truncated,
      ignoredFiles: [
        ...diff.truncatedFiles,
        ...diff.excluded.filter((item) => item.reason !== 'binary_or_empty').map((item) => item.path),
      ].slice(0, 60),
      secretFindings,
    };
    return {
      scope,
      diff,
      units,
      evidence: validated,
      prompts,
      payloadText: prompts.user,
      cacheKey,
      previewHash,
      evidenceHash,
      diffHash,
      stats,
      preview,
      model: base.model,
      provider: base.providerName,
      invalidEvidenceCount: validation.invalid.length,
    };
  }

  // 输入请求，构建不含检索与提示词的基础快照（范围、Diff、原始证据、哈希与模型身份）。
  private async prepareBase(request: WhyWeaveIntent.IntentPreviewRequest, requireConfig = false): Promise<{
    scope: WhyWeaveIntent.BranchScope;
    diff: Awaited<ReturnType<typeof buildBranchDiff>>;
    units: ChangeUnit[];
    allChunks: WhyWeaveIntent.EvidenceChunk[];
    materials: MaterialsStore;
    eventsById: Map<string, Awaited<ReturnType<typeof readCaptureEvents>>[number]>;
    statsInput: { documents: number; discardedEvents: number; unassociatedEvents: number };
    selectedMaterialIds: string[];
    providerName: string;
    model: string;
    cacheKey: string;
  }> {
    if (!isSafeSpaceId(request.spaceId)) throw serviceError('INVALID_SPACE', '项目空间标识无效。');
    const roots = await this.resolveSpaceRoots(request.spaceId);
    if (!roots || roots.length === 0) throw serviceError('NO_REPOSITORIES', '当前项目空间没有可分析的 Git 仓库。');
    const scopeOptions = {
      baseRef: typeof request.baseRef === 'string' ? request.baseRef : undefined,
      baseRefByRepository: request.baseRefByRepository,
      includeUncommitted: Boolean(request.includeUncommitted),
      includeUntracked: Boolean(request.includeUntracked),
    };
    const scope = await resolveBranchScope(request.spaceId, roots, scopeOptions);
    const readyRepos = scope.repositories.filter((repo) => repo.state === 'ready');
    if (readyRepos.length === 0) {
      const message = scope.repositories.map((repo) => `${repo.name}: ${repo.message || repo.state}`).join('；') || '没有可分析的分支范围。';
      throw serviceError('NO_ACTIVE_SCOPE', message, scope);
    }
    const diff = await buildBranchDiff(scope, {
      includeUncommitted: scopeOptions.includeUncommitted,
      includeUntracked: scopeOptions.includeUntracked,
    });
    scope.worktreeFingerprint = diff.worktreeFingerprint;
    const units = await extractChangeUnits(diff, this.symbolLookup);
    const materials = new MaterialsStore(this.userDataDirectory, request.spaceId);
    const materialEvidence = await collectMaterialEvidence(materials, request.selectedMaterialIds);
    const events = await readCaptureEvents(path.join(this.captureV1Directory, 'events'));
    const association = await associateEvents(events, scope);
    const eventsById = new Map(association.associated.map((item) => [item.event.eventId, item.event]));
    const userInputs = collectUserInputEvidence(association.associated);
    const authorNotes = collectAuthorNoteEvidence(association.associated);
    const comments = await collectCommentEvidence(diff);
    const commits = await collectCommitEvidence(scope);
    const allChunks = [...materialEvidence.chunks, ...userInputs, ...authorNotes, ...comments, ...commits];
    let providerName = 'unconfigured';
    let model = '';
    try {
      const config = await this.provider.getConfig();
      providerName = config.provider || 'openai-compatible';
      model = config.model;
    } catch (error) {
      if (requireConfig) throw error;
      // 读取状态时允许未配置模型，缓存键使用 unconfigured 标识。
    }
    const cacheKey = computeCacheKey({
      scope,
      evidenceHash: hashEvidence(allChunks),
      diffHash: hashDiff(diff),
      worktreeFingerprint: scope.worktreeFingerprint,
      promptVersion: BRANCH_PROMPT_VERSION,
      validatorVersion: RESULT_VALIDATOR_VERSION,
      provider: providerName,
      model,
      excludedUserInputIds: request.excludedUserInputIds || [],
      excludedRecordIds: request.excludedRecordIds || [],
      selectedMaterialIds: materialEvidence.materialIds,
    });
    return {
      scope,
      diff,
      units,
      allChunks,
      materials,
      eventsById,
      statsInput: {
        documents: materialEvidence.documents,
        discardedEvents: association.discarded,
        unassociatedEvents: association.unassociated,
      },
      selectedMaterialIds: materialEvidence.materialIds,
      providerName,
      model,
      cacheKey,
    };
  }

  // 输入分支范围与当前缓存键，读取最近结果并按缓存键一致性标记 ready 或 stale。
  private async buildState(scope: WhyWeaveIntent.BranchScope, cacheKey: string): Promise<WhyWeaveIntent.IntentStateResponse> {
    const latest = await this.resultStore.readLatest(scope.scopeId);
    if (!latest) return { scope, result: null, preview: null };
    if (latest.cacheKey !== cacheKey) {
      return {
        scope,
        result: {
          ...latest,
          status: 'stale',
          staleReasons: ['scope_evidence_or_model_changed'],
          scope,
        },
        preview: null,
      };
    }
    return { scope, result: { ...latest, status: 'ready', staleReasons: [] }, preview: null };
  }

  // 输入项目空间 ID，获取或创建该空间的 SQLite 证据索引存储。
  private getIndexStore(spaceId: string): EvidenceIndexStore {
    const existing = this.indexStores.get(spaceId);
    if (existing) return existing;
    const spaceKey = createHash('sha256').update(spaceId).digest('hex').slice(0, 24);
    const dbPath = path.join(this.userDataDirectory, 'intent-index', 'v1', spaceKey, 'evidence.sqlite');
    const store = new EvidenceIndexStore(dbPath);
    store.open();
    this.indexStores.set(spaceId, store);
    return store;
  }

  // 输入更新事件，调用主进程注入的通知函数通知 renderer。
  private emitUpdate(event: WhyWeaveIntent.IntentUpdatedEvent): void {
    if (!this.notify) return;
    try {
      this.notify(event);
    } catch {
      // 通知失败不影响主流程。
    }
  }
}

// 输入基础快照与检索统计，构造预览和结果共享的 EvidenceStats。
function buildStats(
  base: { allChunks: WhyWeaveIntent.EvidenceChunk[]; diff: { included: string[] }; statsInput: { documents: number; discardedEvents: number; unassociatedEvents: number } },
  totalCharacters: number,
  omittedCandidates: number,
  truncated: boolean,
): WhyWeaveIntent.EvidenceStats {
  const countType = (type: WhyWeaveIntent.EvidenceType): number =>
    base.allChunks.filter((chunk) => chunk.type === type).length;
  return {
    documents: base.statsInput.documents,
    userInputs: countType('user_input'),
    authorNotes: countType('author_note'),
    comments: countType('comment'),
    commits: countType('commit'),
    codeFiles: base.diff.included.length,
    discardedEvents: base.statsInput.discardedEvents,
    unassociatedEvents: base.statsInput.unassociatedEvents,
    truncated,
    omittedCandidates,
    totalCharacters,
  };
}

// 输入错误信息与可选作用域，创建带 code 与 scope 的 ServiceError。
function serviceError(code: string, message: string, scope?: WhyWeaveIntent.BranchScope): ServiceError {
  const error = new Error(message) as ServiceError;
  error.code = code;
  error.scope = scope;
  return error;
}

// 输入未知错误，判断是否为带 code 的 ServiceError。
function isServiceError(error: unknown): error is ServiceError {
  return error instanceof Error && typeof (error as ServiceError).code === 'string';
}

// 输入未知错误，转换为失败的 IPC 返回结构。
function serviceErrorResult(error: unknown): { ok: false; message: string; state?: WhyWeaveIntent.IntentStateResponse } {
  const message = error instanceof Error ? error.message : '分支意图推断操作失败。';
  if (isServiceError(error) && error.scope) {
    return { ok: false, message, state: { scope: error.scope, result: null, preview: null } };
  }
  return { ok: false, message };
}

// 输入未知值，校验项目空间标识为安全的单段名称。
export function isSafeSpaceId(value: unknown): value is string {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 200
    && value !== '.'
    && value !== '..'
    && !/[\u0000-\u001f/\\]/.test(value);
}

// 创建表示任务被取消的 Error。
function abortError(): Error {
  const error = new Error('已取消分支意图推断。');
  error.name = 'AbortError';
  return error;
}

// 输入未知错误，判断是否由 AbortSignal 取消引起。
function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'Abort');
}

// 输入当前 maxTokens 配置，返回截断重试时临时提高后的输出 token 上限；已无处提升时返回 null。
function computeTruncationRetryMaxTokens(current: number | undefined): number | null {
  const safeCurrent = typeof current === 'number' && Number.isFinite(current) && current > 0
    ? Math.round(current)
    : 0;
  const boosted = Math.min(
    TRUNCATION_RETRY_MAX_TOKENS,
    Math.max(safeCurrent * 2, TRUNCATION_RETRY_MIN_TOKENS),
  );
  return boosted > safeCurrent ? boosted : null;
}

// 生成唯一的十六进制历史推断标识：时间戳前缀便于同毫秒排序，随机后缀避免重复。
function createHistoryId(): string {
  return `${Date.now().toString(16).padStart(12, '0')}${randomBytes(6).toString('hex')}`;
}

// 输入未知分页偏移量，返回非负整数偏移，最大限制为一百万。
function normalizeOffset(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.floor(value), 1_000_000);
}

// 输入未知分页大小，返回 1 到 50 之间的整数，非法或未提供时默认 10。
function normalizeLimit(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 10;
  return Math.min(Math.max(Math.floor(value), 1), 50);
}
