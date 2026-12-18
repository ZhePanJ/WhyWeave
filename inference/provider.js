// 创建时间：2026-12-15
// 创建者：pj
// 作用：读写 AI 模型配置、调用 OpenAI 兼容的聊天补全接口并执行连通性测试，不向渲染进程暴露密钥。

const fs = require('node:fs/promises');
const path = require('node:path');

const CONFIG_FILE_NAME = 'inference-config.json';
const CONNECTION_TEST_PROMPTS = Object.freeze({
  system: '你是连通性测试助手，只返回一个简短的 JSON 对象。',
  user: '请只返回 JSON：{"ok": true}',
});
const INFERENCE_DEFAULTS = Object.freeze({
  provider: 'openai-compatible',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  temperature: 0.2,
  maxTokens: 4096,
  timeoutMs: 300000,
  responseFormat: true,
  disableThinking: false,
});

function createProviderError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function getConfigFilePath(userDataDirectory) {
  return path.join(userDataDirectory, CONFIG_FILE_NAME);
}

// 读取原始配置文件；文件不存在或内容损坏时返回空对象供默认值回退。
async function readRawConfig(userDataDirectory) {
  try {
    const raw = await fs.readFile(getConfigFilePath(userDataDirectory), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // 配置文件可选；缺失或损坏时回退到默认值与环境变量。
  }
  return {};
}

// 获取可用的系统密钥加密能力；在非 Electron 环境或系统不支持时返回 null。
function getSafeStorage() {
  try {
    const electron = require('electron');
    if (!electron || typeof electron !== 'object' || !electron.safeStorage) return null;
    return electron.safeStorage.isEncryptionAvailable() ? electron.safeStorage : null;
  } catch {
    return null;
  }
}

// 从原始配置中还原 API Key：优先解密 safeStorage 密文，其次读取旧版明文字段。
function readStoredApiKey(rawConfig) {
  if (typeof rawConfig.apiKeyEncrypted === 'string' && rawConfig.apiKeyEncrypted.length > 0) {
    const safeStorage = getSafeStorage();
    if (safeStorage) {
      try {
        return safeStorage.decryptString(Buffer.from(rawConfig.apiKeyEncrypted, 'base64')).trim();
      } catch {
        return '';
      }
    }
  }
  return typeof rawConfig.apiKey === 'string' ? rawConfig.apiKey.trim() : '';
}

function toBoundedNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

// 把配置文件、环境变量与推荐默认值合并为实际生效的推断配置。
async function getInferenceConfig(userDataDirectory) {
  const fileConfig = await readRawConfig(userDataDirectory);
  const env = process.env;
  const baseUrl = String(env.WHYWEAVE_INFERENCE_BASE_URL || fileConfig.baseUrl || INFERENCE_DEFAULTS.baseUrl).trim();
  const model = String(env.WHYWEAVE_INFERENCE_MODEL || fileConfig.model || INFERENCE_DEFAULTS.model).trim();
  const storedApiKey = readStoredApiKey(fileConfig);
  const envApiKey = String(env.WHYWEAVE_INFERENCE_API_KEY || '').trim();
  const apiKey = envApiKey || storedApiKey;
  const temperature = toBoundedNumber(
    fileConfig.temperature,
    INFERENCE_DEFAULTS.temperature,
    0,
    2,
  );
  const maxTokens = Math.round(toBoundedNumber(
    fileConfig.maxTokens,
    INFERENCE_DEFAULTS.maxTokens,
    1,
    32768,
  ));
  const timeoutMs = Math.round(toBoundedNumber(
    fileConfig.timeoutMs,
    INFERENCE_DEFAULTS.timeoutMs,
    1000,
    600000,
  ));
  const responseFormat = typeof fileConfig.responseFormat === 'boolean'
    ? fileConfig.responseFormat
    : INFERENCE_DEFAULTS.responseFormat;
  const disableThinking = typeof fileConfig.disableThinking === 'boolean'
    ? fileConfig.disableThinking
    : INFERENCE_DEFAULTS.disableThinking;
  return {
    provider: INFERENCE_DEFAULTS.provider,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    model,
    apiKey,
    apiKeySource: envApiKey ? 'environment' : (storedApiKey ? 'file' : 'none'),
    temperature,
    maxTokens,
    timeoutMs,
    responseFormat,
    disableThinking,
  };
}

// 生成可发送给渲染进程的配置摘要，只暴露是否已配置、参数值和密钥来源，不包含密钥本身。
function getPublicInferenceConfig(config) {
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    timeoutMs: config.timeoutMs,
    responseFormat: config.responseFormat,
    disableThinking: config.disableThinking === true,
    configured: Boolean(config.apiKey),
    apiKeySource: config.apiKeySource || (config.apiKey ? 'file' : 'none'),
  };
}

