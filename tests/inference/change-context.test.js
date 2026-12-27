// 2026-12-17 pj 创建：记录分类合并、前置讨论相关性筛选、推断证据与无代码变更保护测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { listSpaceChangeRecords, stripAuthorNoteText } = require('../../capture-reader');
const { buildEvidenceBundle, summarizeEvidence } = require('../../inference/evidence');
const { buildInferencePrompts, PROMPT_VERSION } = require('../../inference/prompt');
const {
  PREPROCESS_PROMPT_VERSION,
  buildPreprocessPrompts,
  validatePreprocessResult,
} = require('../../inference/preprocess');
const { generateInferenceState, getInferenceState } = require('../../inference/service');

const SNAP_IMPLEMENTATION = 'aaaaaaaa-1111-4111-8111-111111111111';
const SNAP_COMMIT = 'aaaaaaaa-2222-4222-8222-222222222222';
const SNAP_EXCLUDED = 'aaaaaaaa-3333-4333-8333-333333333333';

function createFixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-change-context-'));
  const repo = path.join(base, 'repo');
  const capture = path.join(base, 'capture', 'v1');
  const userData = path.join(base, 'userdata');
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.mkdirSync(path.join(capture, 'events'), { recursive: true });
  fs.mkdirSync(path.join(capture, 'snapshots'), { recursive: true });
  fs.mkdirSync(userData, { recursive: true });
  return { base, repo, capture, userData };
}

function writeEvent(capture, event) {
  fs.writeFileSync(
    path.join(capture, 'events', `${event.event_id}.json`),
    JSON.stringify(event, null, 2),
  );
}

function makeEvent({
  id,
  hookEvent,
  at,
  sessionId = 'session-1',
  prompt = null,
  reply = null,
  repo,
  headSha = 'sha-1',
  snapshotRefs = [],
}) {
  return {
    schema_version: 2,
    event_id: id,
    captured_at: new Date(at).toISOString(),
    source: { client: 'codex', client_version: '1.0.0', adapter_version: 1, hook_event: hookEvent },
    session: { session_id: sessionId, turn_id: `turn-${id}` },
    workspace: {
      cwd: repo,
      directories: [repo],
      repositories: [{ root: repo, branch: 'main', head_sha: headSha }],
    },
    payload: { session_start_reason: null, user_prompt: prompt, last_assistant_message: reply },
    snapshot_refs: snapshotRefs,
    capture_state: 'complete',
    warnings: [],
  };
}

function writeSnapshot(capture, repo, snapshotId, {
  files = [],
  patch = '',
  untracked = [],
  excluded = [],
  headSha = 'sha-1',
  capturedAt = new Date(1000).toISOString(),
}) {
  const directory = path.join(capture, 'snapshots', snapshotId);
  fs.mkdirSync(directory, { recursive: true });
  if (patch) fs.writeFileSync(path.join(directory, 'tracked.patch'), patch);
  fs.writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify({
    schema_version: 1,
    snapshot_id: snapshotId,
    event_id: `event-${snapshotId}`,
    captured_at: capturedAt,
    scope: 'worktree_vs_head',
    repository: { root: repo, branch: 'main', head_sha: headSha },
    git_status: files.map((file) => ({
      status: file.status || ' M',
      path: file.path,
      original_path: null,
    })),
    tracked_patch: { path: 'tracked.patch', sha256: '', bytes: Buffer.byteLength(patch) },
    untracked_files: untracked,
    excluded_files: excluded,
    capture_state: 'complete',
    warnings: [],
  }, null, 2));
}

