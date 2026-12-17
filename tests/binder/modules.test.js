// 2026-12-16 pj 创建：模块解析绑定测试，覆盖 JS/Java/Python 导入、别名、重导出与外部未解析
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
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'whyweave-modules-'));
  const db = openRepositoryDatabase(path.join(base, 'index.sqlite'));
  const client = new ParserWorkerClient({ assetsDir: ASSETS_DIR, timeoutMs: 15000 });
  try {
    for (const entry of files) {
      const result = await client.parse({
        relativePath: entry.relativePath,
        language: entry.language,
        text: entry.text,
      });
      assert.equal(result.status, 'parsed', `${entry.relativePath} 未解析成功: ${result.message || ''}`);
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
    SELECT f.relative_path, r.name, r.role, r.detail, r.start_byte,
           b.status, b.method, b.confidence,
           s.qualified_name AS target_symbol, s.kind AS target_kind,
           tf.relative_path AS target_file
    FROM reference_sites r
    JOIN files f ON f.file_id = r.file_id
    JOIN reference_bindings b ON b.reference_id = r.reference_id
    LEFT JOIN symbols s ON s.symbol_id = b.target_symbol_id
    LEFT JOIN files tf ON tf.file_id = b.target_file_id
    ORDER BY f.relative_path, r.start_byte, r.reference_id
  `).all().map((row) => ({ ...row }));
}

function findBinding(bindings, filePath, name, role, index = 0) {
  const matches = bindings.filter((entry) => entry.relative_path === filePath &&
    entry.name === name && entry.role === role);
  assert.ok(matches.length > index, `未找到绑定 ${filePath}:${name}:${role}[${index}]`);
  return matches[index];
}

function listCandidateCounts(db) {
  return db.prepare(`
    SELECT rc.reference_id, r.name, COUNT(*) AS count
    FROM reference_candidates rc
    JOIN reference_sites r ON r.reference_id = rc.reference_id
    GROUP BY rc.reference_id
  `).all().map((row) => ({ ...row }));
}

test('JavaScript 默认/命名/别名导入、重导出链、export * 与外部模块解析', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'src/util.js',
      language: 'javascript',
      text: 'export function helper() { return 1; }\nexport class Service { run() { return 2; } }\nexport default function main() { return 3; }\n',
    },
    {
      relativePath: 'src/reexport.js',
      language: 'javascript',
      text: "export { helper as relay } from './util.js';\n",
    },
    {
      relativePath: 'src/barrel.js',
      language: 'javascript',
      text: "export * from './reexport.js';\n",
    },
    {
      relativePath: 'src/index.js',
      language: 'javascript',
      text: "import main from './util.js';\n"
        + "import { Service as Svc } from './util.js';\n"
        + "import { relay } from './barrel.js';\n"
        + "import * as utilNs from './util.js';\n"
        + "import fs from 'node:fs';\n"
        + "main();\nrelay();\nutilNs.helper();\nconst s = new Svc();\ns.run();\nfs.readFile();\n",
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const importMain = findBinding(bindings, 'src/index.js', 'main', 'import');
    assert.equal(importMain.status, 'resolved');
    assert.equal(importMain.method, 'import_path');
    assert.equal(importMain.target_symbol, 'main');
    const importSvc = findBinding(bindings, 'src/index.js', 'Svc', 'import');
    assert.equal(importSvc.status, 'resolved');
    assert.equal(importSvc.target_symbol, 'Service');
    const importRelay = findBinding(bindings, 'src/index.js', 'relay', 'import');
    assert.equal(importRelay.status, 'resolved');
    assert.equal(importRelay.target_symbol, 'helper');
    const importNamespace = findBinding(bindings, 'src/index.js', 'utilNs', 'import');
    assert.equal(importNamespace.status, 'resolved');
    assert.equal(importNamespace.target_file, 'src/util.js');
    assert.equal(importNamespace.target_symbol, null);
    const importExternal = findBinding(bindings, 'src/index.js', 'fs', 'import');
    assert.equal(importExternal.status, 'unresolved');
    assert.equal(importExternal.method, 'import_path');

    const callMain = findBinding(bindings, 'src/index.js', 'main', 'call');
    assert.equal(callMain.status, 'resolved');
    assert.equal(callMain.method, 'import_path');
    assert.equal(callMain.target_symbol, 'main');
    const callRelay = findBinding(bindings, 'src/index.js', 'relay', 'call');
    assert.equal(callRelay.status, 'resolved');
    assert.equal(callRelay.target_symbol, 'helper');
    const callNamespaceMember = findBinding(bindings, 'src/index.js', 'helper', 'call');
    assert.equal(callNamespaceMember.status, 'resolved');
    assert.equal(callNamespaceMember.method, 'import_path');
    assert.equal(callNamespaceMember.target_symbol, 'helper');
    const newService = findBinding(bindings, 'src/index.js', 'Svc', 'type_use');
    assert.equal(newService.status, 'resolved');
    assert.equal(newService.target_symbol, 'Service');
    const runCall = findBinding(bindings, 'src/index.js', 'run', 'call');
    assert.equal(runCall.status, 'resolved');
    assert.equal(runCall.method, 'static_type');
    assert.equal(runCall.target_symbol, 'Service.run');
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});

test('Python 相对导入、别名、包重导出、模块别名与通配歧义解析', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'pkg/util.py',
      language: 'python',
      text: 'def helper():\n    return 1\n\nclass Service:\n    def run(self):\n        return 2\n',
    },
    {
      relativePath: 'pkg/__init__.py',
      language: 'python',
      text: 'from .util import helper\n',
    },
    {
      relativePath: 'pkg/a.py',
      language: 'python',
      text: 'def shared():\n    return 1\n',
    },
    {
      relativePath: 'pkg/b.py',
      language: 'python',
      text: 'def shared():\n    return 2\n',
    },
    {
      relativePath: 'pkg/consumer.py',
      language: 'python',
      text: 'from .util import helper as h\n'
        + 'from pkg import helper as root_helper\n'
        + 'import pkg.util as util_mod\n'
        + 'from pkg.a import *\n'
        + 'from pkg.b import *\n'
        + 'import os\n'
        + 'h()\n'
        + 'root_helper()\n'
        + 'util_mod.helper()\n'
        + 'shared()\n'
        + 'os.getcwd()\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const importAlias = findBinding(bindings, 'pkg/consumer.py', 'h', 'import');
    assert.equal(importAlias.status, 'resolved');
    assert.equal(importAlias.method, 'import_path');
    assert.equal(importAlias.target_symbol, 'helper');
    const importRoot = findBinding(bindings, 'pkg/consumer.py', 'root_helper', 'import');
    assert.equal(importRoot.status, 'resolved');
    assert.equal(importRoot.target_symbol, 'helper');
    const importModule = findBinding(bindings, 'pkg/consumer.py', 'util_mod', 'import');
    assert.equal(importModule.status, 'resolved');
    assert.equal(importModule.target_file, 'pkg/util.py');
    assert.equal(importModule.target_symbol, null);
    const importExternal = findBinding(bindings, 'pkg/consumer.py', 'os', 'import');
    assert.equal(importExternal.status, 'unresolved');
    assert.equal(importExternal.method, 'import_path');

    const callAlias = findBinding(bindings, 'pkg/consumer.py', 'h', 'call');
    assert.equal(callAlias.status, 'resolved');
    assert.equal(callAlias.target_symbol, 'helper');
    const callRoot = findBinding(bindings, 'pkg/consumer.py', 'root_helper', 'call');
    assert.equal(callRoot.status, 'resolved');
    assert.equal(callRoot.target_symbol, 'helper');
    const callModuleMember = findBinding(bindings, 'pkg/consumer.py', 'helper', 'call');
    assert.equal(callModuleMember.status, 'resolved');
    assert.equal(callModuleMember.method, 'import_path');
    assert.equal(callModuleMember.target_symbol, 'helper');
    const ambiguousCall = findBinding(bindings, 'pkg/consumer.py', 'shared', 'call');
    assert.equal(ambiguousCall.status, 'ambiguous');
    assert.equal(ambiguousCall.method, 'import_path');
    const candidates = listCandidateCounts(repo.db).find((entry) => entry.name === 'shared');
    assert.equal(candidates.count, 2);
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});

test('Python from-import 子模块与别名作为接收者时解析成员调用', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'app/services/__init__.py',
      language: 'python',
      text: '# package marker\n',
    },
    {
      relativePath: 'app/services/auth_service.py',
      language: 'python',
      text: 'def authenticate(db):\n    return db\n',
    },
    {
      relativePath: 'app/api/auth.py',
      language: 'python',
      text: 'from app.services import auth_service\n'
        + 'from app.services import auth_service as auth_svc\n'
        + 'def handler(db):\n'
        + '    auth_service.authenticate(db)\n'
        + '    return auth_svc.authenticate(db)\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const importModule = findBinding(bindings, 'app/api/auth.py', 'auth_service', 'import');
    assert.equal(importModule.status, 'resolved');
    assert.equal(importModule.method, 'import_path');
    assert.equal(importModule.target_file, 'app/services/auth_service.py');
    assert.equal(importModule.target_symbol, null);
    const calls = bindings.filter((entry) => entry.relative_path === 'app/api/auth.py'
      && entry.name === 'authenticate' && entry.role === 'call');
    assert.equal(calls.length, 2);
    for (const call of calls) {
      assert.equal(call.status, 'resolved');
      assert.equal(call.method, 'import_path');
      assert.equal(call.target_symbol, 'authenticate');
      assert.equal(call.target_file, 'app/services/auth_service.py');
    }
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});

test('Java 显式类型导入、静态导入、同包类型与静态成员解析', async () => {
  const repo = await indexRepository([
    {
      relativePath: 'com/acme/util/Helper.java',
      language: 'java',
      text: 'package com.acme.util;\n'
        + 'public class Helper {\n'
        + '  public static int size() { return 1; }\n'
        + '  public int run() { return 2; }\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/app/Other.java',
      language: 'java',
      text: 'package com.acme.app;\n'
        + 'public class Other {\n'
        + '  public int act() { return 3; }\n'
        + '}\n',
    },
    {
      relativePath: 'com/acme/app/Main.java',
      language: 'java',
      text: 'package com.acme.app;\n'
        + 'import com.acme.util.Helper;\n'
        + 'import static com.acme.util.Helper.size;\n'
        + 'public class Main {\n'
        + '  private Other other;\n'
        + '  public int go() {\n'
        + '    Helper h = new Helper();\n'
        + '    Other local = other;\n'
        + '    int a = h.run();\n'
        + '    int b = size();\n'
        + '    return local.act();\n'
        + '  }\n'
        + '}\n',
    },
  ]);
  try {
    const bindings = listBindings(repo.db);
    const importHelper = bindings.find((entry) => entry.relative_path === 'com/acme/app/Main.java' &&
      entry.role === 'import' && entry.name === 'Helper');
    assert.equal(importHelper.status, 'resolved');
    assert.equal(importHelper.target_symbol, 'Helper');
    const importStatic = bindings.find((entry) => entry.relative_path === 'com/acme/app/Main.java' &&
      entry.role === 'import' && entry.name === 'size');
    assert.equal(importStatic.status, 'resolved');
    assert.equal(importStatic.target_symbol, 'Helper.size');
    const samePackageType = findBinding(bindings, 'com/acme/app/Main.java', 'Other', 'type_use');
    assert.equal(samePackageType.status, 'resolved');
    assert.equal(samePackageType.target_symbol, 'Other');
    const methodCall = findBinding(bindings, 'com/acme/app/Main.java', 'run', 'call');
    assert.equal(methodCall.status, 'resolved');
    assert.equal(methodCall.method, 'static_type');
    assert.equal(methodCall.target_symbol, 'Helper.run');
    const staticCall = findBinding(bindings, 'com/acme/app/Main.java', 'size', 'call');
    assert.equal(staticCall.status, 'resolved');
    assert.equal(staticCall.method, 'import_path');
    assert.equal(staticCall.target_symbol, 'Helper.size');
    const localCall = findBinding(bindings, 'com/acme/app/Main.java', 'act', 'call');
    assert.equal(localCall.status, 'resolved');
    assert.equal(localCall.method, 'static_type');
    assert.equal(localCall.target_symbol, 'Other.act');
  } finally {
    await repo.client.terminate();
    repo.db.close();
    fs.rmSync(repo.base, { recursive: true, force: true });
  }
});
