// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试每轮用户输入独立成块、branch_exact/session_linked 关联、跨分支丢弃与作者说明提取。

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { makeTempDir, createRepo, writeFile, commitAll, writeEvent, makeEvent } = require('./helpers');
const { readCaptureEvents } = require('../../intent/dist/main/capture/event-reader');
const { associateEvents } = require('../../intent/dist/main/capture/association');
const { collectUserInputEvidence } = require('../../intent/dist/main/evidence/user-input');
const { collectAuthorNoteEvidence, parseAuthorNote } = require('../../intent/dist/main/capture/author-notes');
const { resolveBranchScope } = require('../../intent/dist/main/git/branch-scope');

test('multi-round prompts stay independent and only associated events survive', async () => {
  const repo = path.join(makeTempDir(), 'capture-repo');
  createRepo(repo);
  writeFile(repo, 'a.txt', 'a\n');
  commitAll(repo, 'base');
  const { git } = require('./helpers');
  git(repo, ['checkout', '-q', '-b', 'feature/intent']);
  writeFile(repo, 'b.txt', 'b\n');
  const featureSha = commitAll(repo, 'feature');
  const scope = await resolveBranchScope('space-1', [repo]);
  const eventsDir = path.join(makeTempDir('events-'), 'events');
  const authorNote = {
    schema_version: 1,
    kind: 'whyweave_author_note',
    goal: '补充多轮输入证据',
    implementation_summary: '读取原始事件逐轮成块',
    decisions: [{ choice: '按 event_id 保留', reason: '避免折叠', basis: 'user_prompt', code_refs: [] }],
  };
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-prompt-1',
    captured_at: '2026-12-18T10:00:00.000Z',
    hook_event: 'UserPromptSubmit',
    user_prompt: '第一轮：实现分支意图推断',
    repositories: [{ root: repo, branch: 'feature/intent', head_sha: featureSha }],
    session_id: 's1',
    turn_id: 't1',
  }));
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-stop',
    captured_at: '2026-12-18T10:00:05.000Z',
    hook_event: 'Stop',
    last_assistant_message: `完成。\n\n### WhyWeave 作者说明\n\`\`\`json\n${JSON.stringify(authorNote, null, 2)}\n\`\`\``,
    repositories: [{ root: repo, branch: 'feature/intent', head_sha: featureSha }],
    session_id: 's1',
    turn_id: 't1',
  }));
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-prompt-2',
    captured_at: '2026-12-18T10:00:10.000Z',
    hook_event: 'UserPromptSubmit',
    user_prompt: '第二轮：文档没更新，但需求改成保留每轮输入',
    repositories: [],
    session_id: 's1',
    turn_id: 't1',
  }));
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-other-branch',
    captured_at: '2026-12-18T10:00:15.000Z',
    hook_event: 'UserPromptSubmit',
    user_prompt: '其他分支的输入',
    repositories: [{ root: repo, branch: 'main', head_sha: featureSha }],
    session_id: 's2',
    turn_id: 't2',
  }));
  writeEvent(eventsDir, makeEvent({
    event_id: 'evt-orphan',
    captured_at: '2026-12-18T10:00:20.000Z',
    hook_event: 'UserPromptSubmit',
    user_prompt: '无法关联的输入',
    repositories: [],
    session_id: 's3',
    turn_id: 't3',
  }));
  const events = await readCaptureEvents(eventsDir);
  assert.equal(events.length, 5);
  const association = await associateEvents(events, scope);
  assert.equal(association.associated.length, 3);
  assert.equal(association.discarded, 1);
  assert.equal(association.unassociated, 1);
  const promptEvents = association.associated.filter((item) => item.event.hookEvent === 'UserPromptSubmit');
  assert.equal(promptEvents.length, 2);
  assert.equal(promptEvents[0].association, 'branch_exact');
  assert.equal(promptEvents[1].association, 'session_linked');
  const chunks = collectUserInputEvidence(association.associated);
  assert.equal(chunks.length, 2);
  assert.notEqual(chunks[0].id, chunks[1].id);
  assert.equal(chunks[0].roundIndex, 1);
  assert.equal(chunks[1].roundIndex, 2);
  assert.equal(chunks[0].association, 'branch_exact');
  assert.equal(chunks[1].association, 'session_linked');
  assert.ok(chunks[1].content.includes('需求改成保留每轮输入'));

  const parsed = parseAuthorNote(events.find((event) => event.eventId === 'evt-stop')?.assistantMessage);
  assert.equal(parsed.goal, '补充多轮输入证据');
  const englishParsed = parseAuthorNote(
    `Done.\n\n### WhyWeave Author Note\n\`\`\`json\n${JSON.stringify({
      ...authorNote,
      goal: 'Add English author note parsing',
    })}\n\`\`\``,
  );
  assert.equal(englishParsed.goal, 'Add English author note parsing');
  const notes = collectAuthorNoteEvidence(association.associated);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].type, 'author_note');
  assert.ok(notes[0].content.includes('读取原始事件逐轮成块'));
});
