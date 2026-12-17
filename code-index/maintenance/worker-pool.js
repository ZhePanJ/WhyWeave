// 2026-12-16 pj 创建：按仓库复用与空闲回收的 Parser Worker 池，支持淘汰前停止与关闭
'use strict';

const DEFAULT_IDLE_TIMEOUT_MS = 5 * 60 * 1000;

class WorkerPool {
  /**
   * 创建按仓库管理的 Worker 池，保存创建函数、空闲阈值与时间源。
   * 输入：{ createClient, idleTimeoutMs, now, onRecycle }；输出：池实例。
   */
  constructor(options = {}) {
    if (typeof options.createClient !== 'function') {
      throw new Error('WorkerPool 需要 createClient');
    }
    this.createClient = options.createClient;
    this.idleTimeoutMs = options.idleTimeoutMs === undefined ? DEFAULT_IDLE_TIMEOUT_MS : options.idleTimeoutMs;
    this.now = options.now || (() => Date.now());
    this.onRecycle = typeof options.onRecycle === 'function' ? options.onRecycle : null;
    this.entries = new Map();
    this.creating = new Map();
    this.closed = false;
  }

  /**
   * 获取或懒创建指定仓库的 Worker，并增加活动租约计数以阻止空闲回收。
   * 输入：repo_id 字符串；输出：ParserWorkerClient 实例。
   */
  async acquire(repoId) {
    if (this.closed) {
      throw new Error('WorkerPool 已关闭');
    }
    let entry = this.entries.get(repoId);
    if (!entry) {
      let pending = this.creating.get(repoId);
      if (!pending) {
        pending = Promise.resolve()
          .then(() => this.createClient(repoId))
          .finally(() => {
            this.creating.delete(repoId);
          });
        this.creating.set(repoId, pending);
      }
      const client = await pending;
      entry = this.entries.get(repoId);
      if (!entry) {
        entry = {
          client,
          activeCount: 0,
          lastUsedAt: this.now(),
          idleTimer: null,
        };
        this.entries.set(repoId, entry);
      }
    }
    entry.activeCount += 1;
    entry.lastUsedAt = this.now();
    this.clearIdleTimer(entry);
    return entry.client;
  }

  /**
   * 释放一次活动租约；当仓库无活动租约时安排空闲回收定时器。
   * 输入：repo_id 字符串；输出：是否释放到存在的 Worker 条目。
   */
  release(repoId) {
    const entry = this.entries.get(repoId);
    if (!entry) {
      return false;
    }
    if (entry.activeCount > 0) {
      entry.activeCount -= 1;
    }
    entry.lastUsedAt = this.now();
    if (entry.activeCount === 0) {
      this.scheduleIdleTimer(repoId, entry);
    }
    return true;
  }

  /**
   * 清除条目的空闲回收定时器。
   * 输入：Worker 条目；输出：无。
   */
  clearIdleTimer(entry) {
    if (entry.idleTimer) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
  }

  /**
   * 按剩余空闲时间安排一次回收定时器，到期仍空闲才终止该仓库 Worker。
   * 输入：repo_id 与条目；输出：无。
   */
  scheduleIdleTimer(repoId, entry) {
    this.clearIdleTimer(entry);
    const elapsed = this.now() - entry.lastUsedAt;
    const delay = Math.max(0, this.idleTimeoutMs - elapsed);
    entry.idleTimer = setTimeout(() => {
      entry.idleTimer = null;
      if (entry.activeCount > 0 || this.entries.get(repoId) !== entry) {
        return;
      }
      if (this.now() - entry.lastUsedAt < this.idleTimeoutMs) {
        this.scheduleIdleTimer(repoId, entry);
        return;
      }
      void this.recycleRepository(repoId).catch(() => {});
    }, delay);
    if (typeof entry.idleTimer.unref === 'function') {
      entry.idleTimer.unref();
    }
  }

  /**
   * 回收指定空闲仓库的 Worker 并释放语言模块；仍有活动任务时跳过。
   * 输入：repo_id；输出：是否实际终止了 Worker。
   */
  async recycleRepository(repoId) {
    const entry = this.entries.get(repoId);
    if (!entry || entry.activeCount > 0) {
      return false;
    }
    this.entries.delete(repoId);
    this.clearIdleTimer(entry);
    try {
      await entry.client.terminate();
    } finally {
      if (this.onRecycle) {
        this.onRecycle(repoId);
      }
    }
    return true;
  }

  /**
   * 立即终止并移除指定仓库 Worker，供淘汰或关闭仓库前调用。
   * 输入：repo_id 与是否强制忽略活动租约；输出：是否存在并终止了 Worker。
   */
  async stopRepository(repoId, { force = true } = {}) {
    const entry = this.entries.get(repoId);
    if (!entry) {
      return false;
    }
    if (!force && entry.activeCount > 0) {
      return false;
    }
    this.entries.delete(repoId);
    this.clearIdleTimer(entry);
    await entry.client.terminate();
    if (this.onRecycle) {
      this.onRecycle(repoId);
    }
    return true;
  }

  /**
   * 按给定时间立即回收所有已超过空闲阈值且无活动租约的仓库 Worker。
   * 输入：可选当前时间；输出：本次回收的 repo_id 数组。
   */
  async terminateIdle(now = this.now()) {
    const recycled = [];
    for (const [repoId, entry] of [...this.entries.entries()]) {
      if (entry.activeCount > 0) {
        continue;
      }
      if (now - entry.lastUsedAt < this.idleTimeoutMs) {
        continue;
      }
      this.entries.delete(repoId);
      this.clearIdleTimer(entry);
      await entry.client.terminate();
      if (this.onRecycle) {
        this.onRecycle(repoId);
      }
      recycled.push(repoId);
    }
    return recycled;
  }

  /**
   * 查询指定仓库是否持有 Worker。
   * 输入：repo_id；输出：布尔值。
   */
  hasWorker(repoId) {
    return this.entries.has(repoId);
  }

  /**
   * 查询指定仓库当前活动租约数量。
   * 输入：repo_id；输出：非负整数。
   */
  activeCount(repoId) {
    const entry = this.entries.get(repoId);
    return entry ? entry.activeCount : 0;
  }

  /**
   * 列出当前存在活动任务的仓库集合，供淘汰保护使用。
   * 输入：无；输出：repo_id 集合。
   */
  activeRepoIds() {
    const active = new Set();
    for (const [repoId, entry] of this.entries) {
      if (entry.activeCount > 0) {
        active.add(repoId);
      }
    }
    return active;
  }

  /**
   * 列出当前持有 Worker 的仓库数量。
   * 输入：无；输出：条目数量。
   */
  size() {
    return this.entries.size;
  }

  /**
   * 停止并终止全部 Worker，清空定时器与创建中记录，供应用退出使用。
   * 输入：无；输出：无。
   */
  async shutdown() {
    this.closed = true;
    const entries = [...this.entries.entries()];
    this.entries.clear();
    this.creating.clear();
    for (const [, entry] of entries) {
      this.clearIdleTimer(entry);
      try {
        await entry.client.terminate();
      } catch {
        // 关闭阶段忽略单个 Worker 终止异常。
      }
    }
  }
}

module.exports = {
  DEFAULT_IDLE_TIMEOUT_MS,
  WorkerPool,
};
