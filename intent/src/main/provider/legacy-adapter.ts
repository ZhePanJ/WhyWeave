// 创建时间：2026-12-18
// 创建者：pj
// 作用：适配既有 inference/provider.js 的配置读取与模型请求，不复制 API Key 存储逻辑。

import path from 'node:path';

export interface LegacyProviderConfig {
  provider?: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  apiKeySource?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  responseFormat?: boolean;
  disableThinking?: boolean;
}

export interface LegacyProviderResponse {
  content: string;
  model?: string;
  usage?: {
    inputTokens: number | null;
    outputTokens: number | null;
  } | null;
  finishReason?: string | null;
}

export interface LegacyProviderModule {
  getInferenceConfig(userDataDirectory: string): Promise<LegacyProviderConfig>;
  requestInference(
    prompts: { system: string; user: string },
    config: LegacyProviderConfig,
    signal?: AbortSignal,
  ): Promise<LegacyProviderResponse>;
}

export interface ProviderRequestResult {
  content: string;
  model: string;
  provider: string;
  finishReason?: string | null;
}

// 从仓库根目录加载既有 inference/provider.js 模块，供主进程装配注入适配器。
export function loadLegacyProviderModule(): LegacyProviderModule {
  const modulePath = path.resolve(__dirname, '..', '..', '..', '..', 'inference', 'provider.js');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require(modulePath) as LegacyProviderModule;
}

export class LegacyProviderAdapter {
  readonly module: LegacyProviderModule;
  readonly userDataDirectory: string;

  constructor(module: LegacyProviderModule, userDataDirectory: string) {
    this.module = module;
    this.userDataDirectory = userDataDirectory;
  }

  // 读取当前模型配置并校验必填字段；返回配置对象，缺失关键配置时抛出用户可读错误。
  async getConfig(): Promise<LegacyProviderConfig> {
    const config = await this.module.getInferenceConfig(this.userDataDirectory);
    if (!config || !config.baseUrl || !config.model || !config.apiKey) {
      throw new Error('尚未配置第三方模型（Base URL、模型名称和 API Key 均必填）。');
    }
    return config;
  }

  // 输入系统/用户提示词与取消信号，调用既有 provider 请求模型并返回内容、模型、provider 标识与 finishReason。
  async request(
    prompts: { system: string; user: string },
    config: LegacyProviderConfig,
    signal?: AbortSignal,
  ): Promise<ProviderRequestResult> {
    const response = await this.module.requestInference(prompts, config, signal);
    if (!response || typeof response.content !== 'string' || !response.content.trim()) {
      throw new Error('模型没有返回有效内容。');
    }
    return {
      content: response.content,
      model: response.model || config.model,
      provider: config.provider || 'openai-compatible',
      finishReason: response.finishReason ?? null,
    };
  }
}
