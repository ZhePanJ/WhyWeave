// 2026-12-16 pj 创建：Parser Worker 与 JavaScript 适配器测试
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

const JS_SAMPLE = `import def, { a as b } from "./module.js";
import * as ns from "./namespace.js";
// commentOnly
const label = "stringOnly";
class Service extends BaseService {
  constructor(value) {
    super(value);
  }
  run(input) {
    const local = input + b;
    if (local) {
      const nested = local + 1;
    }
    helper.call(local);
    this.count = local;
    return ns.util(local);
  }
}
function helper(param) {
  return param;
}
`;

async function withClient(fn) {
  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 10000 });
  try {
    await fn(client);
  } finally {
    await client.terminate();
  }
}

test('首次解析前不启动 Worker，解析后按需启动', async () => {
  await withClient(async (client) => {
    assert.equal(client.isStarted(), false);
    const unsupported = await client.parse({ relativePath: 'a.rb', language: 'ruby', text: 'puts 1' });
    assert.equal(unsupported.status, 'unsupported');
    assert.equal(client.isStarted(), false);
    const result = await client.parse({ relativePath: 'a.js', language: 'javascript', text: 'function f(){ return 1; }' });
    assert.equal(result.status, 'parsed');
    assert.equal(client.isStarted(), true);
  });
});

test('JavaScript 适配器输出声明、作用域、引用与结构关系并排除声明/注释/字符串', async () => {
  await withClient(async (client) => {
    const result = await client.parse({ relativePath: 'service.js', language: 'javascript', text: JS_SAMPLE });
    assert.equal(result.status, 'parsed');
    const { scopes, symbols, references } = result.facts;
    const symbolNames = symbols.map((symbol) => symbol.name);
    for (const expected of ['Service', 'constructor', 'run', 'label', 'value', 'input', 'local', 'helper', 'param']) {
      assert.ok(symbolNames.includes(expected), `缺少声明 ${expected}`);
    }
    assert.ok(symbols.some((s) => s.name === 'run' && s.qualifiedName === 'Service.run'));
    assert.ok(symbols.some((s) => s.name === 'local' && s.kind === 'variable'));
    assert.ok(symbols.some((s) => s.name === 'input' && s.kind === 'parameter'));
    assert.ok(scopes.some((scope) => scope.kind === 'class' && scope.name === 'Service'));
    assert.ok(scopes.some((scope) => scope.kind === 'function' && scope.name === 'helper'));
    assert.ok(scopes.some((scope) => scope.kind === 'block'));

    const refNames = references.map((ref) => ref.name);
    assert.equal(refNames.includes('commentOnly'), false);
    assert.equal(refNames.includes('stringOnly'), false);
    assert.equal(references.some((ref) => ref.name === 'Service' && ref.role === 'extends'), false);

    const extendsRef = references.find((ref) => ref.role === 'extends');
    assert.equal(extendsRef.name, 'BaseService');

    const importRefs = references.filter((ref) => ref.role === 'import');
    assert.deepEqual(
      importRefs.map((ref) => [ref.name, JSON.parse(ref.detail).specifier, JSON.parse(ref.detail).importedName]),
      [
        ['def', './module.js', 'default'],
        ['b', './module.js', 'a'],
        ['ns', './namespace.js', '*'],
      ]
    );

    const callRefs = references.filter((ref) => ref.role === 'call').map((ref) => ref.name);
    assert.ok(callRefs.includes('call'));
    assert.ok(callRefs.includes('util'));

    const writeRefs = references.filter((ref) => ref.role === 'write').map((ref) => ref.name);
    assert.ok(writeRefs.includes('count'));

    const declarationsNotReferences = references.some(
      (ref) => ref.name === 'Service' && ref.role === 'read'
    );
    assert.equal(declarationsNotReferences, false);
    assert.equal(refNames.includes('label'), false);
  });
});

test('语法错误返回 parse_error，未知扩展语言返回 unsupported', async () => {
  await withClient(async (client) => {
    const broken = await client.parse({
      relativePath: 'broken.js',
      language: 'javascript',
      text: 'function broken( {',
    });
    assert.equal(broken.status, 'parse_error');
    assert.ok(broken.message.includes('broken.js'));
    const unsupported = await client.parse({ relativePath: 'a.ts', language: 'typescript', text: 'const a: number = 1;' });
    assert.equal(unsupported.status, 'unsupported');
  });
});
