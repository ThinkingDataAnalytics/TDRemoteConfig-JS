# 更新日志

按版本号倒序整理。自 v1.3.4 起，日期采用编写更新日志当天的日期（Asia/Shanghai）。维护分支按各自的提交历史记录变更。

## v1.3.5 (2026-12-28)

**依赖** `TDAnalytics 2.7.3`

- 修复通过 jsDelivr 或 UNPKG 的包名地址加载 Web SDK 时报 `module is not defined`、无法使用 `window.TDRemoteConfig` 的问题。两个 CDN 默认加载 `web/index.umd.js`，`main` 继续指向 `web/index.cjs.js`。
- Web npm 包的 `thinkingdata-browser` 依赖从 `2.7.2` 升级至 `2.7.3`。

## v1.3.4 (2026-12-25)

**依赖** `TDAnalytics 2.7.2`

- Web 端新增 npm 包 `thinkingdata-rcc`，提供 TypeScript 类型声明。
- 支持 ESM、CommonJS、UMD 和 AMD。同一页面通过多个入口加载同一版本的 SDK 时，共享初始化状态和配置。

## v1.3.3 (2026-12-16)

**依赖** `TDAnalytics`

- 隔离账号会话的远程配置与用户标识。切换账号时清理旧配置并重新拉取，旧会话的请求和重试等待会退出当前处理流程。
- 为每个模板记录请求顺序。较早的响应不会覆盖已应用的新配置，同一账号切走再切回时也会丢弃上一个会话的响应。
- 匿名会话登出且访客 ID 未变化时，保留当前配置及仍在途的请求。实际切换账号或匿名访客时继续拉取对应配置。
- 新增 `TDRemoteConfig.getSDKVersion()`，支持在初始化前同步读取构建版本。
- 修复快手小程序的构建平台标识，使用 `ks_mp`。

## v1.3.2 (2026-10-13)

**依赖** `TDAnalytics >= 3.8.0`（Cocos Creator）

- Android 原生 SDK 从 v1.2.7 升级至 v1.3.1，iOS SDK 更新至 v1.3.2，并补齐 `TDRCFetchTask` 头文件。
- Cocos Creator 新增 `setCustomBucketId` 接口，补齐 Android、iOS、OpenHarmony 原生桥接，JS 平台复用普通 SDK。
- Cocos Creator 的 JS 平台 `init` / `fetch` 复用普通 SDK，保留初始化回调；`fetch` 返回可监听成功、失败的拉取任务。
- 更新 Cocos Creator TypeScript 声明，补充 `setCustomBucketId` 和 `fetch` 返回值说明。

## v1.3.1 (2026-09-01)

**依赖** `TDAnalytics`（Cocos Creator）

- 新增 Cocos Creator 对 OpenHarmony（鸿蒙）原生平台的支持，包含原生桥接及 HAR 依赖。
- 升级 Cocos Creator 使用的 Android、iOS 原生 SDK。
- Cocos Creator 原生平台新增客户端参数接口：`addClientParams`、`removeClientParam`、`accumulateNum`、`getClientParamValueForKey`、`getClientParams`，并补齐 TypeScript 声明。
- 移除 Cocos Creator 的 `setDefaultValuesWithJsonFile` 接口，默认配置可通过 `setDefaultValues` 设置。
- 修复 Android 平台 `accumulateNum` 的 JNI 签名，避免调用时崩溃。
- 修复 OpenHarmony 原生回调的 JS 执行线程，改为通过 Cocos Worker 执行。
- 统一 Cocos Creator iOS 原生目录为小写 `ios`，修复 Linux 等大小写敏感系统上的打包拷贝失败问题。
- 使用精简 `ungzip` 替换 `pako`，减小 SDK 包体积。

## v1.3.0 (2026-07-23)

**依赖** `TDAnalytics`

