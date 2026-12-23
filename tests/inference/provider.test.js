// 创建时间：2026-12-23
// 创建者：pj
// 作用：验证多模型配置的旧配置迁移、新增、切换、删除以及环境变量覆盖行为。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const provider = require('../../inference/provider');

const BASE_INPUT = Object.freeze({
  baseUrl: 'https://one.example/v1',
  model: 'model-one',
  apiKey: 'key-one',
  temperature: 0.2,
  maxTokens: 4096,
  timeoutMs: 300000,
  responseFormat: true,
  disableThinking: false,
});

async function createTempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'whyweave-provider-'));
}

async function readStoredJson(dir) {
  return JSON.parse(await fs.readFile(path.join(dir, 'inference-config.json'), 'utf8'));
}

test('旧版单配置迁移为一个配置并在保存后写入多配置结构', async () => {
  const dir = await createTempDir();
  try {
    await fs.writeFile(path.join(dir, 'inference-config.json'), JSON.stringify({
      version: 1,
      baseUrl: 'https://legacy.example/v1',
      model: 'legacy-model',
      apiKey: 'legacy-key',
      temperature: 0.3,
      maxTokens: 2048,
      timeoutMs: 120000,
      responseFormat: false,
      disableThinking: true,
    }));
    const state = await provider.getInferenceSettingsState(dir);
    assert.equal(state.profiles.length, 1);
    assert.equal(state.profiles[0].name, 'legacy-model');
    assert.equal(state.config.model, 'legacy-model');
    assert.equal(state.config.apiKeySource, 'file');
    assert.equal(state.activeProfileId, state.profiles[0].id);

    const saved = await provider.saveInferenceConfig(dir, {
      ...BASE_INPUT,
      profileId: state.activeProfileId,
      name: 'Legacy Updated',
    });
    assert.equal(saved.ok, true);
    assert.equal(saved.profiles.length, 1);
    assert.equal(saved.profiles[0].name, 'Legacy Updated');
    const stored = await readStoredJson(dir);
    assert.equal(stored.version, 2);
    assert.equal(stored.profiles.length, 1);
    assert.equal(stored.profiles[0].name, 'Legacy Updated');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('支持新增多个配置、切换生效配置与删除，同一时间仅一个生效', async () => {
  const dir = await createTempDir();
  try {
    const first = await provider.saveInferenceConfig(dir, { ...BASE_INPUT, name: 'Config One' });
    assert.equal(first.ok, true);
    const firstId = first.activeProfileId;

    const second = await provider.saveInferenceConfig(dir, {
      ...BASE_INPUT,
      name: 'Config Two',
      baseUrl: 'https://two.example/v1',
      model: 'model-two',
      apiKey: 'key-two',
    });
    assert.equal(second.ok, true);
    assert.equal(second.profiles.length, 2);
    assert.equal(second.activeProfileId, second.profiles[1].id);
    assert.equal(second.config.model, 'model-two');
    const secondId = second.activeProfileId;

    const selected = await provider.selectInferenceProfile(dir, firstId);
    assert.equal(selected.ok, true);
    assert.equal(selected.activeProfileId, firstId);
    assert.equal(selected.config.model, 'model-one');
    assert.equal(selected.profiles.length, 2);

    const deleted = await provider.deleteInferenceProfile(dir, firstId);
    assert.equal(deleted.ok, true);
    assert.equal(deleted.profiles.length, 1);
    assert.equal(deleted.activeProfileId, secondId);
    assert.equal(deleted.config.model, 'model-two');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('环境变量覆盖当前生效配置的地址与模型，但不改写其他配置存储值', async () => {
  const dir = await createTempDir();
  const envNames = ['WHYWEAVE_INFERENCE_API_KEY', 'WHYWEAVE_INFERENCE_BASE_URL', 'WHYWEAVE_INFERENCE_MODEL'];
  const previous = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));
  try {
    await provider.saveInferenceConfig(dir, { ...BASE_INPUT, name: 'Stored' });
    process.env.WHYWEAVE_INFERENCE_API_KEY = 'env-key';
    process.env.WHYWEAVE_INFERENCE_BASE_URL = 'https://env.example/v1';
    process.env.WHYWEAVE_INFERENCE_MODEL = 'env-model';
    const state = await provider.getInferenceSettingsState(dir);
    assert.equal(state.config.baseUrl, 'https://env.example/v1');
    assert.equal(state.config.model, 'env-model');
    assert.equal(state.config.apiKeySource, 'environment');
    assert.equal(state.profiles[0].baseUrl, 'https://one.example/v1');
    assert.equal(state.profiles[0].model, 'model-one');
  } finally {
    for (const name of envNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
    await fs.rm(dir, { recursive: true, force: true });
  }
});
