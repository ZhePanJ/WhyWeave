// 2026-12-16 pj 创建：静态类型绑定测试，覆盖接收者类型、继承、实现、接口目标与歧义候选
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openRepositoryDatabase, updateIndexState } = require('../../code-index/store/repository');
const { replaceFileFacts } = require('../../code-index/scan/scanner');
const { bindRepository } = require('../../code-index/binder/binder');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');

async function indexRepository(files) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-types-'));
  const db = openRepositoryDatabase(path.join(base, 'index.sqlite'));
  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 15000 });
  try {
    for (const entry of files) {
      const result = await client.parse({
        relativePath: entry.relativePath,
        language: entry.language,
        text: entry.text,
      });
      assert.equal(result.status, 'parsed', `${entry.relativePath} 未解析成功`);
      replaceFileFacts(db, {
        relativePath: entry.relativePath,
        language: entry.language,
        sha256: crypto.createHash('sha256').update(entry.text).digest('hex'),
        size: Buffer.byteLength(entry.text),
        mtimeMs: 1,
        grammarVersion: 'test',
        parseStatus: result.status,
      }, result.facts);
    }
    updateIndexState(db, { syntaxStatus: 'ready' });
    const stats = bindRepository(db);
    return { base, db, stats, client };
  } catch (error) {
    await client.terminate();
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
    throw error;
  }
}

function listBindings(db) {
  return db.prepare(`
    SELECT f.relative_path, r.name, r.role, r.start_byte,
           b.status, b.method, b.confidence,
           s.qualified_name AS target_symbol
    FROM reference_sites r
    JOIN files f ON f.file_id = r.file_id
    JOIN reference_bindings b ON b.reference_id = r.reference_id
    LEFT JOIN symbols s ON s.symbol_id = b.target_symbol_id
    ORDER BY f.relative_path, r.start_byte, r.reference_id
  `).all().map((row) => ({ ...row }));
}

function findCall(bindings, filePath, name) {
  const match = bindings.find((entry) => entry.relative_path === filePath &&
    entry.name === name && entry.role === 'call');
  assert.ok(match, `未找到调用绑定 ${filePath}:${name}`);
  return match;
}

test('JavaScript 接收者类型解析自有/继承方法并结合模块命名空间调用', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'src/base.js',
      language: 'javascript',
      text: 'export class Base {\n  greet() { return 1; }\n}\n',
    },
    {
      relativePath: 'src/util.js',
      language: 'javascript',
      text: 'export function helper() { return 2; }\n',
    },
    {
      relativePath: 'src/service.js',
      language: 'javascript',
      text: "import { Base } from './base.js';\n"
        + "import * as util from './util.js';\n"
        + 'export class Service extends Base {\n'
        + '  run() {\n'
        + '    this.greet();\n'
        + '    this.own();\n'
        + '    const local = new Service();\n'
        + '    local.run();\n'
        + '    util.helper();\n'
        + '  }\n'
        + '  own() { return 1; }\n'
        + '}\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const inherited = findCall(bindings, 'src/service.js', 'greet');
    assert.equal(inherited.status, 'resolved');
    assert.equal(inherited.method, 'static_type');
    assert.equal(inherited.target_symbol, 'Base.greet');
    const own = findCall(bindings, 'src/service.js', 'own');
    assert.equal(own.status, 'resolved');
    assert.equal(own.method, 'static_type');
    assert.equal(own.target_symbol, 'Service.own');
    const local = findCall(bindings, 'src/service.js', 'run');
    assert.equal(local.status, 'resolved');
    assert.equal(local.method, 'static_type');
    assert.equal(local.target_symbol, 'Service.run');
    const namespace = findCall(bindings, 'src/service.js', 'helper');
    assert.equal(namespace.status, 'resolved');
    assert.equal(namespace.method, 'import_path');
    assert.equal(namespace.target_symbol, 'helper');
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});