// 校验并规范化渲染进程提交的设置：拒绝非法 URL、空模型和越界参数，密钥留空表示保留原值。
function validateSettingsInput(input, existingConfig) {
  const baseUrl = typeof input?.baseUrl === 'string' ? input.baseUrl.trim().replace(/\/+$/, '') : '';
  if (!baseUrl) return { ok: false, message: '请填写 API 地址。' };
  try {
    const parsed = new URL(baseUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { ok: false, message: 'API 地址必须以 http:// 或 https:// 开头。' };
    }
  } catch {
    return { ok: false, message: 'API 地址格式不正确。' };
  }
  const model = typeof input?.model === 'string' ? input.model.trim() : '';
  if (!model) return { ok: false, message: '请填写模型 ID。' };
  if (model.length > 200) return { ok: false, message: '模型 ID 过长。' };

  const temperature = Number(input?.temperature);
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    return { ok: false, message: '温度需为 0 到 2 之间的数字。' };
  }
  const maxTokens = Number(input?.maxTokens);
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 32768) {
    return { ok: false, message: '最大输出 tokens 需为 1 到 32768 之间的整数。' };
  }
  const timeoutMs = Number(input?.timeoutMs);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
    return { ok: false, message: '超时时间需为 1000 到 600000 毫秒之间的整数。' };
  }
  const responseFormat = input?.responseFormat !== false;
  const disableThinking = input?.disableThinking === true;

  const clearApiKey = input?.clearApiKey === true;
  const submittedKey = typeof input?.apiKey === 'string' ? input.apiKey.trim() : '';
  if (submittedKey && (submittedKey.length > 4096 || /[\r\n]/.test(submittedKey))) {
    return { ok: false, message: 'API Key 格式不正确。' };
  }
  if (!clearApiKey && !submittedKey && !existingConfig.apiKey) {
    return { ok: false, message: '请填写 API Key。' };
  }
  return {
    ok: true,
    settings: {
      baseUrl,
      model,
      temperature: Math.round(temperature * 100) / 100,
      maxTokens,
      timeoutMs,
      responseFormat,
      disableThinking,
      clearApiKey,
      submittedKey,
    },
  };
}