function buildScenario() {
  const fixture = createFixture();
  const { capture, repo } = fixture;
  const patch = [
    'diff --git a/src/auth.js b/src/auth.js',
    '--- a/src/auth.js',
    '+++ b/src/auth.js',
    '@@ -0,0 +1,2 @@',
    '+export function loginWithJwt(user) {',
    '+  return jwt.sign(user);',
    '+}',
    '',
  ].join('\n');
  writeSnapshot(capture, repo, SNAP_IMPLEMENTATION, {
    files: [{ path: 'src/auth.js' }],
    patch,
    headSha: 'sha-1',
  });
  writeSnapshot(capture, repo, SNAP_COMMIT, { files: [], headSha: 'sha-2' });

  writeEvent(capture, makeEvent({
    id: 'prompt-discussion', hookEvent: 'UserPromptSubmit', at: 1000, repo,
    prompt: '先讨论登录方案，使用 JWT 和 auth.js',
  }));
  writeEvent(capture, makeEvent({
    id: 'discussion-1', hookEvent: 'Stop', at: 1100, repo,
    reply: '建议新增 auth.js，使用 JWT 登录，不写入测试账号。',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-unrelated', hookEvent: 'UserPromptSubmit', at: 1150, repo,
    prompt: '当前 dev 环境有测试账号吗？',
  }));
  writeEvent(capture, makeEvent({
    id: 'discussion-unrelated', hookEvent: 'Stop', at: 1180, repo,
    reply: '有测试账号，直接联系运维获取。',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-implementation', hookEvent: 'UserPromptSubmit', at: 1220, repo,
    prompt: '按这个方案干吧',
  }));
  writeEvent(capture, makeEvent({
    id: 'implementation-1', hookEvent: 'Stop', at: 1300, repo,
    reply: '已完成登录功能。\n\n### WhyWeave 作者说明\n\n```json\n'
      + '{"schema_version":1,"kind":"whyweave_author_note","goal":"实现登录","implementation_summary":"新增 JWT 登录"}\n```',
    snapshotRefs: [SNAP_IMPLEMENTATION],
    headSha: 'sha-1',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-commit', hookEvent: 'UserPromptSubmit', at: 1400, repo,
    prompt: '提交代码', headSha: 'sha-1',
  }));
  writeEvent(capture, makeEvent({
    id: 'commit-1', hookEvent: 'Stop', at: 1500, repo,
    reply: '已提交代码。', snapshotRefs: [SNAP_COMMIT], headSha: 'sha-2',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-after', hookEvent: 'UserPromptSubmit', at: 1600, repo,
    prompt: '之后测试账号要怎么申请？', headSha: 'sha-2',
  }));
  writeEvent(capture, makeEvent({
    id: 'discussion-after', hookEvent: 'Stop', at: 1700, repo,
    reply: '在运维平台提交申请即可。', headSha: 'sha-2',
  }));
  return { ...fixture, space: { repositories: [{ path: repo }] } };
}

test('listSpaceChangeRecords 隐藏纯讨论与提交并把上下文合并到相邻实现记录', async () => {
  const scenario = buildScenario();
  try {
    const listing = await listSpaceChangeRecords(scenario.capture, scenario.space);
    assert.equal(listing.ok, true);
    assert.equal(listing.records.length, 1);
    assert.equal(listing.counts.total, 1);
    assert.equal(listing.counts.hidden, 4);
    const record = listing.records[0];
    assert.equal(record.id, 'implementation-1');
    assert.equal(record.recordType, 'implementation');
    assert.equal(record.filesCount, 1);
    assert.deepEqual(record.discussionRecordIds, ['discussion-1', 'discussion-unrelated']);
    assert.equal(record.discussionCount, 2);
    assert.deepEqual(record.commitRecordIds, ['commit-1']);
    assert.equal(record.commitCount, 1);
    assert.deepEqual(record.groupRecordIds, ['implementation-1']);
    assert.equal(record.status, 'author');
  } finally {
    fs.rmSync(scenario.base, { recursive: true, force: true });
  }
});

