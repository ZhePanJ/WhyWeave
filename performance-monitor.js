// 创建时间：2026-12-23
// 创建者：pj
// 作用：采样 Electron 主进程事件循环延迟，在出现明显卡顿时写入诊断日志。

const { monitorEventLoopDelay } = require('node:perf_hooks');

const DEFAULT_INTERVAL_MS = 1000;
const DEFAULT_LAG_THRESHOLD_MS = 100;
const DEFAULT_RESOLUTION_MS = 20;

function normalizePositiveNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function nanosecondsToMilliseconds(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.round((number / 1e6) * 10) / 10;
}

// 启动主进程事件循环延迟采样；每次采样间隔内最大延迟达到阈值时写日志。
// 输入：options.writeLog 日志写入函数、intervalMs 采样间隔、lagThresholdMs 延迟阈值、resolutionMs 采样分辨率；输出：含 stop 方法的控制器。
function startMainEventLoopMonitor(options = {}) {
  const writeLog = typeof options.writeLog === 'function' ? options.writeLog : () => {};
  const intervalMs = normalizePositiveNumber(options.intervalMs, DEFAULT_INTERVAL_MS);
  const lagThresholdMs = normalizePositiveNumber(options.lagThresholdMs, DEFAULT_LAG_THRESHOLD_MS);
  const resolutionMs = normalizePositiveNumber(options.resolutionMs, DEFAULT_RESOLUTION_MS);
  const histogram = monitorEventLoopDelay({ resolution: Math.round(resolutionMs) });
  histogram.enable();
  writeLog('main', 'main-event-loop-monitor-start', {
    intervalMs,
    lagThresholdMs,
    resolutionMs,
  });
  const timer = setInterval(() => {
    const maxMs = nanosecondsToMilliseconds(histogram.max);
    const meanMs = nanosecondsToMilliseconds(histogram.mean);
    const p99Ms = nanosecondsToMilliseconds(histogram.percentile(99));
    const stddevMs = nanosecondsToMilliseconds(histogram.stddev);
    if (maxMs !== null && maxMs >= lagThresholdMs) {
      writeLog('main', 'main-event-loop-lag', {
        intervalMs,
        lagThresholdMs,
        maxMs,
        meanMs,
        p99Ms,
        stddevMs,
      });
    }
    histogram.reset();
  }, intervalMs);
  timer.unref?.();
  return {
    stop() {
      clearInterval(timer);
      histogram.disable();
    },
  };
}

module.exports = {
  startMainEventLoopMonitor,
};
