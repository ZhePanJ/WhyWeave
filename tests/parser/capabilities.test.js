// 2026-12-16 pj 创建：语言能力表测试，校验能力声明、适配器输出范围与不支持角色绑定状态
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ParserWorkerClient } = require('../../code-index/parser/worker-client');
const { ASSETS_DIR } = require('../../scripts/prepare-grammars');
const { supportedLanguages, getAdapterCapabilities } = require('../../code-index/parser/adapters');
const {
  CAPABILITIES,
  getLanguageCapabilities,
  supportsReferenceRole,
  supportsDeclarationKind,
  getRelationCapability,
  getUnsupportedCapabilities,
  supportedCapabilityLanguages,
} = require('../../code-index/parser/adapters/capabilities');
const { openRepositoryDatabase, updateIndexState } = require('../../code-index/store/repository');
const { replaceFileFacts } = require('../../code-index/scan/scanner');
const { bindRepository } = require('../../code-index/binder/binder');

const SAMPLES = {
  javascript: {
    relativePath: 'sample.js',
    text: 'import { Base } from "./base.js";\n'
      + 'export class Service extends Base {\n'
      + '  run() {\n'
      + '    const local = new Service();\n'
      + '    this.count = 1;\n'
      + '    return local.run();\n'
      + '  }\n'
      + '}\n',
  },
  java: {
    relativePath: 'Service.java',
    text: 'package com.acme;\n'
      + 'interface Runner { int run(); }\n'
      + 'public class Service implements Runner {\n'
      + '  private int count;\n'
      + '  public int run() {\n'
      + '    Runner other = new Service();\n'
      + '    return other.run();\n'
      + '  }\n'
      + '}\n',
  },
  python: {
    relativePath: 'service.py',
    text: 'from .base import Base\n'
      + 'class Service(Base):\n'
      + '    def run(self, item: int):\n'
      + '        self.value = item\n'
      + '        return self.helper(item)\n'
      + '    def helper(self, value):\n'
      + '        return value\n',
  },
};

test('能力表覆盖 Java/JavaScript/Python 并与适配器声明范围一致', async () => {
  assert.deepEqual([...supportedCapabilityLanguages()].sort(), [...supportedLanguages()].sort());
  for (const language of ['javascript', 'java', 'python']) {
    const capabilities = getLanguageCapabilities(language);
    assert.equal(capabilities.language, language);
    assert.ok(capabilities.declarations.length > 0);
    assert.ok(capabilities.scopes.length > 0);
    assert.ok(capabilities.referenceRoles.length > 0);
    assert.ok(getUnsupportedCapabilities(language).length > 0);
    assert.equal(getAdapterCapabilities(language), capabilities);
  }
  assert.equal(supportsReferenceRole('javascript', 'implements'), false);
  assert.equal(getRelationCapability('javascript', 'implements'), false);
  assert.ok(getUnsupportedCapabilities('javascript').includes('implements'));
  assert.equal(supportsDeclarationKind('java', 'interface'), true);
  assert.equal(getRelationCapability('java', 'implements'), true);
  assert.equal(getRelationCapability('java', 'reexports'), false);
  assert.equal(getRelationCapability('python', 'reexports'), true);
  assert.equal(getRelationCapability('python', 'importAliases'), true);
  assert.equal(supportsReferenceRole('unknown', 'call'), false);
  assert.ok(getUnsupportedCapabilities('unknown').includes('language_not_supported'));

  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 15000 });
  try {
    for (const language of ['javascript', 'java', 'python']) {
      const sample = SAMPLES[language];
      const result = await client.parse({ relativePath: sample.relativePath, language, text: sample.text });
      assert.equal(result.status, 'parsed', `${language} 样例未解析成功`);
      const capabilities = CAPABILITIES[language];
      for (const scope of result.facts.scopes) {
        assert.ok(capabilities.scopes.includes(scope.kind), `${language} 作用域 ${scope.kind} 未声明`);
      }
      for (const symbol of result.facts.symbols) {
        assert.ok(
          capabilities.declarations.includes(symbol.kind),
          `${language} 声明 ${symbol.kind} 未声明`
        );
      }
      for (const reference of result.facts.references) {
        assert.ok(
          capabilities.referenceRoles.includes(reference.role),
          `${language} 引用角色 ${reference.role} 未声明`
        );
      }
    }
  } finally {
    await client.terminate();
  }
});

test('能力表未支持的引用角色在绑定阶段标记为 unsupported', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-capabilities-'));
  const db = openRepositoryDatabase(path.join(base, 'index.sqlite'));
  try {
    const range = {
      startByte: 0,
      endByte: 5,
      startRow: 0,
      startColumn: 0,
      endRow: 0,
      endColumn: 5,
    };
    replaceFileFacts(db, {
      relativePath: 'src/a.js',
      language: 'javascript',
      sha256: 'a'.repeat(64),
      size: 10,
      mtimeMs: 1,
      grammarVersion: 'test',
      parseStatus: 'parsed',
    }, {
      scopes: [{ kind: 'module', name: null, parentIndex: null, ...range }],
      symbols: [{ name: 'A', qualifiedName: 'A', kind: 'class', scopeIndex: 0, signature: null, ...range }],
      references: [{
        name: 'Iface',
        role: 'implements',
        scopeIndex: 0,
        ownerSymbolIndex: 0,
        ...range,
      }],
    });
    updateIndexState(db, { syntaxStatus: 'ready' });
    const stats = bindRepository(db);
    assert.equal(stats.unsupported, 1);
    const binding = db.prepare(`
      SELECT status, target_symbol_id, method
      FROM reference_bindings b
      JOIN reference_sites r ON r.reference_id = b.reference_id
      WHERE r.name = 'Iface' AND r.role = 'implements'
    `).get();
    assert.equal(binding.status, 'unsupported');
    assert.equal(binding.target_symbol_id, null);
    assert.equal(binding.method, null);
  } finally {
    db.close();
    fs.rmSync(base, { recursive: true, force: true });
  }
});