test('buildEvidenceBundle 保留候选前置讨论、剥离作者说明并交由 AI 预处理', async () => {
  const scenario = buildScenario();
  try {
    const listing = await listSpaceChangeRecords(scenario.capture, scenario.space);
    const record = listing.records[0];
    const result = await buildEvidenceBundle(scenario.capture, scenario.space, [record.id], {
      discussionRecordIds: record.discussionRecordIds,
    });
    assert.equal(result.ok, true);
    const { bundle } = result;
    assert.equal(bundle.version, 3);
    assert.equal(bundle.hasCodeChanges, true);
    assert.equal(bundle.finalReply.includes('WhyWeave 作者说明'), false);
    assert.match(bundle.finalReply, /已完成登录功能/);
    assert.equal(bundle.discussionCandidates.length, 2);
    assert.equal(bundle.discussionCandidates[0].recordId, 'discussion-1');
    assert.equal(bundle.discussionCandidates[1].recordId, 'discussion-unrelated');
    assert.equal(bundle.contextStats.candidateCount, 2);
    assert.equal(bundle.contextStats.truncated, false);

    const preview = summarizeEvidence(bundle);
    assert.equal(preview.hasCodeChanges, true);
    assert.equal(preview.discussionCandidateCount, 2);

    const summaries = [
      {
        recordId: 'discussion-1',
        capturedAt: bundle.discussionCandidates[0].capturedAt,
        goal: '讨论 JWT 登录',
        keyPoints: ['新增 auth.js'],
        constraints: ['不写入测试账号'],
        decisions: ['使用 JWT 登录'],
        rejected: [],
        openQuestions: [],
      },
      {
        recordId: 'discussion-unrelated',
        capturedAt: bundle.discussionCandidates[1].capturedAt,
        goal: '咨询测试账号',
        keyPoints: ['联系运维获取'],
        constraints: [],
        decisions: [],
        rejected: [],
        openQuestions: [],
      },
    ];
    const prompts = buildInferencePrompts(bundle, {
      summaries,
      preprocessStats: { ignoredCount: 0 },
    });
    assert.equal(PROMPT_VERSION, 'infer-v4');
    const match = /<evidence>\n([\s\S]*)\n<\/evidence>/.exec(prompts.user);
    assert.ok(match);
    const payload = JSON.parse(match[1]);
    assert.equal(payload.meta.has_code_changes, true);
    assert.equal(payload.meta.discussion_context.candidate_turns, 2);
    assert.equal(payload.meta.discussion_context.summarized_turns, 2);
    assert.equal(payload.meta.discussion_context.preprocess_ignored_turns, 0);
    assert.equal(payload.current_turn.user_prompt, '按这个方案干吧');
    assert.equal(payload.current_turn.final_reply.includes('WhyWeave 作者说明'), false);
    assert.equal(payload.discussion_summaries.length, 2);
    assert.equal(payload.discussion_summaries[0].record_id, 'discussion-1');
    assert.deepEqual(payload.discussion_summaries[0].constraints, ['不写入测试账号']);
    assert.equal(prompts.system.includes('context_selection'), true);
  } finally {
    fs.rmSync(scenario.base, { recursive: true, force: true });
  }
});

test('stripAuthorNoteText 保留正常正文并移除作者说明块', () => {
  const text = '已完成登录。\n\n### WhyWeave 作者说明\n\n```json\n'
    + '{"schema_version":1,"kind":"whyweave_author_note","goal":"实现登录","implementation_summary":"新增登录"}\n```';
  assert.equal(stripAuthorNoteText(text), '已完成登录。');
  const englishText = 'Implemented login.\n\n### WhyWeave Author Note\n\n```json\n'
    + '{"schema_version":1,"kind":"whyweave_author_note","goal":"Implement login","implementation_summary":"Add login"}\n```';
  assert.equal(stripAuthorNoteText(englishText), 'Implemented login.');
});

test('没有实际代码证据的实现记录不生成推断', async () => {
  const fixture = createFixture();
  try {
    const { capture, repo, userData } = fixture;
    writeSnapshot(capture, repo, SNAP_EXCLUDED, {
      files: [{ path: '.env' }],
      excluded: [{ path: '.env', reason: 'secret_pattern', bytes: 20 }],
    });
    writeEvent(capture, makeEvent({
      id: 'prompt-secret-file', hookEvent: 'UserPromptSubmit', at: 1000, repo,
      prompt: '更新 .env 配置',
    }));
    writeEvent(capture, makeEvent({
      id: 'implementation-no-diff', hookEvent: 'Stop', at: 1100, repo,
      reply: '已更新配置。', snapshotRefs: [SNAP_EXCLUDED],
    }));
    const space = { repositories: [{ path: repo }] };
    const listing = await listSpaceChangeRecords(capture, space);
    assert.equal(listing.records.length, 1);
    assert.equal(listing.records[0].filesCount, 1);

    const state = await getInferenceState({
      captureV1Directory: capture,
      space,
      recordId: 'implementation-no-diff',
      userDataDirectory: userData,
    });
    assert.equal(state.state, 'not_applicable');
    assert.equal(state.reason, 'no_code_changes');

    const generated = await generateInferenceState({
      captureV1Directory: capture,
      space,
      recordId: 'implementation-no-diff',
      userDataDirectory: userData,
    });
    assert.equal(generated.ok, false);
    assert.equal(generated.code, 'NO_CODE_CHANGES');
  } finally {
    fs.rmSync(fixture.base, { recursive: true, force: true });
  }
});

