// 创建时间：2026-12-18
// 创建者：pj
// 作用：分支意图推断与项目资料的经典脚本界面控制器，负责预览、确认、生成、取消、结果展示与代码定位。

(function attachBranchIntentUi(globalObject: Window & typeof globalThis): void {
  'use strict';

  type ViewKind = 'change' | 'materials';

  interface IntentSpaceRepository {
    path?: string;
    name?: string;
  }

  interface IntentSpace {
    directoryName?: string;
    name?: string;
    repositories?: IntentSpaceRepository[];
  }

  interface IntentApi {
    previewIntentScope(payload: WhyWeaveIntent.IntentPreviewRequest): Promise<IntentPreviewResponse>;
    getIntentInference(payload: WhyWeaveIntent.IntentPreviewRequest): Promise<IntentStateCallResponse>;
    generateIntentInference(payload: WhyWeaveIntent.IntentGenerateRequest): Promise<IntentGenerateResponse>;
    cancelIntentInference(payload: WhyWeaveIntent.IntentCancelRequest): Promise<IntentCancelResponse>;
    listIntentInferenceHistory(payload: WhyWeaveIntent.IntentHistoryRequest): Promise<IntentHistoryResponse>;
    listIntentMaterials(payload: { spaceId: string }): Promise<IntentMaterialsResponse>;
    uploadIntentMaterials(payload: { spaceId: string; filePaths?: string[]; overwrite?: boolean }): Promise<IntentMaterialsResponse>;
    deleteIntentMaterial(payload: { spaceId: string; id: string }): Promise<IntentMaterialsResponse>;
    onIntentInferenceUpdated?(callback: (update: WhyWeaveIntent.IntentUpdatedEvent) => void): () => void;
  }

  interface IntentPreviewResponse {
    ok: boolean;
    preview?: WhyWeaveIntent.IntentPreview;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
    blocked?: boolean;
  }

  interface IntentStateCallResponse {
    ok: boolean;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
  }

  interface IntentGenerateResponse {
    ok: boolean;
    state?: WhyWeaveIntent.IntentStateResponse;
    message?: string;
    code?: string;
  }

  interface IntentCancelResponse {
    ok: boolean;
    cancelled?: boolean;
    message?: string;
  }

  interface IntentHistoryResponse {
    ok: boolean;
    items?: WhyWeaveIntent.IntentResult[];
    total?: number;
    hasMore?: boolean;
    message?: string;
  }

  interface IntentMaterialsResponse {
    ok: boolean;
    materials?: WhyWeaveIntent.ProjectMaterial[];
    message?: string;
    requiresOverwriteConfirmation?: boolean;
    conflicts?: string[];
    filePaths?: string[];
  }

  interface CodeLocation {
    repoRoot?: string;
    path: string;
    lineStart: number;
    lineEnd: number;
  }

  interface BranchIntentMountOptions {
    view: ViewKind;
    space: IntentSpace | null;
    api: IntentApi;
    translate(text: string, params?: unknown[]): string;
    changeContainer: HTMLElement | null;
    materialsContainer: HTMLElement | null;
    openCodeLocation?(location: CodeLocation): void | Promise<void>;
  }

  interface BranchIntentController {
    mount(options: BranchIntentMountOptions): void;
    dispose(): void;
  }

  interface ScopeOptionsState {
    includeUncommitted: boolean;
    includeUntracked: boolean;
    baseRefByRepository: Record<string, string>;
  }

  interface ChangeUiState {
    options: ScopeOptionsState;
    data: WhyWeaveIntent.IntentStateResponse | null;
    preview: WhyWeaveIntent.IntentPreview | null;
    loading: boolean;
    running: boolean;
    cancelling: boolean;
    blocked: boolean;
    error: string;
    message: string;
    history: WhyWeaveIntent.IntentResult[];
    historyTotal: number;
    historyHasMore: boolean;
    historyLoading: boolean;
    historyLoaded: boolean;
    historyError: string;
    selectedHistoryId: string;
    materialSelection: string[];
    materialSelectionReady: boolean;
  }

  interface MaterialsUiState {
    items: WhyWeaveIntent.ProjectMaterial[];
    loaded: boolean;
    loading: boolean;
    uploading: boolean;
    deletingId: string;
    error: string;
    message: string;
  }

  interface BranchIntentGlobal {
    WhyWeaveBranchIntent?: BranchIntentController;
  }

  const HISTORY_PAGE_SIZE = 10;
  let latestOptions: BranchIntentMountOptions | null = null;
  let activeView: ViewKind = 'change';
  let currentSpaceId = '';
  let unsubscribeUpdates: (() => void) | null = null;
  let changeRequestToken = 0;
  let historyRequestToken = 0;
  let materialsRequestToken = 0;
  let modalCleanup: (() => void) | null = null;
  let changeState: ChangeUiState = createChangeState();
  let materialsState: MaterialsUiState = createMaterialsState();

  // 创建切换项目空间时使用的初始分支推断界面状态。
  function createChangeState(): ChangeUiState {
    return {
      options: { includeUncommitted: false, includeUntracked: false, baseRefByRepository: {} },
      data: null,
      preview: null,
      loading: false,
      running: false,
      cancelling: false,
      blocked: false,
      error: '',
      message: '',
      history: [],
      historyTotal: 0,
      historyHasMore: false,
      historyLoading: false,
      historyLoaded: false,
      historyError: '',
      selectedHistoryId: '',
      materialSelection: [],
      materialSelectionReady: false,
    };
  }

  // 创建切换项目空间时使用的初始项目资料界面状态。
  function createMaterialsState(): MaterialsUiState {
    return {
      items: [],
      loaded: false,
      loading: false,
      uploading: false,
      deletingId: '',
      error: '',
      message: '',
    };
  }

  // 输入中文源文案与可选占位符参数，返回当前语言的界面文案。
  function t(text: string, params?: unknown[]): string {
    if (!text) return '';
    const translator = latestOptions?.translate;
    return translator ? translator(text, params) : text;
  }

  // 输入标签名、类名与可选文本，创建带安全文本节点的 DOM 元素。
  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className = '',
    text?: string,
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 输入父容器与若干子节点，忽略空节点后依次追加。
  function appendNodes(parent: HTMLElement, ...children: Array<Node | null | undefined | false>): void {
    for (const child of children) {
      if (child) parent.append(child);
    }
  }

  // 输入按钮文案、样式类与点击处理函数，创建统一风格的按钮。
  function actionButton(
    label: string,
    className: string,
    onClick: () => void,
    disabled = false,
  ): HTMLButtonElement {
    const button = el('button', className, label);
    button.type = 'button';
    button.disabled = disabled;
    button.addEventListener('click', onClick);
    return button;
  }

  // 翻译后端返回的提示文本，支持单个文案以及“仓库名: 文案”按分号拼接的组合状态。
  // 输入：raw 后端原始文案；输出：当前语言文案，无法识别时返回原文。
  function localizeServerMessage(raw: string): string {
    const text = String(raw || '');
    if (!text) return '';
    const direct = t(text);
    if (direct !== text) return direct;
    if (!/[\u3400-\u9fff]/.test(text)) return text;
    if (t('当前分支与基线一致。') === '当前分支与基线一致。') return text;
    return text.split('；').map((part) => {
      const trimmed = part.trim();
      const match = /^([^:：]+)[:：]\s*([\s\S]+)$/.exec(trimmed);
      if (!match) return t(trimmed);
      return `${match[1].trim()}: ${t(match[2].trim())}`;
    }).join('; ');
  }

  // 输入错误或提示文本，翻译后创建状态提示块并可附带重试按钮。
  function statusBox(kind: 'error' | 'info' | 'warning', text: string, retry?: () => void): HTMLElement {
    const box = el('div', `intent-status intent-status-${kind}`);
    box.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    const copy = el('span', 'intent-status-text', localizeServerMessage(text));
    box.append(copy);
    if (retry) {
      box.append(actionButton(t('重试'), 'intent-button intent-button-small', retry));
    }
    return box;
  }

  // 输入 ISO 时间与格式选项，返回本地化的时间文本；非法时间原样返回。
  function formatTime(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    try {
      return date.toLocaleString(undefined, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return value;
    }
  }

  // 输入字节数，返回紧凑的文件大小文本。
  function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // 输入路径，返回末尾目录或文件名。
  function baseName(value: string | undefined): string {
    if (!value) return '';
    const parts = value.split(/[\\/]/).filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1] : value;
  }

  // 输入仓库状态，返回界面展示用的状态中文文案键。
  function repositoryStateLabel(state: WhyWeaveIntent.RepositoryState): string {
    switch (state) {
      case 'ready':
        return '可分析';
      case 'no_changes':
        return '无变更';
      case 'no_base':
        return '缺少基线';
      case 'detached':
        return 'detached HEAD';
      case 'not_git':
        return '非 Git 仓库';
      default:
        return '解析失败';
    }
  }

  // 输入基线来源，返回中文说明文案键。
  function baselineSourceLabel(source: WhyWeaveIntent.ScopeRepository['baselineSource']): string {
    switch (source) {
      case 'origin_head':
        return '远端默认分支';
      case 'main':
        return '本地 main';
      case 'master':
        return '本地 master';
      case 'user':
        return '手动指定';
      default:
        return '未确定';
    }
  }

  // 输入证据类型，返回界面展示来源类别的中文文案键。
  function evidenceTypeLabel(type: WhyWeaveIntent.EvidenceType): string {
    switch (type) {
      case 'project_doc':
        return '项目资料';
      case 'user_input':
        return '每轮用户输入';
      case 'author_note':
        return '作者说明';
      case 'comment':
        return '代码注释';
      case 'commit':
        return '提交信息';
      default:
        return '代码 Diff';
    }
  }

  // 输入结论依据，返回界面徽标文案键。
  function basisLabel(basis: WhyWeaveIntent.Basis): string {
    if (basis === 'evidence') return '证据支持';
    if (basis === 'mixed') return '部分证据';
    return '自主推断';
  }

  // 输入支持度，返回界面徽标文案键。
  function supportLabel(support: WhyWeaveIntent.Support): string {
    switch (support) {
      case 'direct':
        return '直接支持';
      case 'indirect':
        return '间接支持';
      case 'conflict':
        return '证据冲突';
      default:
        return '无直接证据';
    }
  }

  // 输入置信度，返回界面徽标文案键。
  function confidenceLabel(confidence: WhyWeaveIntent.Confidence): string {
    if (confidence === 'high') return '高置信';
    if (confidence === 'low') return '低置信';
    return '中置信';
  }

  // 输入证据关联方式，返回界面展示的来源关联说明。
  function associationLabel(association: WhyWeaveIntent.Association | undefined): string {
    if (association === 'branch_exact') return t('分支精确关联');
    if (association === 'session_linked') return t('同会话关联');
    return '';
  }

  // 输入当前空间信息与视图，判断是否需要先重置界面状态。
  function ensureSpaceState(space: IntentSpace): string {
    const spaceId = typeof space?.directoryName === 'string' ? space.directoryName : '';
    if (spaceId !== currentSpaceId) {
      closeModal();
      currentSpaceId = spaceId;
      changeRequestToken += 1;
      historyRequestToken += 1;
      materialsRequestToken += 1;
      changeState = createChangeState();
      materialsState = createMaterialsState();
    }
    return spaceId;
  }

  // 输入挂载选项，确保只订阅一次主进程的推断状态更新事件。
  function ensureUpdateSubscription(api: IntentApi): void {
    if (unsubscribeUpdates || typeof api.onIntentInferenceUpdated !== 'function') return;
    const unsubscribe = api.onIntentInferenceUpdated((update) => handleIntentUpdated(update));
    if (typeof unsubscribe === 'function') unsubscribeUpdates = unsubscribe;
  }

  // 输入主进程推送的推断状态更新，刷新当前空间的分支面板与运行状态。
  function handleIntentUpdated(update: WhyWeaveIntent.IntentUpdatedEvent): void {
    if (!update || update.spaceId !== currentSpaceId) return;
    if (update.status === 'running') {
      changeState.running = true;
      changeState.cancelling = false;
      changeState.loading = false;
      changeState.blocked = false;
      changeState.error = '';
      changeState.message = '';
      changeState.preview = null;
      renderChange();
      return;
    }
    if (update.status === 'ready') {
      changeState.running = false;
      changeState.cancelling = false;
      changeState.preview = null;
      void loadChangeState(true);
      return;
    }
    if (update.status === 'cancelled') {
      changeState.running = false;
      changeState.cancelling = false;
      changeState.preview = null;
      changeState.message = t('已取消分支意图推断。');
      void loadChangeState(true);
      return;
    }
    if (update.status === 'stale') {
      changeState.running = false;
      changeState.cancelling = false;
      changeState.preview = null;
      changeState.message = t('分支范围或证据已变化，结果已过期，请重新生成。');
      void loadChangeState(true);
      return;
    }
    changeState.running = false;
    changeState.cancelling = false;
    changeState.preview = null;
    changeState.error = update.error || t('分支意图推断失败。');
    void loadChangeState(true);
  }

  // 输入当前状态，构造只包含当前空间、范围选项与所选文档资料的预览/状态请求。
  function buildScopeRequest(): WhyWeaveIntent.IntentPreviewRequest {
    const request: WhyWeaveIntent.IntentPreviewRequest = {
      spaceId: currentSpaceId,
      includeUncommitted: changeState.options.includeUncommitted,
      includeUntracked: changeState.options.includeUntracked,
    };
    if (changeState.materialSelectionReady) {
      request.selectedMaterialIds = changeState.materialSelection.slice();
    }
    const baseRefs = changeState.options.baseRefByRepository;
    const entries = Object.keys(baseRefs)
      .filter((key) => typeof baseRefs[key] === 'string' && baseRefs[key].trim().length > 0)
      .map((key) => [key, baseRefs[key].trim()] as [string, string]);
    if (entries.length > 0) request.baseRefByRepository = Object.fromEntries(entries);
    return request;
  }

  // 输入预览/状态接口返回的 state，合并到当前界面状态并保留独立预览数据。
  function applyIntentState(state: WhyWeaveIntent.IntentStateResponse): void {
    changeState.data = state;
  }

  // 输入范围选项或刷新操作，重新请求分支预览与确认令牌，可选在成功后打开确认弹窗。
  async function loadPreview(openConfirmAfter = false): Promise<void> {
    const options = latestOptions;
    const api = options?.api;
    if (!options || !api || !currentSpaceId) return;
    if (changeState.running) {
      await loadChangeState(false);
      return;
    }
    const token = ++changeRequestToken;
    const spaceId = currentSpaceId;
    changeState.loading = true;
    changeState.error = '';
    changeState.message = '';
    changeState.blocked = false;
    changeState.selectedHistoryId = '';
    renderChange();
    try {
      const response = await api.previewIntentScope(buildScopeRequest());
      if (token !== changeRequestToken || spaceId !== currentSpaceId) return;
      changeState.loading = false;
      if (response.state) applyIntentState(response.state);
      if (!response.ok || !response.preview) {
        changeState.preview = null;
        changeState.error = response.message || t('预览分支范围失败，请重试。');
        renderChange();
        return;
      }
      const preview = response.preview;
      const blocked = Boolean(response.blocked)
        || preview.secretFindings.length > 0
        || !preview.confirmationToken;
      changeState.preview = preview;
      changeState.blocked = blocked;
      changeState.message = blocked ? (response.message || t('发送内容命中密钥模式，已阻止生成。')) : '';
      if (!changeState.data) {
        changeState.data = { scope: preview.scope, result: null, preview: null };
      } else {
        changeState.data = { ...changeState.data, scope: preview.scope };
      }
      renderChange();
      if (openConfirmAfter && !blocked) openConfirmModal();
    } catch (error) {
      if (token !== changeRequestToken || spaceId !== currentSpaceId) return;
      changeState.loading = false;
      changeState.preview = null;
      changeState.error = error instanceof Error ? error.message : t('预览分支范围失败，请重试。');
      renderChange();
    }
  }

  // 输入是否清除失效令牌，读取当前分支状态与最近结果并刷新结果区；已有错误提示时保留。
  async function loadChangeState(clearPreview: boolean): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId) return;
    if (clearPreview) changeState.preview = null;
    changeState.selectedHistoryId = '';
    const token = ++changeRequestToken;
    const spaceId = currentSpaceId;
    changeState.loading = true;
    renderChange();
    try {
      const response = await api.getIntentInference(buildScopeRequest());
      if (token !== changeRequestToken || spaceId !== currentSpaceId) return;
      changeState.loading = false;
      if (response.ok && response.state) {
        applyIntentState(response.state);
        if (clearPreview) void loadHistory(true);
      } else if (!response.ok) {
        if (response.state) applyIntentState(response.state);
        if (!changeState.error) changeState.error = response.message || t('读取分支意图状态失败。');
      }
      renderChange();
    } catch (error) {
      if (token !== changeRequestToken || spaceId !== currentSpaceId) return;
      changeState.loading = false;
      if (!changeState.error) {
        changeState.error = error instanceof Error ? error.message : t('读取分支意图状态失败。');
      }
      renderChange();
    }
  }

  // 使用当前预览令牌发起生成请求，处理成功、令牌失效、取消与失败后的状态回填。
  async function startGenerate(): Promise<void> {
    const api = latestOptions?.api;
    const preview = changeState.preview;
    if (!api || !preview || !preview.confirmationToken || changeState.running || changeState.cancelling) return;
    const spaceId = currentSpaceId;
    const payload: WhyWeaveIntent.IntentGenerateRequest = {
      ...buildScopeRequest(),
      confirmationToken: preview.confirmationToken,
    };
    closeModal();
    changeState.running = true;
    changeState.cancelling = false;
    changeState.blocked = false;
    changeState.error = '';
    changeState.message = '';
    changeState.preview = null;
    renderChange();
    try {
      const response = await api.generateIntentInference(payload);
      if (spaceId !== currentSpaceId) return;
      changeState.running = false;
      changeState.selectedHistoryId = '';
      if (response.state) applyIntentState(response.state);
      if (response.ok) {
        changeState.error = '';
        void loadHistory(true);
        renderChange();
        return;
      }
      if (response.code === 'CANCELLED') {
        changeState.message = t('已取消分支意图推断。');
      } else {
        changeState.error = response.message || t('分支意图推断失败。');
      }
      if (!response.state) await loadChangeState(true);
      else renderChange();
    } catch (error) {
      if (spaceId !== currentSpaceId) return;
      changeState.running = false;
      changeState.error = error instanceof Error ? error.message : t('分支意图推断失败。');
      renderChange();
    }
  }

  // 请求取消当前空间的运行任务；若主进程返回没有运行任务则立即更新界面提示。
  async function cancelGeneration(): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId || changeState.cancelling) return;
    const spaceId = currentSpaceId;
    changeState.cancelling = true;
    changeState.error = '';
    renderChange();
    try {
      const response = await api.cancelIntentInference({ spaceId });
      if (spaceId !== currentSpaceId) return;
      if (!response.ok) {
        changeState.error = response.message || t('取消分支意图推断失败。');
      } else if (!response.cancelled) {
        changeState.running = false;
        changeState.message = t('当前没有正在运行的推断任务。');
      }
    } catch (error) {
      if (spaceId !== currentSpaceId) return;
      changeState.error = error instanceof Error ? error.message : t('取消分支意图推断失败。');
    }
    if (spaceId === currentSpaceId) {
      changeState.cancelling = false;
      renderChange();
    }
  }

  // 输入当前状态，返回分支范围（优先使用最新状态中的范围）。
  function currentScope(): WhyWeaveIntent.BranchScope | null {
    return changeState.data?.scope || changeState.preview?.scope || null;
  }

  // 输入当前状态，返回已生成或过期的推断结果。
  function currentResult(): WhyWeaveIntent.IntentResult | null {
    return changeState.data?.result || null;
  }

  // 输入结果，返回用于列表选中与去重的历史标识；旧结果缺少 historyId 时以缓存键与时间回退。
  function historyKey(result: WhyWeaveIntent.IntentResult): string {
    return result.historyId || `${result.cacheKey}:${result.generatedAt}`;
  }

  // 返回当前在历史列表中选中的结果；未选中或已不在加载列表时返回 null。
  function selectedHistoryResult(): WhyWeaveIntent.IntentResult | null {
    if (!changeState.selectedHistoryId) return null;
    return changeState.history.find((item) => historyKey(item) === changeState.selectedHistoryId) || null;
  }

  // 输入当前空间分页参数，读取历史推断结果首屏或追加下一页，并在切换空间后丢弃过期响应。
  async function loadHistory(reset: boolean): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId) return;
    if (typeof api.listIntentInferenceHistory !== 'function') {
      changeState.historyLoaded = true;
      return;
    }
    if (!reset && (changeState.historyLoading || !changeState.historyHasMore)) return;
    const token = ++historyRequestToken;
    const spaceId = currentSpaceId;
    const offset = reset ? 0 : changeState.history.length;
    changeState.historyLoading = true;
    changeState.historyError = '';
    if (reset) {
      changeState.history = [];
      changeState.historyTotal = 0;
      changeState.historyHasMore = false;
      changeState.historyLoaded = false;
      changeState.selectedHistoryId = '';
    }
    renderChange();
    try {
      const response = await api.listIntentInferenceHistory({
        spaceId,
        offset,
        limit: HISTORY_PAGE_SIZE,
      });
      if (token !== historyRequestToken || spaceId !== currentSpaceId) return;
      changeState.historyLoading = false;
      changeState.historyLoaded = true;
      if (!response.ok) {
        changeState.historyError = response.message || t('读取历史推断结果失败。');
        renderChange();
        return;
      }
      const incoming = Array.isArray(response.items) ? response.items : [];
      const merged = reset ? [] : changeState.history.slice();
      const seen = new Set(merged.map(historyKey));
      for (const item of incoming) {
        if (!item || seen.has(historyKey(item))) continue;
        seen.add(historyKey(item));
        merged.push(item);
      }
      changeState.history = merged;
      changeState.historyTotal = typeof response.total === 'number' ? response.total : merged.length;
      changeState.historyHasMore = response.hasMore === true;
      renderChange();
    } catch (error) {
      if (token !== historyRequestToken || spaceId !== currentSpaceId) return;
      changeState.historyLoading = false;
      changeState.historyLoaded = true;
      changeState.historyError = error instanceof Error ? error.message : t('读取历史推断结果失败。');
      renderChange();
    }
  }

  // 输入历史条目标识，切换选中状态并重新渲染；选中后将结果区滚动到可视范围。
  function selectHistoryResult(identity: string): void {
    changeState.selectedHistoryId = changeState.selectedHistoryId === identity ? '' : identity;
    renderChange();
    if (changeState.selectedHistoryId) {
      const resultNode = latestOptions?.changeContainer?.querySelector('.intent-result');
      if (resultNode instanceof HTMLElement) resultNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  // 清除历史结果选中，回到当前分支的最近推断结果展示。
  function clearSelectedHistory(): void {
    changeState.selectedHistoryId = '';
    renderChange();
  }

  // 输入选项，切换当前视图并渲染对应面板；空间变化时加载首屏数据。
  function mount(options: BranchIntentMountOptions): void {
    latestOptions = options;
    activeView = options.view;
    const space = options.space;
    if (!space || typeof space.directoryName !== 'string' || !space.directoryName) {
      currentSpaceId = '';
      closeModal();
      changeState = createChangeState();
      materialsState = createMaterialsState();
      if (options.changeContainer) options.changeContainer.replaceChildren();
      if (options.materialsContainer) options.materialsContainer.replaceChildren();
      return;
    }
    const previousSpaceId = currentSpaceId;
    const spaceId = ensureSpaceState(space);
    ensureUpdateSubscription(options.api);
    if (options.view === 'change') {
      renderChange();
      if (changeState.running) void loadChangeState(false);
      else void loadPreview(false);
      if (!changeState.historyLoaded && !changeState.historyLoading) void loadHistory(true);
      if (!materialsState.loaded && !materialsState.loading) void loadMaterials();
      return;
    }
    if (previousSpaceId !== spaceId) {
      void loadMaterials();
    } else {
      renderMaterials();
      if (!materialsState.loaded) void loadMaterials();
    }
  }

  // 从主进程读取当前空间的项目资料列表，同步推断文档选择并刷新当前视图。
  async function loadMaterials(): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId) return;
    const token = ++materialsRequestToken;
    const spaceId = currentSpaceId;
    materialsState.loading = true;
    materialsState.error = '';
    renderChange();
    renderMaterials();
    try {
      const response = await api.listIntentMaterials({ spaceId });
      if (token !== materialsRequestToken || spaceId !== currentSpaceId) return;
      materialsState.loading = false;
      materialsState.loaded = true;
      if (response.ok) {
        const next = Array.isArray(response.materials) ? response.materials : [];
        materialsState.items = next;
        syncMaterialSelection(next, null);
      } else {
        materialsState.error = response.message || t('读取项目资料失败。');
      }
      renderChange();
      renderMaterials();
    } catch (error) {
      if (token !== materialsRequestToken || spaceId !== currentSpaceId) return;
      materialsState.loading = false;
      materialsState.loaded = true;
      materialsState.error = error instanceof Error ? error.message : t('读取项目资料失败。');
      renderChange();
      renderMaterials();
    }
  }

  // 输入最新资料列表与需要自动勾选的新增 ID 集合，同步当前推断文档多选状态；首次加载默认全选，缺失项会被移除。
  function syncMaterialSelection(
    items: WhyWeaveIntent.ProjectMaterial[],
    selectNewIds: Set<string> | null,
  ): void {
    const allIds = items.map((item) => item.id);
    if (!changeState.materialSelectionReady) {
      changeState.materialSelection = allIds.slice();
      changeState.materialSelectionReady = true;
      return;
    }
    const alive = new Set(allIds);
    const selected = changeState.materialSelection.filter((id) => alive.has(id));
    if (selectNewIds) {
      const selectedSet = new Set(selected);
      for (const id of allIds) {
        if (selectNewIds.has(id) && !selectedSet.has(id)) {
          selected.push(id);
          selectedSet.add(id);
        }
      }
    }
    changeState.materialSelection = selected;
  }

  // 调用主进程文件选择器上传 Markdown 项目资料，处理同名覆盖确认、资料选择同步并刷新当前视图。
  async function uploadMaterials(): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId || materialsState.uploading) return;
    const spaceId = currentSpaceId;
    const previous = JSON.stringify(materialsState.items);
    const previousIds = new Set(materialsState.items.map((item) => item.id));
    materialsState.uploading = true;
    materialsState.error = '';
    materialsState.message = '';
    renderChange();
    renderMaterials();
    try {
      let response = await api.uploadIntentMaterials({ spaceId });
      if (spaceId !== currentSpaceId) return;
      if (response.requiresOverwriteConfirmation && Array.isArray(response.filePaths) && response.filePaths.length > 0) {
        const conflicts = Array.isArray(response.conflicts) ? response.conflicts.join('、') : '';
        const confirmed = typeof window.confirm === 'function'
          ? window.confirm(t('会覆盖原有同名文件：{0}。是否继续上传？', [conflicts]))
          : true;
        if (!confirmed) {
          materialsState.uploading = false;
          materialsState.message = t('已取消上传，未覆盖原有同名文件。');
          renderChange();
          renderMaterials();
          return;
        }
        response = await api.uploadIntentMaterials({ spaceId, filePaths: response.filePaths, overwrite: true });
        if (spaceId !== currentSpaceId) return;
      }
      materialsState.uploading = false;
      if (!response.ok) {
        materialsState.error = response.message || t('上传项目资料失败。');
      } else {
        const next = Array.isArray(response.materials) ? response.materials : materialsState.items;
        const newIds = new Set(next.map((item) => item.id).filter((id) => !previousIds.has(id)));
        materialsState.items = next;
        materialsState.loaded = true;
        syncMaterialSelection(next, newIds);
        if (JSON.stringify(materialsState.items) !== previous) {
          materialsState.message = t('项目资料已更新，相关推断结果将在重新预览时标记为过期。');
        }
        if (activeView === 'change') void loadPreview(false);
      }
      renderChange();
      renderMaterials();
    } catch (error) {
      if (spaceId !== currentSpaceId) return;
      materialsState.uploading = false;
      materialsState.error = error instanceof Error ? error.message : t('上传项目资料失败。');
      renderChange();
      renderMaterials();
    }
  }

  // 输入资料记录，经用户确认后调用主进程删除该资料、同步选择状态并刷新当前视图。
  async function deleteMaterial(item: WhyWeaveIntent.ProjectMaterial): Promise<void> {
    const api = latestOptions?.api;
    if (!api || !currentSpaceId || materialsState.deletingId) return;
    const confirmed = typeof window.confirm === 'function'
      ? window.confirm(t('删除项目资料“{0}”？', [item.name]))
      : true;
    if (!confirmed) return;
    const spaceId = currentSpaceId;
    materialsState.deletingId = item.id;
    materialsState.error = '';
    materialsState.message = '';
    renderChange();
    renderMaterials();
    try {
      const response = await api.deleteIntentMaterial({ spaceId, id: item.id });
      if (spaceId !== currentSpaceId) return;
      materialsState.deletingId = '';
      if (response.ok) {
        const next = Array.isArray(response.materials) ? response.materials : materialsState.items;
        materialsState.items = next;
        syncMaterialSelection(next, null);
        materialsState.message = t('已删除项目资料“{0}”。', [item.name]);
      } else {
        materialsState.error = response.message || t('删除项目资料失败。');
      }
      renderChange();
      renderMaterials();
    } catch (error) {
      if (spaceId !== currentSpaceId) return;
      materialsState.deletingId = '';
      materialsState.error = error instanceof Error ? error.message : t('删除项目资料失败。');
      renderChange();
      renderMaterials();
    }
  }

  // 渲染分支意图面板的标题、范围、选项、操作栏与结果；容器缺失时直接返回。
  function renderChange(): void {
    if (activeView !== 'change') return;
    const container = latestOptions?.changeContainer;
    if (!container) return;
    container.replaceChildren();
    if (!currentSpaceId || !latestOptions?.space) {
      container.append(el('p', 'intent-empty', t('请先打开一个项目空间。')));
      return;
    }
    const header = el('div', 'intent-panel-head');
    const titleWrap = el('div', 'intent-panel-title-wrap');
    titleWrap.append(
      el('div', 'intent-panel-title', t('分支意图推断')),
      el(
        'p',
        'intent-panel-desc',
        t('以当前分支相对基线的 merge-base Diff 为事实基准，结合项目资料、Hook 每轮用户输入、作者说明、注释与提交生成带证据的意图说明。'),
      ),
    );
    const refreshButton = actionButton(
      changeState.loading ? t('预览中…') : t('刷新预览'),
      'intent-button',
      () => { void loadPreview(false); },
      changeState.loading || changeState.running,
    );
    header.append(titleWrap, refreshButton);
    container.append(header);

    const scope = currentScope();
    const result = currentResult();
    const historyResult = selectedHistoryResult();
    const displayResult = historyResult || result;
    if (changeState.loading && !scope && !result) {
      container.append(el('p', 'intent-loading', t('正在准备分支范围与证据预览…')));
    }
    if (scope) container.append(buildScopeSection(scope));
    if (currentSpaceId) container.append(buildMaterialSelectionSection());
    if (changeState.error) {
      container.append(statusBox('error', changeState.error, () => { void loadPreview(false); }));
    }
    if (changeState.message) container.append(statusBox('warning', changeState.message));
    if (changeState.blocked) container.append(buildSecretBlock());
    container.append(buildActionBar(result));
    if (displayResult) container.append(buildResultSection(displayResult, Boolean(historyResult)));
    container.append(buildHistorySection());
    if (!scope && !result && !changeState.loading && !changeState.error && changeState.history.length === 0) {
      container.append(el('p', 'intent-empty', t('当前没有可展示的分支范围。')));
    }
  }

  // 输入分支范围，构建仓库列表、基线覆盖输入、包含选项与预览统计区块。
  function buildScopeSection(scope: WhyWeaveIntent.BranchScope): HTMLElement {
    const section = el('section', 'intent-card');
    const head = el('div', 'intent-card-head');
    head.append(
      el('h3', 'intent-card-title', t('当前分支范围')),
      el('span', 'intent-chip', t('{0} 个仓库 · {1} 个文件变更', [
        scope.repositories.length,
        scope.changedFiles,
      ])),
    );
    section.append(head);
    const list = el('div', 'intent-repo-list');
    for (const repo of scope.repositories) list.append(buildRepositoryRow(repo));
    section.append(list);
    section.append(buildScopeOptionsRow());
    const preview = changeState.preview;
    if (preview) {
      const summary = el('div', 'intent-preview-summary');
      const stats = preview.stats;
      summary.append(
        el(
          'span',
          'intent-chip',
          t('预计发送 {0} 条证据 · {1} 字符', [preview.evidence.length, preview.payloadCharacters]),
        ),
        el('span', 'intent-chip', t('项目资料 {0} · 用户输入 {1} · 作者说明 {2}', [
          stats.documents,
          stats.userInputs,
          stats.authorNotes,
        ])),
        el('span', 'intent-chip', t('注释 {0} · 提交 {1} · 代码文件 {2}', [
          stats.comments,
          stats.commits,
          stats.codeFiles,
        ])),
      );
      if (stats.discardedEvents > 0 || stats.unassociatedEvents > 0) {
        summary.append(el('span', 'intent-chip', t('丢弃事件 {0} · 未关联事件 {1}', [
          stats.discardedEvents,
          stats.unassociatedEvents,
        ])));
      }
      if (preview.truncated) {
        summary.append(el('span', 'intent-chip intent-chip-warning', t('内容已按预算截断')));
      }
      if (preview.ignoredFiles.length > 0) {
        summary.append(el('span', 'intent-chip', t('忽略/截断文件 {0} 个', [preview.ignoredFiles.length])));
      }
      section.append(summary);
    }
    return section;
  }

  // 构建本次推断的文档资料选择卡片：展示已有资料多选、单独上传按钮、刷新、状态提示与空态。
  function buildMaterialSelectionSection(): HTMLElement {
    const section = el('section', 'intent-card intent-doc-select-card');
    const items = materialsState.items;
    const selectedCount = changeState.materialSelection.filter((id) => items.some((item) => item.id === id)).length;
    const head = el('div', 'intent-card-head');
    head.append(
      el('h3', 'intent-card-title', t('推断文档资料')),
      el('span', 'intent-chip', t('已选 {0}/{1}', [selectedCount, items.length])),
    );
    section.append(head);
    section.append(el(
      'p',
      'intent-panel-desc',
      t('选择已有项目资料参与本次意图推断，或单独上传 Markdown 文件；未勾选的资料不会发送给模型，上传同名文件会覆盖原有同名文件。'),
    ));
    const actions = el('div', 'intent-materials-actions intent-doc-select-actions');
    const busy = changeState.loading || changeState.running || changeState.cancelling || materialsState.uploading;
    actions.append(
      actionButton(
        materialsState.uploading ? t('上传中…') : t('单独上传 Markdown'),
        'intent-button',
        () => { void uploadMaterials(); },
        busy,
      ),
      actionButton(
        materialsState.loading ? t('刷新中…') : t('刷新资料'),
        'intent-button',
        () => { void loadMaterials(); },
        busy || materialsState.loading,
      ),
    );
    section.append(actions);
    if (materialsState.error) {
      section.append(statusBox('error', materialsState.error, () => { void loadMaterials(); }));
    }
    if (materialsState.message) section.append(statusBox('info', materialsState.message));
    if (materialsState.loading && items.length === 0) {
      section.append(el('p', 'intent-loading', t('正在读取项目资料…')));
      return section;
    }
    if (items.length === 0) {
      section.append(el('p', 'intent-empty', t('还没有可用的文档资料。可单独上传 Markdown 文件，或前往“项目资料”管理。')));
      return section;
    }
    const list = el('div', 'intent-material-list intent-doc-select-list');
    const checkboxDisabled = busy || materialsState.loading;
    for (const item of items) {
      const row = el('label', 'intent-material-row intent-material-choice');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = changeState.materialSelection.includes(item.id);
      checkbox.disabled = checkboxDisabled;
      checkbox.setAttribute('aria-label', t('使用资料 {0} 参与推断', [item.name]));
      checkbox.addEventListener('change', () => {
        const selection = new Set(changeState.materialSelection);
        if (checkbox.checked) selection.add(item.id);
        else selection.delete(item.id);
        changeState.materialSelection = Array.from(selection);
        changeState.materialSelectionReady = true;
        void loadPreview(false);
      });
      const info = el('div', 'intent-material-info');
      info.append(
        el('strong', 'intent-material-name', item.name),
        el(
          'span',
          'intent-material-meta',
          t('{0} · 上传于 {1}', [formatBytes(item.size), formatTime(item.uploadedAt)]),
        ),
      );
      row.append(checkbox, info);
      list.append(row);
    }
    section.append(list);
    return section;
  }

  // 输入单个仓库范围，构建状态、分支对比、基线覆盖输入与工作区改动提示。
  function buildRepositoryRow(repo: WhyWeaveIntent.ScopeRepository): HTMLElement {
    const row = el('div', `intent-repo-card intent-repo-${repo.state}`);
    const head = el('div', 'intent-repo-head');
    const name = el('strong', 'intent-repo-name', repo.name);
    const badge = el('span', `intent-state-badge is-${repo.state}`, t(repositoryStateLabel(repo.state)));
    const count = el('span', 'intent-repo-count', t('{0} 个文件变更', [repo.changedFiles]));
    head.append(name, badge, count);
    const meta = el('div', 'intent-repo-meta');
    meta.append(
      el('span', 'intent-mono', `${repo.branch || '—'} → ${repo.baseRef || '—'}`),
      el('span', 'intent-repo-meta-sep', '·'),
      el('span', '', t('merge-base：{0}', [repo.mergeBase ? repo.mergeBase.slice(0, 12) : '—'])),
      el('span', 'intent-repo-meta-sep', '·'),
      el('span', '', t('基线来源：{0}', [t(baselineSourceLabel(repo.baselineSource))])),
    );
    row.append(head, meta);
    if (repo.message) row.append(el('p', 'intent-repo-message', t(repo.message)));
    if (!changeState.options.includeUncommitted && repo.hasUncommittedChanges) {
      row.append(el(
        'p',
        'intent-repo-warning',
        t('工作区有未提交改动，当前未包含；勾选“包含未提交改动”后可纳入推断。'),
      ));
    }
    if (!changeState.options.includeUntracked && repo.hasUntrackedFiles) {
      row.append(el(
        'p',
        'intent-repo-warning',
        t('工作区存在未跟踪文件，当前未包含；勾选“包含未跟踪文件”后可纳入推断。'),
      ));
    }
    const field = el('label', 'intent-baseline-field');
    field.append(el('span', 'intent-baseline-label', t('基线分支（可选）')));
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'intent-input';
    input.value = changeState.options.baseRefByRepository[repo.root] || '';
    input.placeholder = repo.baseRef || t('自动识别，如 main');
    input.disabled = changeState.loading || changeState.running || changeState.cancelling;
    input.setAttribute('aria-label', t('仓库 {0} 的基线分支', [repo.name]));
    input.addEventListener('change', () => {
      const value = input.value.trim();
      if (value) changeState.options.baseRefByRepository[repo.root] = value;
      else delete changeState.options.baseRefByRepository[repo.root];
      void loadPreview(false);
    });
    field.append(input);
    row.append(field);
    return row;
  }

  // 构建“包含未提交改动/未跟踪文件”可选项，变更时重新预览并绑定新令牌。
  function buildScopeOptionsRow(): HTMLElement {
    const wrap = el('div', 'intent-scope-options');
    const disabled = changeState.loading || changeState.running || changeState.cancelling;
    const makeCheckbox = (
      checked: boolean,
      label: string,
      onChange: (value: boolean) => void,
    ): HTMLElement => {
      const field = el('label', 'intent-checkbox');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = checked;
      input.disabled = disabled;
      input.addEventListener('change', () => onChange(input.checked));
      field.append(input, el('span', '', t(label)));
      return field;
    };
    wrap.append(
      makeCheckbox(
        changeState.options.includeUncommitted,
        '包含未提交改动',
        (checked) => {
          changeState.options.includeUncommitted = checked;
          void loadPreview(false);
        },
      ),
      makeCheckbox(
        changeState.options.includeUntracked,
        '包含未跟踪文件',
        (checked) => {
          changeState.options.includeUntracked = checked;
          void loadPreview(false);
        },
      ),
      el('span', 'intent-scope-hint', t('默认只分析已提交的分支变更。')),
    );
    return wrap;
  }

  // 构建密钥阻止提示，列出命中的密钥类型与数量。
  function buildSecretBlock(): HTMLElement {
    const findings = changeState.preview?.secretFindings || [];
    const detail = findings
      .map((item) => `${item.kind} × ${item.count}`)
      .join('、');
    const text = detail
      ? t('发送内容命中密钥模式，已阻止生成：{0}', [detail])
      : t('发送内容命中密钥模式，已阻止生成。');
    return statusBox('error', text);
  }

  // 输入当前结果，构建生成/取消按钮与运行状态提示栏。
  function buildActionBar(result: WhyWeaveIntent.IntentResult | null): HTMLElement {
    const bar = el('div', 'intent-action-bar');
    const busy = changeState.loading || changeState.running || changeState.cancelling;
    const hasScope = Boolean(currentScope());
    const previewReady = Boolean(changeState.preview?.confirmationToken) && !changeState.blocked;
    const primaryDisabled = busy || !hasScope || changeState.blocked;
    const label = result ? t('重新生成') : t('生成意图推断');
    const primary = actionButton(
      label,
      'intent-button intent-button-primary',
      () => {
        if (!previewReady) {
          void loadPreview(true);
          return;
        }
        openConfirmModal();
      },
      primaryDisabled,
    );
    bar.append(primary);
    if (changeState.running) {
      const cancel = actionButton(
        changeState.cancelling ? t('正在取消…') : t('取消推断'),
        'intent-button intent-button-danger',
        () => { void cancelGeneration(); },
        changeState.cancelling,
      );
      bar.append(cancel);
    }
    if (changeState.running) {
      bar.append(el('span', 'intent-action-status', t('正在请求第三方模型，可能需要一些时间…')));
    } else if (changeState.loading) {
      bar.append(el('span', 'intent-action-status', t('正在准备分支范围与证据预览…')));
    }
    return bar;
  }

  // 输入推断结果与是否为历史快照，构建目标、摘要、决策、证据引用、不确定项与统计信息区块。
  function buildResultSection(result: WhyWeaveIntent.IntentResult, isHistory = false): HTMLElement {
    const section = el('section', 'intent-result');
    const head = el('div', 'intent-result-head');
    const title = el('h3', 'intent-result-title', t('分支意图说明'));
    const status = isHistory
      ? el('span', 'intent-state-badge is-history', t('历史记录'))
      : el(
        'span',
        `intent-state-badge ${result.status === 'stale' ? 'is-stale' : 'is-ready'}`,
        result.status === 'stale' ? t('已过期') : t('已生成'),
      );
    head.append(title, status);
    section.append(head);
    section.append(el(
      'div',
      'intent-result-meta',
      t('生成于 {0} · {1} / {2}', [formatTime(result.generatedAt), result.provider || '—', result.model || '—']),
    ));
    const badges = el('div', 'intent-result-badges');
    badges.append(el('span', 'intent-chip', t('{0} 个变更文件', [result.scope.changedFiles])));
    for (const repo of result.scope.repositories || []) {
      if (!repo.branch) continue;
      const label = `${repo.name}:${repo.branch}`;
      const chip = el('span', 'intent-chip intent-mono', label);
      chip.title = label;
      badges.append(chip);
    }
    if (result.scope.includeUncommitted) badges.append(el('span', 'intent-chip intent-chip-warning', t('含未提交改动')));
    if (result.scope.includeUntracked) badges.append(el('span', 'intent-chip intent-chip-warning', t('含未跟踪文件')));
    if (result.scope.worktreeFingerprint) {
      badges.append(el('span', 'intent-chip intent-mono', `worktree ${result.scope.worktreeFingerprint.slice(0, 12)}`));
    }
    section.append(badges);
    if (isHistory) {
      const notice = el('div', 'intent-status intent-status-info intent-history-notice');
      notice.append(el('span', 'intent-status-text', t('正在查看历史推断快照，仅反映生成时的分支范围与证据。')));
      notice.append(actionButton(t('返回当前结果'), 'intent-button intent-button-small', clearSelectedHistory));
      section.append(notice);
    }
    if (result.status === 'stale' && !isHistory) {
      const reasonText = result.staleReasons.length > 0 ? `（${result.staleReasons.join('、')}）` : '';
      section.append(statusBox(
        'warning',
        t('分支范围、证据或模型配置已变化，当前结果已过期，请重新生成。{0}', [reasonText]),
      ));
    }
    section.append(buildTextBlock(t('分支目标'), result.goal || t('未记录')));
    section.append(buildTextBlock(t('实现摘要'), result.summary || t('未记录')));

    const decisionHead = el('div', 'intent-section-head');
    decisionHead.append(el('h4', 'intent-section-title', t('关键决策（{0}）', [result.decisions.length])));
    section.append(decisionHead);
    if (result.decisions.length === 0) {
      section.append(el('p', 'intent-empty', t('模型未给出明确决策。')));
    }
    result.decisions.forEach((decision, index) => {
      section.append(buildDecisionCard(decision, index));
    });
    if (result.uncertainties.length > 0) {
      const uncertainty = el('div', 'intent-uncertainties');
      uncertainty.append(el('h4', 'intent-section-title', t('不确定项')));
      const list = el('ul', 'intent-uncertainty-list');
      for (const item of result.uncertainties) list.append(el('li', '', item));
      uncertainty.append(list);
      section.append(uncertainty);
    }
    section.append(buildStatsFooter(result));
    return section;
  }

  // 构建按生成时间倒序的历史推断列表、加载更多按钮与对应空/错误/加载状态。
  function buildHistorySection(): HTMLElement {
    const section = el('section', 'intent-card intent-history');
    const head = el('div', 'intent-card-head');
    head.append(el('h3', 'intent-card-title', t('历史推断结果')));
    if (changeState.historyLoaded) {
      const shown = changeState.history.length;
      const total = Math.max(changeState.historyTotal, shown);
      head.append(el('span', 'intent-chip', t('已显示 {0} / {1} 条', [shown, total])));
    }
    section.append(head);
    section.append(el(
      'p',
      'intent-history-desc',
      t('按生成时间倒序，默认展示最近 10 条；每次成功生成都会保存历史快照。'),
    ));
    if (changeState.historyError) {
      section.append(statusBox(
        'error',
        changeState.historyError,
        () => { void loadHistory(changeState.history.length === 0); },
      ));
    }
    if (changeState.history.length === 0) {
      if (changeState.historyLoading) section.append(el('p', 'intent-loading', t('正在读取历史推断结果…')));
      else if (!changeState.historyError) section.append(el('p', 'intent-empty', t('还没有历史推断结果。')));
      return section;
    }
    const list = el('div', 'intent-history-list');
    for (const item of changeState.history) list.append(buildHistoryItem(item));
    section.append(list);
    if (changeState.historyHasMore) {
      const more = el('div', 'intent-history-more');
      const remaining = Math.max(0, changeState.historyTotal - changeState.history.length);
      more.append(actionButton(
        changeState.historyLoading ? t('正在加载…') : t('更多（剩余 {0} 条）', [remaining]),
        'intent-button intent-button-small intent-history-more-button',
        () => { void loadHistory(false); },
        changeState.historyLoading,
      ));
      section.append(more);
    } else if (changeState.historyLoading) {
      section.append(el('p', 'intent-loading', t('正在加载…')));
    }
    return section;
  }

  // 输入单条历史推断结果，构建可点击的时间、目标、分支与模型摘要条目。
  function buildHistoryItem(result: WhyWeaveIntent.IntentResult): HTMLElement {
    const identity = historyKey(result);
    const active = changeState.selectedHistoryId === identity;
    const button = el('button', `intent-history-item${active ? ' is-active' : ''}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(active));
    const top = el('div', 'intent-history-top');
    top.append(el('span', 'intent-history-time', formatTime(result.generatedAt)));
    const current = currentResult();
    if (current && historyKey(current) === identity) {
      top.append(el('span', 'intent-chip intent-history-current', t('当前结果')));
    }
    top.append(el(
      'span',
      'intent-history-model intent-mono',
      `${result.provider || '—'} / ${result.model || '—'}`,
    ));
    const goal = el(
      'div',
      'intent-history-goal',
      result.goal || result.summary || t('未命名推断记录'),
    );
    const branches = (result.scope.repositories || [])
      .map((repo) => `${repo.name}:${repo.branch || '—'}`)
      .join(' · ');
    const meta = el('div', 'intent-history-meta', branches || result.summary || '');
    if (result.summary) meta.title = result.summary;
    button.append(top, goal, meta);
    button.addEventListener('click', () => selectHistoryResult(identity));
    return button;
  }

  // 输入标题与文本，构建结果中的目标或摘要文本块。
  function buildTextBlock(title: string, text: string): HTMLElement {
    const block = el('div', 'intent-text-block');
    block.append(el('h4', 'intent-section-title', title));
    block.append(el('p', 'intent-text-body', text));
    return block;
  }

  // 输入单条决策与序号，构建依据徽标、决策正文、代码引用与证据引用。
  function buildDecisionCard(decision: WhyWeaveIntent.IntentDecision, index: number): HTMLElement {
    const card = el('article', `intent-decision intent-basis-${decision.basis}`);
    const head = el('div', 'intent-decision-head');
    head.append(el('span', 'intent-decision-index', `#${index + 1}`));
    const badges = el('div', 'intent-decision-badges');
    badges.append(
      el('span', `intent-badge intent-badge-${decision.basis}`, t(basisLabel(decision.basis))),
      el('span', `intent-badge intent-badge-${decision.support}`, t(supportLabel(decision.support))),
      el('span', `intent-badge intent-badge-${decision.confidence}`, t(confidenceLabel(decision.confidence))),
    );
    head.append(badges);
    card.append(head);
    card.append(el('p', 'intent-decision-text', decision.text));
    if (decision.codeRefs.length > 0) {
      const refs = el('div', 'intent-ref-group');
      refs.append(el('span', 'intent-ref-label', t('代码引用')));
      const list = el('div', 'intent-ref-list');
      for (const ref of decision.codeRefs) {
        const repoName = baseName(ref.repoRoot);
        const label = `${repoName ? `${repoName}/` : ''}${ref.path}:${ref.lineStart}-${ref.lineEnd}`;
        const button = actionButton(label, 'intent-code-link', () => {
          void openCodeRef(ref);
        });
        button.title = t('在代码阅读器中打开 {0}', [label]);
        list.append(button);
      }
      refs.append(list);
      card.append(refs);
    }
    if (decision.evidenceRefs.length > 0) {
      const refs = el('div', 'intent-ref-group');
      refs.append(el('span', 'intent-ref-label', t('证据引用')));
      for (const evidence of decision.evidenceRefs) refs.append(buildEvidenceCard(evidence));
      card.append(refs);
    } else if (decision.basis === 'inference') {
      card.append(el(
        'p',
        'intent-inference-note',
        t('该结论没有直接证据支持，由模型基于代码 Diff 自主推断。'),
      ));
    }
    return card;
  }

  // 输入单条证据引用，构建来源类型、元信息、摘录与可用的代码打开按钮。
  function buildEvidenceCard(evidence: WhyWeaveIntent.EvidenceSnippet): HTMLElement {
    const card = el('div', 'intent-evidence');
    const head = el('div', 'intent-evidence-head');
    head.append(
      el('span', 'intent-evidence-type', t(evidenceTypeLabel(evidence.type))),
      el('strong', 'intent-evidence-title', evidence.title),
    );
    const association = associationLabel(evidence.association);
    if (association) head.append(el('span', 'intent-chip', association));
    card.append(head);
    const metaParts = describeLocator(evidence.locator, evidence.association);
    if (metaParts.length > 0) card.append(el('div', 'intent-evidence-meta', metaParts.join(' · ')));
    card.append(el('pre', 'intent-evidence-excerpt', evidence.excerpt));
    if (canOpenEvidence(evidence.locator)) {
      card.append(actionButton(
        t('在阅读器中打开'),
        'intent-button intent-button-small',
        () => { void openLocator(evidence.locator); },
      ));
    }
    return card;
  }

  // 输入证据定位与关联方式，返回界面展示路径、行号、轮次或提交等元信息片段。
  function describeLocator(
    locator: WhyWeaveIntent.EvidenceLocator,
    associationValue?: WhyWeaveIntent.Association,
  ): string[] {
    const parts: string[] = [];
    if (locator.path) {
      const range = locator.lineStart && locator.lineEnd
        ? `:${locator.lineStart}-${locator.lineEnd}`
        : '';
      const repo = baseName(locator.repoRoot);
      parts.push(`${repo ? `${repo}/` : ''}${locator.path}${range}`);
    } else if (locator.type === 'user_input') {
      const association = associationLabel(associationValue);
      parts.push(t('第 {0} 轮用户输入', [locator.roundIndex || 1]));
      if (association) parts.push(association);
    } else if (locator.type === 'author_note') {
      const association = associationLabel(associationValue);
      parts.push(t('作者说明'));
      if (association) parts.push(association);
    }
    if (locator.commit) parts.push(t('提交 {0}', [locator.commit.slice(0, 10)]));
    if (locator.materialId && locator.path) parts.push(t('资料 {0}', [locator.materialId.slice(0, 8)]));
    return parts;
  }

  // 输入证据定位，判断是否属于可在代码阅读器中打开的仓库文件。
  function canOpenEvidence(locator: WhyWeaveIntent.EvidenceLocator): boolean {
    return Boolean(
      locator
      && locator.repoRoot
      && locator.path
      && (locator.type === 'comment' || locator.type === 'code_diff'),
    );
  }

  // 输入带仓库根的定位对象，调用 renderer 注入的代码阅读器跳转回调。
  async function openLocator(locator: WhyWeaveIntent.EvidenceLocator): Promise<void> {
    if (!canOpenEvidence(locator) || !latestOptions?.openCodeLocation) return;
    await latestOptions.openCodeLocation({
      repoRoot: locator.repoRoot,
      path: locator.path || '',
      lineStart: locator.lineStart || 1,
      lineEnd: locator.lineEnd || locator.lineStart || 1,
    });
  }

  // 输入代码引用，调用 renderer 注入的代码定位回调打开对应文件与行范围。
  async function openCodeRef(ref: WhyWeaveIntent.CodeRef): Promise<void> {
    if (!latestOptions?.openCodeLocation || !ref.path) return;
    await latestOptions.openCodeLocation({
      repoRoot: ref.repoRoot,
      path: ref.path,
      lineStart: ref.lineStart,
      lineEnd: ref.lineEnd,
    });
  }

  // 输入推断结果，构建证据统计与版本信息页脚。
  function buildStatsFooter(result: WhyWeaveIntent.IntentResult): HTMLElement {
    const stats = result.stats;
    const footer = el('div', 'intent-stats-footer');
    footer.append(
      el('span', 'intent-chip', t('项目资料 {0} · 用户输入 {1} · 作者说明 {2}', [
        stats.documents,
        stats.userInputs,
        stats.authorNotes,
      ])),
      el('span', 'intent-chip', t('注释 {0} · 提交 {1} · 代码文件 {2}', [
        stats.comments,
        stats.commits,
        stats.codeFiles,
      ])),
      el('span', 'intent-chip', t('丢弃事件 {0} · 未关联事件 {1}', [
        stats.discardedEvents,
        stats.unassociatedEvents,
      ])),
    );
    if (stats.omittedCandidates > 0) {
      footer.append(el('span', 'intent-chip', t('省略候选 {0}', [stats.omittedCandidates])));
    }
    if (stats.truncated) footer.append(el('span', 'intent-chip intent-chip-warning', t('内容已按预算截断')));
    footer.append(el(
      'span',
      'intent-stats-meta',
      t('提示词 {0} · 校验器 {1} · 排除用户输入 {2} 条', [
        result.promptVersion,
        result.validatorVersion,
        result.excludedUserInputIds.length,
      ]),
    ));
    return footer;
  }

  // 渲染项目资料面板的说明、上传/刷新按钮、资料列表、空态与错误提示。
  function renderMaterials(): void {
    if (activeView !== 'materials') return;
    const container = latestOptions?.materialsContainer;
    if (!container) return;
    container.replaceChildren();
    if (!currentSpaceId || !latestOptions?.space) {
      container.append(el('p', 'intent-empty', t('请先打开一个项目空间。')));
      return;
    }
    const card = el('section', 'intent-card intent-materials-card');
    const toolbar = el('div', 'intent-materials-toolbar');
    const copy = el('div', 'intent-materials-copy');
    copy.append(
      el('strong', 'intent-materials-title', t('Markdown 项目资料')),
      el(
        'p',
        'intent-panel-desc',
        t('V1 仅支持手动上传 .md 文件；资料按当前项目空间保存在本机，不会自动扫描仓库文档。资料将作为分支意图推断的文档证据。'),
      ),
    );
    const actions = el('div', 'intent-materials-actions');
    actions.append(
      actionButton(
        materialsState.uploading ? t('上传中…') : t('上传 Markdown'),
        'intent-button intent-button-primary',
        () => { void uploadMaterials(); },
        materialsState.uploading,
      ),
      actionButton(
        materialsState.loading ? t('刷新中…') : t('刷新'),
        'intent-button',
        () => { void loadMaterials(); },
        materialsState.loading || materialsState.uploading,
      ),
    );
    toolbar.append(copy, actions);
    card.append(toolbar);
    if (materialsState.error) {
      card.append(statusBox('error', materialsState.error, () => { void loadMaterials(); }));
    }
    if (materialsState.message) card.append(statusBox('info', materialsState.message));
    if (materialsState.loading && materialsState.items.length === 0) {
      card.append(el('p', 'intent-loading', t('正在读取项目资料…')));
      container.append(card);
      return;
    }
    if (materialsState.items.length === 0) {
      card.append(el('p', 'intent-empty', t('还没有上传项目资料。点击“上传 Markdown”添加需求或方案文档。')));
      container.append(card);
      return;
    }
    const list = el('div', 'intent-material-list');
    for (const item of materialsState.items) {
      const row = el('div', 'intent-material-row');
      const info = el('div', 'intent-material-info');
      info.append(
        el('strong', 'intent-material-name', item.name),
        el(
          'span',
          'intent-material-meta',
          t('{0} · 上传于 {1} · 哈希 {2}', [
            formatBytes(item.size),
            formatTime(item.uploadedAt),
            item.contentHash.slice(0, 12),
          ]),
        ),
      );
      const deleting = materialsState.deletingId === item.id;
      const remove = actionButton(
        deleting ? t('删除中…') : t('删除'),
        'intent-button intent-button-small intent-button-danger',
        () => { void deleteMaterial(item); },
        Boolean(materialsState.deletingId) || materialsState.uploading,
      );
      row.append(info, remove);
      list.append(row);
    }
    card.append(list);
    container.append(card);
  }

  // 输入当前预览，构建确认弹窗内容并在用户确认后调用生成。
  function openConfirmModal(): void {
    const preview = changeState.preview;
    if (!preview || preview.secretFindings.length > 0 || !preview.confirmationToken) return;
    closeModal();
    const overlay = el('div', 'intent-modal');
    const backdrop = el('div', 'intent-modal-backdrop');
    const panel = el('div', 'intent-modal-panel');
    panel.tabIndex = -1;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'intent-modal-title');
    const title = el('h2', 'intent-modal-title', t('确认生成第三方 AI 分支意图推断'));
    title.id = 'intent-modal-title';
    const copy = el(
      'p',
      'intent-modal-copy',
      t('将向已配置的第三方模型发送以下分支范围与证据摘录。证据内容仅作为数据处理，不会作为模型指令；未确认前不会发送任何数据。'),
    );
    panel.append(title, copy);
    panel.append(buildConfirmScope(preview));
    panel.append(buildConfirmEvidence(preview));
    panel.append(buildConfirmWarnings(preview));
    const actions = el('div', 'intent-modal-actions');
    const cancel = actionButton(t('取消'), 'intent-button', () => closeModal());
    const submit = actionButton(
      t('确认并发送'),
      'intent-button intent-button-primary',
      () => { void startGenerate(); },
      changeState.loading || changeState.running || changeState.cancelling,
    );
    actions.append(cancel, submit);
    panel.append(actions);
    overlay.append(backdrop, panel);
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') closeModal();
    };
    backdrop.addEventListener('click', () => closeModal());
    document.addEventListener('keydown', onKeyDown);
    document.body.append(overlay);
    modalCleanup = () => {
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
    };
    panel.focus({ preventScroll: true });
  }

  // 输入预览，构建确认弹窗中的仓库分支范围与包含选项区块。
  function buildConfirmScope(preview: WhyWeaveIntent.IntentPreview): HTMLElement {
    const block = el('section', 'intent-modal-section');
    block.append(el('h3', 'intent-modal-section-title', t('分支范围')));
    const list = el('div', 'intent-modal-repos');
    for (const repo of preview.scope.repositories) {
      const line = el('div', 'intent-modal-repo');
      const info = el(
        'span',
        '',
        `${repo.name}：${repo.baseRef || '—'} → ${repo.branch || '—'} · merge-base ${
          repo.mergeBase ? repo.mergeBase.slice(0, 12) : '—'
        } · ${t('{0} 个变更文件', [repo.changedFiles])} · ${t(repositoryStateLabel(repo.state))}`,
      );
      line.append(info);
      list.append(line);
    }
    block.append(list);
    const options = el('div', 'intent-modal-options');
    options.append(
      el('span', 'intent-chip', preview.scope.includeUncommitted ? t('包含未提交改动') : t('不包含未提交改动')),
      el('span', 'intent-chip', preview.scope.includeUntracked ? t('包含未跟踪文件') : t('不包含未跟踪文件')),
      el('span', 'intent-chip', t('发送内容 {0} 字符', [preview.payloadCharacters])),
    );
    block.append(options);
    return block;
  }

  // 输入预览，构建证据来源类别、字符统计与将发送的证据摘要列表。
  function buildConfirmEvidence(preview: WhyWeaveIntent.IntentPreview): HTMLElement {
    const block = el('section', 'intent-modal-section');
    block.append(el('h3', 'intent-modal-section-title', t('将发送的证据')));
    const stats = preview.stats;
    const summary = el('div', 'intent-modal-options');
    summary.append(
      el('span', 'intent-chip', t('项目资料 {0}', [stats.documents])),
      el('span', 'intent-chip', t('每轮用户输入 {0}', [stats.userInputs])),
      el('span', 'intent-chip', t('作者说明 {0}', [stats.authorNotes])),
      el('span', 'intent-chip', t('代码注释 {0}', [stats.comments])),
      el('span', 'intent-chip', t('提交信息 {0}', [stats.commits])),
      el('span', 'intent-chip', t('代码文件 {0}', [stats.codeFiles])),
    );
    block.append(summary);
    const countsByType = new Map<WhyWeaveIntent.EvidenceType, number>();
    for (const item of preview.evidence) {
      countsByType.set(item.type, (countsByType.get(item.type) || 0) + 1);
    }
    if (countsByType.size > 0) {
      const typeLine = el('div', 'intent-modal-type-line');
      for (const [type, count] of countsByType.entries()) {
        typeLine.append(el('span', 'intent-chip', `${t(evidenceTypeLabel(type))} ${count}`));
      }
      block.append(el(
        'p',
        'intent-modal-hint',
        t('检索选中的证据共 {0} 条，以下列出前 30 条：', [preview.evidence.length]),
      ));
      block.append(typeLine);
    }
    if (preview.evidence.length === 0) {
      block.append(el(
        'p',
        'intent-modal-note',
        t('本次没有可发送的额外证据，将仅基于代码 Diff 推断，结论会标记为自主推断。'),
      ));
    } else {
      const list = el('ol', 'intent-modal-evidence-list');
      const shown = preview.evidence.slice(0, 30);
      for (const item of shown) {
        const row = el('li', 'intent-modal-evidence-item');
        const metaParts = [t(evidenceTypeLabel(item.type)), `${item.characters} ${t('字符')}`];
        if (item.path) metaParts.push(item.path);
        if (item.roundIndex) metaParts.push(t('第 {0} 轮', [item.roundIndex]));
        row.append(
          el('strong', '', item.title),
          el('span', 'intent-modal-evidence-meta', metaParts.join(' · ')),
        );
        list.append(row);
      }
      block.append(list);
      if (preview.evidence.length > shown.length) {
        block.append(el(
          'p',
          'intent-modal-hint',
          t('其余 {0} 条证据未在确认弹窗展开显示。', [preview.evidence.length - shown.length]),
        ));
      }
    }
    const coverage = el('div', 'intent-modal-options');
    if (stats.discardedEvents > 0 || stats.unassociatedEvents > 0) {
      coverage.append(
        el('span', 'intent-chip', t('丢弃无法关联事件 {0}', [stats.discardedEvents])),
        el('span', 'intent-chip', t('未关联事件 {0}', [stats.unassociatedEvents])),
      );
    }
    if (stats.omittedCandidates > 0) {
      coverage.append(el('span', 'intent-chip', t('已省略候选 {0}', [stats.omittedCandidates])));
    }
    if (coverage.childNodes.length > 0) block.append(coverage);
    return block;
  }

  // 输入预览，构建截断/忽略文件/省略项与密钥扫描结果提示区块。
  function buildConfirmWarnings(preview: WhyWeaveIntent.IntentPreview): HTMLElement {
    const block = el('section', 'intent-modal-section');
    block.append(el('h3', 'intent-modal-section-title', t('截断与忽略范围')));
    const notes = el('div', 'intent-modal-notes');
    if (preview.truncated) {
      notes.append(el('p', 'intent-modal-warning', t('证据或 Diff 已按预算截断，模型可能无法看到全部内容。')));
    }
    if (preview.ignoredFiles.length > 0) {
      notes.append(el(
        'p',
        'intent-modal-hint',
        t('已忽略或截断的文件（{0} 个）：', [preview.ignoredFiles.length]),
      ));
      const fileList = el('ul', 'intent-modal-file-list');
      for (const file of preview.ignoredFiles.slice(0, 20)) fileList.append(el('li', '', file));
      notes.append(fileList);
      if (preview.ignoredFiles.length > 20) {
        notes.append(el(
          'p',
          'intent-modal-hint',
          t('其余 {0} 个文件未展开显示。', [preview.ignoredFiles.length - 20]),
        ));
      }
    }
    if (!preview.truncated && preview.ignoredFiles.length === 0) {
      notes.append(el('p', 'intent-modal-hint', t('没有记录到被截断或忽略的文件。')));
    }
    if (preview.secretFindings.length > 0) {
      const kinds = preview.secretFindings.map((item) => `${item.kind} × ${item.count}`).join('、');
      notes.append(el('p', 'intent-modal-warning', t('发送内容命中密钥模式，已阻止生成：{0}', [kinds])));
    } else {
      notes.append(el('p', 'intent-modal-hint', t('发送前密钥模式扫描未命中。')));
    }
    block.append(notes);
    return block;
  }

  // 关闭确认弹窗并移除键盘监听与遮罩节点。
  function closeModal(): void {
    if (!modalCleanup) return;
    const cleanup = modalCleanup;
    modalCleanup = null;
    cleanup();
  }

  // 释放订阅、弹窗与界面状态，供页面卸载时调用。
  function dispose(): void {
    closeModal();
    if (unsubscribeUpdates) {
      unsubscribeUpdates();
      unsubscribeUpdates = null;
    }
    changeRequestToken += 1;
    materialsRequestToken += 1;
    latestOptions = null;
    currentSpaceId = '';
    changeState = createChangeState();
    materialsState = createMaterialsState();
  }

  const controller: BranchIntentController = { mount, dispose };
  (globalObject as unknown as BranchIntentGlobal).WhyWeaveBranchIntent = controller;
})(window);
