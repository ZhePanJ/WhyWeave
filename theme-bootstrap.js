// 创建时间：2026-12-19
// 创建者：pj
// 作用：在样式表与延迟脚本加载前根据启动参数设置根节点主题，避免首屏出现错误的主题颜色。

(function applyInitialTheme() {
  var params = new URLSearchParams(window.location.search);
  var preference = params.get('themePreference');
  if (preference !== 'light' && preference !== 'dark' && preference !== 'system') {
    preference = 'system';
  }
  var theme = params.get('theme');
  if (theme !== 'light' && theme !== 'dark') {
    var prefersDark = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-color-scheme: dark)').matches;
    theme = prefersDark ? 'dark' : 'light';
  }
  var root = document.documentElement;
  root.dataset.themePreference = preference;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}());