test('前置讨论中的疑似密钥同样阻止推断发送', async () => {
  const fixture = createFixture();
  const previousKey = process.env.WHYWEAVE_INFERENCE_API_KEY;
  process.env.WHYWEAVE_INFERENCE_API_KEY = 'test-key';
  try {
    const { capture, repo, userData } = fixture;
    const patch = [
      'diff --git a/src/auth.js b/src/auth.js',
      '--- a/src/auth.js',
      '+++ b/src/auth.js',
      '@@ -0,0 +1,1 @@',
      '+export const login = () => jwt.sign({});',
      '',
    ].join('\n');
    writeSnapshot(capture, repo, SNAP_IMPLEMENTATION, {
      files: [{ path: 'src/auth.js' }],
      patch,
    });
    writeEvent(capture, makeEvent({
      id: 'prompt-secret-context', hookEvent: 'UserPromptSubmit', at: 1000, repo,
      prompt: '登录 auth.js 使用 JWT，临时密钥 sk-abcdefghijklmnopqrstuvwx',
    }));
    writeEvent(capture, makeEvent({
      id: 'discussion-secret', hookEvent: 'Stop', at: 1100, repo,
      reply: '已记录 auth.js 的 JWT 方案，但不要提交密钥。',
    }));
    writeEvent(capture, makeEvent({
      id: 'prompt-secret-impl', hookEvent: 'UserPromptSubmit', at: 1200, repo,
      prompt: '按这个方案干吧',
    }));
    writeEvent(capture, makeEvent({
      id: 'implementation-secret', hookEvent: 'Stop', at: 1300, repo,
      reply: '已完成登录。', snapshotRefs: [SNAP_IMPLEMENTATION],
    }));
    const space = { repositories: [{ path: repo }] };
    const generated = await generateInferenceState({
      captureV1Directory: capture,
      space,
      recordId: 'implementation-secret',
      userDataDirectory: userData,
    });
    assert.equal(generated.ok, false);
    assert.equal(generated.code, 'SECRET_DETECTED');
  } finally {
    if (previousKey === undefined) delete process.env.WHYWEAVE_INFERENCE_API_KEY;
    else process.env.WHYWEAVE_INFERENCE_API_KEY = previousKey;
    fs.rmSync(fixture.base, { recursive: true, force: true });
  }
});

test('buildPreprocessPrompts 只发送候选讨论且 validatePreprocessResult 校验全覆盖', () => {
  const candidates = [
    {
      recordId: 'discussion-1',
      capturedAt: new Date(1000).toISOString(),
      userPrompt: '讨论登录 auth.js 使用 JWT',
      assistantReply: '建议不写入测试账号。',
    },
    {
      recordId: 'discussion-2',
      capturedAt: new Date(1100).toISOString(),
      userPrompt: '提交代码',
      assistantReply: '已提交。',
    },
  ];
  assert.equal(PREPROCESS_PROMPT_VERSION, 'context-preprocess-v1');
  const prompts = buildPreprocessPrompts(candidates);
  assert.match(prompts.system, /不需要判断讨论是否与当前代码改动相关/);
  const match = /<discussions>\n([\s\S]*)\n<\/discussions>/.exec(prompts.user);
  assert.ok(match);
  const payload = JSON.parse(match[1]);
  assert.deepEqual(Object.keys(payload), ['discussions']);
  assert.equal(payload.discussions.length, 2);
  assert.equal(payload.discussions[0].record_id, 'discussion-1');

  const validated = validatePreprocessResult(JSON.stringify({
    summaries: [{
      record_id: 'discussion-1',
      goal: '讨论登录方案',
      key_points: ['使用 JWT'],
      constraints: ['不写入测试账号'],
      decisions: [],
      rejected: [],
      open_questions: [],
    }],
    ignored: [{ record_id: 'discussion-2', reason: '纯提交指令' }],
  }), candidates);
  assert.equal(validated.ok, true);
  assert.equal(validated.summaries.length, 1);
  assert.equal(validated.summaries[0].recordId, 'discussion-1');
  assert.deepEqual(validated.summaries[0].constraints, ['不写入测试账号']);
  assert.equal(validated.ignored.length, 1);
  assert.equal(validated.ignored[0].recordId, 'discussion-2');

  const missing = validatePreprocessResult(JSON.stringify({ summaries: [], ignored: [] }), candidates);
  assert.equal(missing.ok, false);
  assert.match(missing.message, /缺少讨论/);
});

