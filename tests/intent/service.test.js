// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试分支意图服务编排：预览令牌一次性与绑定、生成成功/失败保留旧结果、stale、排除项与取消。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeTempDir, createRepo, writeFile, commitAll, git, writeEvent, makeEvent } = require('./helpers');
const { IntentService } = require('../../intent/dist/main/service');

function buildFixture() {
  const root = makeTempDir('service-');
  const repo = path.join(root, 'service-repo');
  createRepo(repo);
  writeFile(repo, 'src/calc.js', '// old\nexport function calculateDiscount(price) {\n  return price;\n}\n');
  commitAll(repo, 'base');
  git(repo, ['checkout', '-q', '-b', 'feature/service']);
  writeFile(repo, 'src/calc.js', [
    '// calc',
    'export function calculateDiscount(price) {',
    '  return price * 0.9;',
    '}',
  ].join('\n') + '\n');
  const featureSha = commitAll(repo, 'add discount');
  const userData = path.join(root, 'user-data');
  const captureRoot = path.join(root, 'capture');
  const eventsDir = path.join(captureRoot, 'events');
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-service-1',
    hook_event: 'UserPromptSubmit',
    user_prompt: '请增加会员折扣计算',
    repositories: [{ root: repo, branch: 'feature/service', head_sha: featureSha }],
  }));
  return { root, repo, userData, captureRoot, eventsDir };
}

function makeProvider() {
  const state = {
    mode: 'ok',
    calls: 0,
    started: null,
    startedPromise: null,
  };
  state.startedPromise = new Promise((resolve) => { state.started = resolve; });
  const provider = {
    async getConfig() {
      return { provider: 'fake', baseUrl: 'http://127.0.0.1:1', model: 'fake-model', apiKey: 'fake-key' };
    },
    async request(prompts, config, signal) {
      state.calls += 1;
      state.started();
      if (state.mode === 'invalid') return { content: '{invalid json', model: config.model, provider: 'fake' };
      if (state.mode === 'truncated') return { content: '{"result_version":2,"goal":"支持会员"', model: config.model, provider: 'fake', finishReason: 'length' };
      if (state.mode === 'hang') {
        return await new Promise((resolve, reject) => {
          signal.addEventListener('abort', () => {
            const error = new Error('aborted');
            error.name = 'AbortError';
            reject(error);
          });
        });
      }
      return {
        content: JSON.stringify({
          result_version: 2,
          goal: '支持会员折扣',
          summary: '修改 calc.js 增加折扣系数',
          decisions: [{
            text: '增加会员折扣计算逻辑',
            basis: 'inference',
            support: 'none',
            confidence: 'medium',
            evidence_refs: [],
            code_refs: [{ repository: 'service-repo', path: 'src/calc.js', line_start: 1, line_end: 4 }],
          }],
          uncertainties: [],
        }),
        model: config.model,
        provider: 'fake',
      };
    },
  };
  return { provider, state };
}

function makeService(fixture, provider) {
  const updates = [];
  const service = new IntentService({
    userDataDirectory: fixture.userData,
    captureV1Directory: fixture.captureRoot,
    resolveSpaceRoots: async (spaceId) => (spaceId === 'space-service' ? [fixture.repo] : null),
    provider,
    notify: (event) => updates.push(event),
  });
  return { service, updates };
}

test('service preview issues one-time token and generates validated result', async () => {
  const fixture = buildFixture();
  const { provider, state } = makeProvider();
  const { service, updates } = makeService(fixture, provider);
  try {
    const preview = await service.preview({ spaceId: 'space-service' });
    assert.equal(preview.ok, true, preview.message);
    assert.ok(preview.preview.confirmationToken.length > 0);
    assert.equal(state.calls, 0, 'preview must not call model');
    assert.ok(preview.preview.evidence.some((item) => item.type === 'user_input'));

    const request = { spaceId: 'space-service', confirmationToken: preview.preview.confirmationToken };
    const generated = await service.generate(request);
    assert.equal(generated.ok, true, generated.message);
    assert.equal(state.calls, 1);
    assert.equal(generated.state.result.status, 'ready');
    assert.equal(generated.state.result.goal, '支持会员折扣');
    assert.equal(generated.state.result.decisions[0].codeRefs[0].path, 'src/calc.js');
    assert.ok(fs.existsSync(path.join(fixture.userData, 'intent-inferences', 'v1', 'latest', `${generated.state.result.scopeId}.json`)));
    assert.ok(updates.some((event) => event.status === 'running'));
    assert.ok(updates.some((event) => event.status === 'ready'));

    const replay = await service.generate(request);
    assert.equal(replay.ok, false);
    assert.equal(replay.code, 'TOKEN_INVALID');
    assert.equal(state.calls, 1);

    const stateAfter = await service.getState({ spaceId: 'space-service' });
    assert.equal(stateAfter.ok, true);
    assert.equal(stateAfter.state.result.status, 'ready');
  } finally {
    service.dispose();
  }
});