- 新增 `setCustomBucketId` 接口及初始化配置 `customBucketId`，支持按应用、模板设置和持久化自定义实验分桶 ID。
- `fetch` 返回 `TDFetchTask`，支持通过 `addOnSuccessListener` / `addOnFailureListener` 链式注册成功、失败回调。
- 初始化配置新增 `onFetchSuccess`、`onFetchFailure` 和 `onLocalCacheReady`，分别通知首次拉取结果和本地缓存就绪状态。
- 补充 SDK 未初始化、模板不存在、请求频控、网络不可用等场景的失败通知，修复部分拉取场景没有回调的问题。
- 兼容 Web 跨域无法读取签名响应头的场景：缺少 `Sign` 或 `Timestamp` 时跳过响应验签。
- 新增 Web 示例页面，演示初始化、拉取回调、配置读取及自定义分桶等功能。

## v1.2.1 (2025-10-30)

**依赖** `TDAnalytics`

- 修复客户端用户 ID 变化后仍沿用旧 `localUserId` 的问题，并在保存本地用户信息时更新当前客户端用户 ID 和账号 ID。
- 修复模板信息尚未就绪时读取 `last_fetch_time` 的空值问题。
- 获取策略 SDK 版本时动态读取 SDK 实例，兼容策略 SDK 较晚加载的场景。

## v1.2.0 (2025-05-08)

**依赖** `TDAnalytics`

- 新增 Cocos Creator Android、iOS 原生支持，提供原生桥接、SDK 依赖及 TypeScript 声明。
- 补齐 Cocos Creator 的初始化、默认配置、自定义请求参数、手动拉取、配置监听和配置读取接口。
- JS SDK 新增客户端参数接口：`addClientParams`、`removeClientParam`、`accumulateNum`、`getClientParamValueForKey`、`getClientParams`，支持本地持久化。
- 拉取请求增加平台标识和各 SDK 的版本信息，并适配策略 SDK 全局实例访问。
- 调整 Cocos Creator SDK 打包、发布流程，修复构建警告。

## v1.1.2 (2025-10-30)

**依赖** `TDAnalytics`

- 为 v1.1.x 维护分支修复客户端用户 ID 变化后仍沿用旧 `localUserId` 的问题。
- 保存本地用户信息时更新当前客户端用户 ID 和账号 ID，避免继续使用旧账号信息。

## v1.1.1 (2025-03-24)

**依赖** `TDAnalytics`

- 新增支付宝小程序、抖音小程序 / 小游戏、快手小程序 / 小游戏的平台适配和打包支持。
- 完善微信小程序适配，以及各平台的生命周期回调和 SDK 全局实例访问。
- 新增请求频控日志，提示稍后重试。

## v1.1.0 (2025-02-10)

**依赖** `TDAnalytics`

- 新增 Web 平台支持，适配网络请求、IndexedDB 缓存、页面可见性及网络状态变化。
- 配置读取改为通过 `getData` 返回 `TDObject`，替代原有的 `getBoolean`、`getString`、`getNumber`、`getDate`、`getJson`、`getAll` 静态接口；支持链式读取、类型转换、数组筛选及默认值回退。
- 新增 `fetch`、`addConfigFetchListener`、`setDefaultValuesWithJsonFile`、`clearDefaultValues` 和 `removeCustomFetchParam` 接口。
- 拉取请求增加 `last_fetch_time`，持久化模板拉取时间，并调整远程配置与默认配置的取值优先级。
- 分析 SDK 改为通过平台全局实例访问，并增加 SDK 未加载时的兼容处理。

## v1.0.0 (2024-10-23)

**依赖** `TDAnalytics`

- 首次发布远程配置 SDK，支持微信小程序、微信小游戏和支付宝小游戏。
- 提供初始化、默认配置、自定义请求参数及布尔、字符串、数值、日期、JSON 等配置读取接口。
- 支持本地缓存、定时拉取、前后台切换及网络恢复后的配置拉取。
- 增加任务队列、请求频控、签名校验、gzip 解压和 debug 模式。
- 完善账号切换处理，修复本地用户 ID 被清除、重复登录及配置键名大小写兼容问题。