test('Python 实例自身、参数标注类型与继承方法静态绑定', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'pkg/base.py',
      language: 'python',
      text: 'class Base:\n    def greet(self):\n        return 1\n',
    },
    {
      relativePath: 'pkg/service.py',
      language: 'python',
      text: 'from .base import Base\n'
        + 'class Service(Base):\n'
        + '    def run(self):\n'
        + '        self.greet()\n'
        + '        return self.own()\n'
        + '    def own(self):\n'
        + '        return 2\n'
        + 'def use(service: Service):\n'
        + '    return service.run()\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const inherited = findCall(bindings, 'pkg/service.py', 'greet');
    assert.equal(inherited.status, 'resolved');
    assert.equal(inherited.method, 'static_type');
    assert.equal(inherited.target_symbol, 'Base.greet');
    const own = findCall(bindings, 'pkg/service.py', 'own');
    assert.equal(own.status, 'resolved');
    assert.equal(own.method, 'static_type');
    assert.equal(own.target_symbol, 'Service.own');
    const parameter = findCall(bindings, 'pkg/service.py', 'run');
    assert.equal(parameter.status, 'resolved');
    assert.equal(parameter.method, 'static_type');
    assert.equal(parameter.target_symbol, 'Service.run');
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});

test('Java 接口方法静态目标、实现类方法与多接口歧义候选', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'com/acme/shape/Shape.java',
      language: 'java',
      text: 'package com.acme.shape;\n'
        + 'public interface Shape {\n'
        + '  int area();\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/shape/Circle.java',
      language: 'java',
      text: 'package com.acme.shape;\n'
        + 'public class Circle implements Shape {\n'
        + '  public int area() { return 3; }\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/multi/A.java',
      language: 'java',
      text: 'package com.acme.multi;\n'
        + 'public interface A {\n'
        + '  int ping();\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/multi/B.java',
      language: 'java',
      text: 'package com.acme.multi;\n'
        + 'public interface B {\n'
        + '  int ping();\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/multi/C.java',
      language: 'java',
      text: 'package com.acme.multi;\n'
        + 'public abstract class C implements A, B {\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/app/App.java',
      language: 'java',
      text: 'package com.acme.app;\n'
        + 'import com.acme.shape.Shape;\n'
        + 'import com.acme.shape.Circle;\n'
        + 'import com.acme.multi.C;\n'
        + 'public class App {\n'
        + '  public int measure(Shape shape) {\n'
        + '    return shape.area();\n'
        + '  }\n'
        + '  public int circleArea() {\n'
        + '    Circle c = new Circle();\n'
        + '    return c.area();\n'
        + '  }\n'
        + '  public int ambiguous(C c) {\n'
        + '    return c.ping();\n'
        + '  }\n'
        + '}\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const areaCalls = bindings.filter((entry) => entry.relative_path === 'com/acme/app/App.java' &&
      entry.name === 'area' && entry.role === 'call');
    assert.equal(areaCalls.length, 2);
    const interfaceCall = areaCalls.find((entry) => entry.target_symbol === 'Shape.area');
    assert.ok(interfaceCall, '接口调用应静态绑定到接口方法');
    assert.equal(interfaceCall.status, 'resolved');
    assert.equal(interfaceCall.method, 'static_type');
    const classCall = areaCalls.find((entry) => entry.target_symbol === 'Circle.area');
    assert.ok(classCall, '实现类调用应绑定到实现类方法');
    assert.equal(classCall.method, 'static_type');
    const ambiguous = findCall(bindings, 'com/acme/app/App.java', 'ping');
    assert.equal(ambiguous.status, 'ambiguous');
    assert.equal(ambiguous.method, 'static_type');
    assert.equal(ambiguous.target_symbol, null);
    const candidateCount = repo.db.prepare(`
      SELECT COUNT(*) AS count
      FROM reference_candidates rc
      JOIN reference_sites r ON r.reference_id = rc.reference_id
      WHERE r.name = 'ping' AND r.role = 'call'
    `).get().count;
    assert.equal(candidateCount, 2);
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});
