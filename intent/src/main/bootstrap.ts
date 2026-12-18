// 创建时间：2026-12-18
// 创建者：pj
// 作用：创建分支意图推断服务运行时并注册 IPC，作为 main.js 装配入口。

import { IntentService, type IntentServiceOptions } from './service';
import { registerIntentIpc, type IntentIpcOptions } from './ipc';

export interface IntentRuntimeOptions extends IntentServiceOptions {
  ipcOptions?: IntentIpcOptions;
}

// 输入主进程注入的路径解析、provider 与通知依赖，创建服务与 IPC 注册函数。
export function createIntentRuntime(options: IntentRuntimeOptions): {
  service: IntentService;
  register: (ipcMain: Parameters<typeof registerIntentIpc>[0]) => void;
  dispose: () => void;
} {
  const service = new IntentService(options);
  return {
    service,
    register: (ipcMain) => registerIntentIpc(ipcMain, service, options.ipcOptions),
    dispose: () => service.dispose(),
  };
}
