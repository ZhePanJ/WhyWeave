// 2026-12-16 pj 创建：Java 适配器声明、作用域、引用与关系测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

const JAVA_SAMPLE = `package demo.app;
import java.util.List;
import static java.util.Collections.*;
// commentOnly
public class Foo extends Bar implements Baz {
  private int count;
  private String label = "stringOnly";
  public Foo(int value) {
    this.count = value;
  }
  public int run(List<String> items) {
    int local = count;
    if (local > 0) {
      local++;
    }
    return helper(local) + items.size();
  }
}
`;

test('Java 适配器输出类/方法/字段/参数声明与继承、实现、导入、调用关系', async () => {
  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 10000 });
  try {
    const result = await client.parse({ relativePath: 'Foo.java', language: 'java', text: JAVA_SAMPLE });
    assert.equal(result.status, 'parsed');
    const { scopes, symbols, references } = result.facts;
    const symbolByKey = new Map(symbols.map((symbol) => [`${symbol.kind}:${symbol.name}`, symbol]));
    for (const key of [
      'class:Foo', 'field:count', 'field:label', 'method:Foo', 'method:run', 'parameter:value', 'parameter:items', 'variable:local',
    ]) {
      assert.ok(symbolByKey.has(key), `缺少声明 ${key}`);
    }
    assert.equal(symbolByKey.get('method:run').qualifiedName, 'Foo.run');
    assert.ok(symbolByKey.get('method:run').signature.includes('run(List<String> items)'));
    assert.ok(scopes.some((scope) => scope.kind === 'class' && scope.name === 'Foo'));
    assert.ok(scopes.some((scope) => scope.kind === 'method' && scope.name === 'run'));
    assert.ok(scopes.some((scope) => scope.kind === 'block'));

    const imports = references.filter((ref) => ref.role === 'import').map((ref) => ({
      name: ref.name,
      detail: JSON.parse(ref.detail),
    }));
    assert.deepEqual(imports, [
      { name: 'List', detail: { specifier: 'java.util', importedName: 'List', static: false, wildcard: false } },
      { name: '*', detail: { specifier: 'java.util.Collections', importedName: '*', static: true, wildcard: true } },
    ]);

    const extendsRef = references.find((ref) => ref.role === 'extends');
    assert.equal(extendsRef.name, 'Bar');
    const implementsRef = references.find((ref) => ref.role === 'implements');
    assert.equal(implementsRef.name, 'Baz');

    const typeUses = references.filter((ref) => ref.role === 'type_use').map((ref) => ref.name);
    assert.ok(typeUses.includes('List'));
    assert.ok(typeUses.includes('String'));

    const calls = references.filter((ref) => ref.role === 'call').map((ref) => ref.name);
    assert.ok(calls.includes('helper'));
    assert.ok(calls.includes('size'));

    const writes = references.filter((ref) => ref.role === 'write').map((ref) => ref.name);
    assert.ok(writes.includes('count'));

    const names = references.map((ref) => ref.name);
    assert.equal(names.includes('commentOnly'), false);
    assert.equal(names.includes('stringOnly'), false);
    const declarationReads = references.filter((ref) => ref.name === 'Foo' && ref.role === 'read');
    assert.equal(declarationReads.length, 0);
  } finally {
    await client.terminate();
  }
});
