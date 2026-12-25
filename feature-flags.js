// 创建时间：2026-12-16
// 创建者：pj
// 作用：集中维护编译期功能开关，修改后需重新启动开发环境或重新打包应用生效。

const FEATURE_FLAGS = Object.freeze({
  // true：有作者自述的记录也允许手动生成代码意图推断。
  // false：仅没有作者自述的记录允许生成代码意图推断。
  inferenceForAuthorRecords: false,
});

module.exports = { FEATURE_FLAGS };