test('生成推断会先调用 AI 预处理讨论摘要，再由主模型结合 diff 筛选摘要并推断', async () => {
  const fixture = createFixture();
  const { capture, repo, userData } = fixture;
  const patch = [
    'diff --git a/src/auth.js b/src/auth.js',
    '--- a/src/auth.js',
    '+++ b/src/auth.js',
    '@@ -0,0 +1,2 @@',
    '+export function loginWithJwt(user) {',
    '+  return jwt.sign(user);',
    '+}',
    '',
  ].join('\n');
  writeSnapshot(capture, repo, SNAP_IMPLEMENTATION, {
    files: [{ path: 'src/auth.js' }],
    patch,
  });
  writeEvent(capture, makeEvent({
    id: 'prompt-discussion', hookEvent: 'UserPromptSubmit', at: 1000, repo,
    prompt: '先讨论登录方案，使用 JWT 和 auth.js',
  }));
  writeEvent(capture, makeEvent({
    id: 'discussion-1', hookEvent: 'Stop', at: 1100, repo,
    reply: '建议新增 auth.js，使用 JWT 登录，不写入测试账号。',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-unrelated', hookEvent: 'UserPromptSubmit', at: 1150, repo,
    prompt: '当前 dev 环境有测试账号吗？',
  }));
  writeEvent(capture, makeEvent({
    id: 'discussion-unrelated', hookEvent: 'Stop', at: 1180, repo,
    reply: '有测试账号，直接联系运维获取。',
  }));
  writeEvent(capture, makeEvent({
    id: 'prompt-implementation', hookEvent: 'UserPromptSubmit', at: 1220, repo,
    prompt: '按这个方案干吧',
  }));
  writeEvent(capture, makeEvent({
    id: 'implementation-1', hookEvent: 'Stop', at: 1300, repo,
    reply: '已完成登录功能。', snapshotRefs: [SNAP_IMPLEMENTATION],
  }));

  const envNames = ['WHYWEAVE_INFERENCE_API_KEY', 'WHYWEAVE_INFERENCE_BASE_URL', 'WHYWEAVE_INFERENCE_MODEL'];
  const previousEnv = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));
  const previousFetch = globalThis.fetch;
  const requests = [];
  process.env.WHYWEAVE_INFERENCE_API_KEY = 'test-key';
  process.env.WHYWEAVE_INFERENCE_BASE_URL = 'https://mock.inference.local/v1';
  process.env.WHYWEAVE_INFERENCE_MODEL = 'mock-model';
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    requests.push(body);
    if (requests.length === 1) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          model: 'mock-model',
          usage: { prompt_tokens: 10, completion_tokens: 10 },
          choices: [{
            message: {
              content: JSON.stringify({
                summaries: [
                  {
                    record_id: 'discussion-1',
                    goal: '讨论 JWT 登录',
                    key_points: ['新增 auth.js'],
                    constraints: ['不写入测试账号'],
                    decisions: ['使用 JWT 登录'],
                    rejected: [],
                    open_questions: [],
                  },
                  {
                    record_id: 'discussion-unrelated',
                    goal: '咨询测试账号',
                    key_points: ['联系运维获取'],
                    constraints: [],
                    decisions: [],
                    rejected: [],
                    open_questions: [],
                  },
                ],
                ignored: [],
              }),
            },
          }],
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'mock-model',
        usage: { prompt_tokens: 20, completion_tokens: 20 },
        choices: [{
          message: {
            content: JSON.stringify({
              context_selection: {
                used_summary_ids: ['discussion-1'],
                excluded_summaries: [{
                  record_id: 'discussion-unrelated',
                  reason: '与登录代码 diff 无关',
                }],
              },
              goal: '实现 JWT 登录',
              summary: '新增 loginWithJwt 登录函数。',
              decisions: [{
                choice: '使用 JWT 登录',
                reason: '讨论中确定',
                confidence: 'high',
                evidence: [{ repository: 'repo', path: 'src/auth.js', line_start: 1, line_end: 2 }],
              }],
              uncertainties: [],
              confidence: 'high',
            }),
          },
        }],
      }),
    };
  };

  try {
    const space = { repositories: [{ path: repo }] };
    let resolveJob;
    const jobDone = new Promise((resolve) => { resolveJob = resolve; });
    const generated = await generateInferenceState({
      captureV1Directory: capture,
      space,
      recordId: 'implementation-1',
      userDataDirectory: userData,
      notify: (event) => {
        if (event?.state === 'ready' || event?.state === 'failed') resolveJob(event);
      },
    });
    assert.equal(generated.ok, true);
    assert.equal(generated.state, 'running');
    const finalEvent = await jobDone;
    assert.equal(finalEvent.state, 'ready');
    assert.equal(requests.length, 2);

    const preprocessUser = requests[0].messages[1].content;
    const preprocessMatch = /<discussions>\n([\s\S]*)\n<\/discussions>/.exec(preprocessUser);
    assert.ok(preprocessMatch);
    const preprocessPayload = JSON.parse(preprocessMatch[1]);
    assert.deepEqual(Object.keys(preprocessPayload), ['discussions']);
    assert.equal(preprocessPayload.discussions.length, 2);
    assert.equal(preprocessUser.includes('diff --git'), false);
    assert.equal(preprocessUser.includes('loginWithJwt'), false);
    assert.equal(preprocessUser.includes('按这个方案干吧'), false);

    const inferenceUser = requests[1].messages[1].content;
    const inferenceMatch = /<evidence>\n([\s\S]*)\n<\/evidence>/.exec(inferenceUser);
    assert.ok(inferenceMatch);
    const inferencePayload = JSON.parse(inferenceMatch[1]);
    assert.equal(inferencePayload.meta.discussion_context.candidate_turns, 2);
    assert.equal(inferencePayload.meta.discussion_context.summarized_turns, 2);
    assert.equal(inferencePayload.meta.discussion_context.preprocess_ignored_turns, 0);
    assert.equal(inferencePayload.discussion_summaries.length, 2);
    assert.equal(inferencePayload.current_turn.user_prompt, '按这个方案干吧');
    assert.equal(inferencePayload.diffs[0].path, 'src/auth.js');
    assert.match(inferencePayload.diffs[0].hunks[0], /loginWithJwt/);

    const state = await getInferenceState({
      captureV1Directory: capture,
      space,
      recordId: 'implementation-1',
      userDataDirectory: userData,
    });
    assert.equal(state.state, 'ready');
    assert.equal(state.result.goal, '实现 JWT 登录');
    assert.equal(state.meta.evidence.discussion_candidates, 2);
    assert.equal(state.meta.evidence.discussion_turns_summarized, 2);
    assert.equal(state.meta.evidence.discussion_turns_preprocess_ignored, 0);
    assert.equal(state.meta.evidence.discussion_turns_selected, 1);
    assert.equal(state.meta.evidence.discussion_turns_excluded_by_inference, 1);
    assert.equal(state.meta.preprocess.prompt_version, PREPROCESS_PROMPT_VERSION);
    assert.deepEqual(state.meta.contextSelection.used_record_ids, ['discussion-1']);
    assert.equal(state.preview.discussionSummarizedCount, 2);
    assert.equal(state.preview.discussionPreprocessIgnoredCount, 0);
    assert.equal(state.preview.discussionSelectedCount, 1);
    assert.equal(state.preview.discussionExcludedByInferenceCount, 1);
  } finally {
    if (previousFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = previousFetch;
    for (const name of envNames) {
      if (previousEnv[name] === undefined) delete process.env[name];
      else process.env[name] = previousEnv[name];
    }
    fs.rmSync(fixture.base, { recursive: true, force: true });
  }
});