// 把校验后的设置写入配置文件：密钥优先用 safeStorage 加密保存，文件权限限制为仅当前用户可读写。
async function saveInferenceConfig(userDataDirectory, input) {
  const existing = await getInferenceConfig(userDataDirectory);
  const validated = validateSettingsInput(input, existing);
  if (!validated.ok) return validated;
  const raw = await readRawConfig(userDataDirectory);
  const settings = validated.settings;
  const next = {
    version: 1,
    baseUrl: settings.baseUrl,
    model: settings.model,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    timeoutMs: settings.timeoutMs,
    responseFormat: settings.responseFormat,
    disableThinking: settings.disableThinking,
  };
  const previousStoredKey = readStoredApiKey(raw);
  if (settings.clearApiKey) {
    // 清除密钥时不写入任何密钥字段。
  } else if (settings.submittedKey) {
    const safeStorage = getSafeStorage();
    if (safeStorage) {
      next.apiKeyEncrypted = safeStorage.encryptString(settings.submittedKey).toString('base64');
    } else {
      next.apiKey = settings.submittedKey;
    }
  } else if (previousStoredKey) {
    if (typeof raw.apiKeyEncrypted === 'string' && raw.apiKeyEncrypted.length > 0) {
      next.apiKeyEncrypted = raw.apiKeyEncrypted;
    } else {
      next.apiKey = previousStoredKey;
    }
  }
  const filePath = getConfigFilePath(userDataDirectory);
  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    await fs.mkdir(userDataDirectory, { recursive: true });
    await fs.writeFile(tempPath, `${JSON.stringify(next, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    await fs.rename(tempPath, filePath);
    await fs.chmod(filePath, 0o600).catch(() => {});
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => {});
    return { ok: false, message: `保存设置失败：${error.message}` };
  }
  const updated = await getInferenceConfig(userDataDirectory);
  return { ok: true, config: getPublicInferenceConfig(updated), defaults: INFERENCE_DEFAULTS };
}

// 基于当前表单与已保存配置构造连通性测试配置，不写入文件；环境变量与已保存密钥沿用实际推断的优先级。
async function resolveTestConfig(userDataDirectory, input) {
  const existing = await getInferenceConfig(userDataDirectory);
  const validated = validateSettingsInput(input, existing);
  if (!validated.ok) return validated;
  const settings = validated.settings;
  const env = process.env;
  const envApiKey = String(env.WHYWEAVE_INFERENCE_API_KEY || '').trim();
  let apiKey = envApiKey;
  if (!apiKey && !settings.clearApiKey) apiKey = settings.submittedKey || existing.apiKey;
  if (!apiKey) return { ok: false, message: '请填写 API Key。' };
  const baseUrl = String(env.WHYWEAVE_INFERENCE_BASE_URL || settings.baseUrl).trim().replace(/\/+$/, '');
  const model = String(env.WHYWEAVE_INFERENCE_MODEL || settings.model).trim();
  return {
    ok: true,
    config: {
      provider: INFERENCE_DEFAULTS.provider,
      baseUrl,
      model,
      apiKey,
      apiKeySource: envApiKey ? 'environment' : (settings.submittedKey ? 'file' : existing.apiKeySource),
      temperature: settings.temperature,
      maxTokens: settings.maxTokens,
      timeoutMs: settings.timeoutMs,
      responseFormat: settings.responseFormat,
      disableThinking: settings.disableThinking,
    },
  };
}

// 使用当前表单参数（未保存也生效）向模型发送最小请求测试连通性，返回耗时与模型名，不返回密钥。
async function testInferenceConnection(userDataDirectory, input) {
  const resolved = await resolveTestConfig(userDataDirectory, input);
  if (!resolved.ok) return resolved;
  const startedAt = Date.now();
  const testConfig = {
    ...resolved.config,
    maxTokens: Math.min(resolved.config.maxTokens, 64),
  };
  try {
    const response = await requestInference(CONNECTION_TEST_PROMPTS, testConfig);
    const latencyMs = Date.now() - startedAt;
    const responseModel = typeof response.model === 'string' && response.model.trim()
      ? response.model.trim().slice(0, 120)
      : resolved.config.model;
    return {
      ok: true,
      latencyMs,
      model: responseModel,
      message: `连通性测试成功：模型 ${responseModel} 响应正常（耗时 ${latencyMs} ms）。`,
    };
  } catch (error) {
    return {
      ok: false,
      code: error.code || 'PROVIDER_TEST_FAILED',
      message: error.message || '连通性测试失败。',
    };
  }
}

// 从错误响应体中提取可读信息，避免把完整响应或密钥写入日志。
async function readErrorMessage(response) {
  try {
    const data = await response.json();
    if (data && typeof data.error?.message === 'string') return data.error.message.slice(0, 300);
  } catch {
    // 非 JSON 错误体时使用状态码提示。
  }
  return `HTTP ${response.status}`;
}

// 根据配置构造聊天补全请求体；关闭 responseFormat 时不发送 response_format 字段，开启 disableThinking 时发送 enable_thinking: false。
function buildRequestBody(prompts, config) {
  const body = {
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    messages: [
      { role: 'system', content: prompts.system },
      { role: 'user', content: prompts.user },
    ],
  };
  if (config.responseFormat !== false) body.response_format = { type: 'json_object' };
  if (config.disableThinking === true) body.enable_thinking = false;
  return body;
}

// 调用 OpenAI 兼容接口并返回模型文本、用量与 finish_reason；超时、取消和 HTTP 错误统一转换为带 code 的错误。
async function requestInference(prompts, config, externalSignal) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Number.isFinite(config.timeoutMs) ? config.timeoutMs : INFERENCE_DEFAULTS.timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const url = `${String(config.baseUrl || INFERENCE_DEFAULTS.baseUrl).replace(/\/+$/, '')}/chat/completions`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(buildRequestBody(prompts, config)),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await readErrorMessage(response);
      if (response.status === 401 || response.status === 403) {
        throw createProviderError('PROVIDER_AUTH_ERROR', `模型服务鉴权失败：${detail}`);
      }
      if (response.status === 429) {
        throw createProviderError('PROVIDER_RATE_LIMITED', '模型服务请求过于频繁，请稍后重试。');
      }
      if (response.status === 400 && /response_format|json_object/i.test(detail)) {
        throw createProviderError(
          'PROVIDER_RESPONSE_FORMAT',
          `模型服务不支持 response_format：${detail}。请在设置中关闭“支持 response_format”后重试。`,
        );
      }
      if (response.status === 400 && /enable_thinking/i.test(detail)) {
        throw createProviderError(
          'PROVIDER_THINKING_UNSUPPORTED',
          `模型服务不支持关闭思考模式：${detail}。请在设置中取消勾选“关闭模型思考模式”后重试。`,
        );
      }
      throw createProviderError('PROVIDER_HTTP_ERROR', `模型服务返回错误：${detail}`);
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim().length === 0) {
      throw createProviderError('PROVIDER_EMPTY_RESPONSE', '模型没有返回有效内容。');
    }
    const finishReason = typeof data?.choices?.[0]?.finish_reason === 'string'
      ? data.choices[0].finish_reason
      : null;
    return {
      content,
      model: typeof data.model === 'string' ? data.model : config.model,
      usage: data.usage && typeof data.usage === 'object'
        ? {
          inputTokens: Number.isFinite(data.usage.prompt_tokens) ? data.usage.prompt_tokens : null,
          outputTokens: Number.isFinite(data.usage.completion_tokens) ? data.usage.completion_tokens : null,
        }
        : null,
      finishReason,
    };
  } catch (error) {
    if (error.code && String(error.code).startsWith('PROVIDER_')) throw error;
    if (timedOut) throw createProviderError('PROVIDER_TIMEOUT', '模型服务响应超时，请稍后重试。');
    if (externalSignal?.aborted) throw createProviderError('INFERENCE_CANCELLED', '已取消推断。');
    throw createProviderError('PROVIDER_NETWORK_ERROR', `无法连接模型服务：${error.message}`);
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

module.exports = {
  INFERENCE_DEFAULTS,
  getInferenceConfig,
  getPublicInferenceConfig,
  saveInferenceConfig,
  requestInference,
  testInferenceConnection,
};
