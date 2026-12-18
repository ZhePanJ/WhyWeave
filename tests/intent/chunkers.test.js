// 创建时间：2026-12-18
// 创建者：pj
// 作用：测试 Markdown/长文本切块的行号、标题路径、围栏跳过与哈希行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const { chunkMarkdown } = require('../../intent/dist/main/evidence/markdown-chunker');
const { chunkText } = require('../../intent/dist/main/evidence/text-chunker');

test('markdown chunker keeps heading path, line numbers and skips fenced headings', () => {
  const markdown = [
    '# PRD',
    '',
    '简介。',
    '',
    '## 范围',
    '',
    '```md',
    '# 不是标题',
    '```',
    '',
    '范围内容。',
  ].join('\n');
  const chunks = chunkMarkdown(markdown);
  assert.ok(chunks.length >= 2);
  const scopeChunk = chunks.find((chunk) => chunk.headingPath === 'PRD / 范围');
  assert.ok(scopeChunk);
  assert.equal(scopeChunk.title, '范围');
  assert.ok(scopeChunk.content.includes('# 不是标题'));
  assert.ok(scopeChunk.lineStart >= 5);
  assert.equal(scopeChunk.contentHash.length, 64);
});

test('text chunker splits long prompts into indexed segments', () => {
  const text = Array.from({ length: 120 }, (_, index) => `第${index}条需求说明。`).join('');
  const text2 = `${'需求说明'.repeat(60)}`;
  assert.ok(chunkText(text2, 120).length > 1);
  const segments = chunkText(text, 120);
  assert.ok(segments.length > 1);
  assert.equal(segments[0].index, 0);
  assert.ok(segments.every((segment) => segment.content.length <= 120));
  assert.equal(new Set(segments.map((segment) => segment.contentHash)).size, segments.length);
});
