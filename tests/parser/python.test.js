// 2026-12-16 pj 创建：Python 适配器声明、作用域、引用与关系测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

const PYTHON_SAMPLE = `import os
import pkg.mod as m
from pkg.util import helper as h, other
# commentOnly
text = "stringOnly"
class Foo(Base):
    field = 1
    def __init__(self, value):
        self.value = value
    def run(self, items: List[int]) -> int:
        local = h(items) + m.x
        obj.method(local)
        return helper(local, other)
`;

test('Python 适配器输出声明、作用域与导入、继承、调用、类型标注关系', async () => {
  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 10000 });
  try {
    const result = await client.parse({ relativePath: 'foo.py', language: 'python', text: PYTHON_SAMPLE });
    assert.equal(result.status, 'parsed');
    const { scopes, symbols, references } = result.facts;
    const symbolKeys = new Set(symbols.map((symbol) => `${symbol.kind}:${symbol.name}`));
    for (const key of [
      'class:Foo', 'field:field', 'method:__init__', 'method:run', 'parameter:self',
      'parameter:value', 'parameter:items', 'variable:local', 'variable:text',
    ]) {
      assert.ok(symbolKeys.has(key), `缺少声明 ${key}`);
    }
    const runSymbol = symbols.find((symbol) => symbol.name === 'run' && symbol.kind === 'method');
    assert.equal(runSymbol.qualifiedName, 'Foo.run');
    assert.ok(scopes.some((scope) => scope.kind === 'class' && scope.name === 'Foo'));
    assert.ok(scopes.some((scope) => scope.kind === 'method' && scope.name === 'run'));

    const imports = references
      .filter((ref) => ref.role === 'import')
      .map((ref) => ({ name: ref.name, detail: JSON.parse(ref.detail) }));
    assert.deepEqual(imports, [
      { name: 'os', detail: { module: 'os', importedName: '*' } },
      { name: 'm', detail: { module: 'pkg.mod', importedName: '*', alias: 'm' } },
      { name: 'h', detail: { module: 'pkg.util', importedName: 'helper', alias: 'h' } },
      { name: 'other', detail: { module: 'pkg.util', importedName: 'other' } },
    ]);

    const extendsRef = references.find((ref) => ref.role === 'extends');
    assert.equal(extendsRef.name, 'Base');

    const typeUses = references.filter((ref) => ref.role === 'type_use').map((ref) => ref.name);
    assert.ok(typeUses.includes('List'));

    const calls = references.filter((ref) => ref.role === 'call').map((ref) => ref.name);
    for (const expected of ['h', 'method', 'helper']) {
      assert.ok(calls.includes(expected), `缺少调用 ${expected}`);
    }

    const writes = references.filter((ref) => ref.role === 'write').map((ref) => ref.name);
    assert.ok(writes.includes('value'));

    const names = references.map((ref) => ref.name);
    assert.equal(names.includes('commentOnly'), false);
    assert.equal(names.includes('stringOnly'), false);
    assert.equal(names.includes('local') && references.some((ref) => ref.name === 'local' && ref.role === 'write'), false);
  } finally {
    await client.terminate();
  }
});