test('service excludes user inputs and binds exclusions to token', async () => {
  const fixture = buildFixture();
  const { provider } = makeProvider();
  const { service } = makeService(fixture, provider);
  try {
    const request = { spaceId: 'space-service', excludedUserInputIds: ['evt-service-1'] };
    const preview = await service.preview(request);
    assert.equal(preview.ok, true, preview.message);
    assert.ok(!preview.preview.evidence.some((item) => item.type === 'user_input'));

    const mismatched = await service.generate({
      spaceId: 'space-service',
      confirmationToken: preview.preview.confirmationToken,
    });
    assert.equal(mismatched.ok, false);
    assert.equal(mismatched.code, 'TOKEN_INVALID');

    const secondPreview = await service.preview(request);
    const generated = await service.generate({
      ...request,
      confirmationToken: secondPreview.preview.confirmationToken,
    });
    assert.equal(generated.ok, true, generated.message);
    assert.deepEqual(generated.state.result.excludedUserInputIds, ['evt-service-1']);
  } finally {
    service.dispose();
  }
});

test('service reports token truncation when JSON output is incomplete', async () => {
  const fixture = buildFixture();
  const { provider, state } = makeProvider();
  const { service, updates } = makeService(fixture, provider);
  try {
    const preview = await service.preview({ spaceId: 'space-service' });
    state.mode = 'truncated';
    const failed = await service.generate({ spaceId: 'space-service', confirmationToken: preview.preview.confirmationToken });
    assert.equal(failed.ok, false);
    assert.equal(failed.code, 'RESULT_INVALID');
    assert.match(failed.message, /最大输出 tokens/);
    assert.match(failed.message, /截断/);
    assert.ok(updates.some((event) => event.status === 'error' && /最大输出 tokens/.test(event.error)));
  } finally {
    service.dispose();
  }
});

test('service marks result stale, keeps old result on failure, and cancels running job', async () => {
  const fixture = buildFixture();
  const { provider, state } = makeProvider();
  const { service } = makeService(fixture, provider);
  try {
    const firstPreview = await service.preview({ spaceId: 'space-service' });
    const first = await service.generate({ spaceId: 'space-service', confirmationToken: firstPreview.preview.confirmationToken });
    assert.equal(first.ok, true, first.message);
    const previousGeneratedAt = first.state.result.generatedAt;

    const materialPath = path.join(fixture.root, 'requirement.md');
    fs.writeFileSync(materialPath, '# 需求\n\n会员折扣保留一位小数。\n', 'utf8');
    const uploaded = await service.uploadMaterials('space-service', [materialPath]);
    assert.equal(uploaded.ok, true, uploaded.message);
    assert.equal(uploaded.materials.length, 1);

    const staleState = await service.getState({ spaceId: 'space-service' });
    assert.equal(staleState.state.result.status, 'stale');
    assert.ok(staleState.state.result.staleReasons.length > 0);

    const secondPreview = await service.preview({ spaceId: 'space-service' });
    state.mode = 'invalid';
    const failed = await service.generate({ spaceId: 'space-service', confirmationToken: secondPreview.preview.confirmationToken });
    assert.equal(failed.ok, false);
    assert.equal(failed.code, 'RESULT_INVALID');
    const thirdPreview = await service.preview({ spaceId: 'space-service' });
    state.mode = 'hang';
    const started = new Promise((resolve) => {
      const original = provider.request;
      provider.request = async (...args) => {
        resolve();
        return original.apply(provider, args);
      };
    });
    const pending = service.generate({ spaceId: 'space-service', confirmationToken: thirdPreview.preview.confirmationToken });
    await started;
    const cancelResult = service.cancel('space-service');
    assert.equal(cancelResult.cancelled, true);
    const cancelled = await pending;
    assert.equal(cancelled.ok, false);
    assert.equal(cancelled.code, 'CANCELLED');
    const stateAfterCancel = await service.getState({ spaceId: 'space-service' });
    assert.equal(stateAfterCancel.ok, true);
    assert.equal(stateAfterCancel.state.result.generatedAt, previousGeneratedAt);
    assert.equal(stateAfterCancel.state.result.status, 'stale');
  } finally {
    service.dispose();
  }
});
