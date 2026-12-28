# ThinkingData Remote Config

Remote Config 提供远程配置拉取、缓存、默认值和配置读取。按应用平台选择一个 npm 包。

| 平台 | npm 包 | 构建目标 | 包配置 |
|---|---|---|---|
| Web | `thinkingdata-rcc` | `web` | `npm/web.json` |
| 小程序和小游戏 | `thinkingdata-rcc-mini` | `mp-mg` | `npm/mp-mg.json` |
| Cocos Creator | `thinkingdata-rcc-cocos` | `cocoscreator` | `npm/cocoscreator.json` |

三个 npm 包、OSS 下载版和源码标签共用根目录 `package.json` 的 `version`，更新记录统一维护在 `CHANGELOG.md`。只需发布有变更的包，未发布的包保留上次版本，下次发布时可直接使用当前版本。OSS 测试包和备份包文件名包含版本号，正式下载地址保持固定。

## 本地安装

在 SDK 仓库中安装开发依赖后，执行 `npm run pack:npm -- web` 等命令生成目标包。将生成的 tgz 复制到业务项目中，再执行 `npm install ./thinkingdata-rcc-1.3.5.tgz`，文件名按实际包名和版本替换。

## 选择入口

先加载对应平台的 ThinkingData 采集 SDK，然后加载 Remote Config，最后加载策略或实验 SDK。Remote Config 在模块加载时读取采集实例并注册 `tdremoteconfig2024`。策略和实验 SDK 会初始化各自的配置模板，无需为它们重复调用 `init`。

| 平台 | 小程序 | 小游戏 |
| --- | --- | --- |
| 微信 | `thinkingdata-rcc-mini/mp/wechat` | `thinkingdata-rcc-mini/mg/wechat` |
| 抖音 | `thinkingdata-rcc-mini/mp/douyin` | `thinkingdata-rcc-mini/mg/douyin` |
| 支付宝 | `thinkingdata-rcc-mini/mp/alipay` | `thinkingdata-rcc-mini/mg/alipay` |
| 快手 | `thinkingdata-rcc-mini/mp/kuaishou` | `thinkingdata-rcc-mini/mg/kuaishou` |

### Web

通过 npm 安装 `thinkingdata-rcc` 时会自动安装指定版本的 `thinkingdata-browser@2.7.3`。小程序、小游戏和 Cocos Creator 包不依赖 `thinkingdata-browser`。

包名和 `thinkingdata-rcc/web` 都指向浏览器 SDK。同一页面通过 ESM 和 CommonJS 加载同一版本时，两种入口共享初始化状态和配置，无需重复初始化。以下四种格式都已压缩。使用服务端渲染时，在浏览器端加载。

| 格式 | 包内文件 | 加载方式 |
| --- | --- | --- |
| ESM | `web/index.esm.mjs` | `import` 或动态 `import()` |
| CommonJS | `web/index.cjs.js` | `require('thinkingdata-rcc')` |
| UMD | `web/index.umd.js` | 通过 script 标签加载，使用 `window.TDRemoteConfig` |
| AMD | `web/index.amd.js` | 通过 RequireJS 等 AMD 加载器引入 |

从 v1.3.5 起，通过 jsDelivr 或 UNPKG 加载 `thinkingdata-rcc` 时，省略文件路径会默认加载 `web/index.umd.js`。请先加载并初始化采集 SDK，再加载 RCC，使用 `window.TDRemoteConfig`。

使用静态 `import` 时，先导入采集 SDK，再导入 RCC。初始化时也按此顺序调用。以下示例使用业务自行管理的默认模板。

```js
import TDAnalytics from 'thinkingdata-browser';
import TDRemoteConfig from 'thinkingdata-rcc';

const appId = 'YOUR_APP_ID';
const serverUrl = 'https://example.com';

TDAnalytics.init({ appId, serverUrl });
TDRemoteConfig.init({ appId, serverUrl });
```

使用 RequireJS 时，可将 `web/index.amd.js` 复制到站点的 `/sdk/` 目录，在采集 SDK 初始化后加载。

```js
requirejs(['/sdk/index.amd.js'], function (TDRemoteConfig) {
    console.log(TDRemoteConfig.getSDKVersion());
});
```

### 小程序与小游戏

小程序和小游戏必须指定表中的宿主子路径。以微信小游戏为例，在采集 SDK 初始化后加载对应模块。

```js
const TDRemoteConfig = require('thinkingdata-rcc-mini/mg/wechat');
```

微信开发者工具使用“构建 npm”时，包内的 `miniprogram_dist` 目录提供 `mp/wechat.js` 和 `mg/wechat.js`。其他工具若只打包 `main` 且无法解析子路径，可在业务构建时复制所需的独立文件，再用相对路径加载。例如抖音小程序可复制 `node_modules/thinkingdata-rcc-mini/mp/douyin.js` 到 `utils/douyin.js`，在项目入口中使用 `require('./utils/douyin.js')`。

### Cocos Creator

在 Cocos 运行环境和采集 SDK 就绪后加载。

```js
const TDRemoteConfig = require('thinkingdata-rcc-cocos');
```

发布原生应用时，还需要将包内对应平台的原生库和桥接文件接入工程。Android 使用 `android/` 下的 AAR 和 Java 桥接，iOS 使用 `ios/` 下的 framework、头文件和 Objective-C++ 桥接，OpenHarmony 使用 `openharmony/` 下的 HAR 和 TypeScript 桥接。安装 npm 包不会自动修改原生工程。Cocos 接口见包内 `index.d.ts`。

## Web、小程序与小游戏初始化及取值

以下示例用于业务自行管理的默认模板。将 `appId` 和 `serverUrl` 替换为项目实际值。如果已按上面的 Web 示例初始化 RCC，请将回调合并到已有的 `TDRemoteConfig.init` 调用中，避免重复初始化。

```js
const appId = 'YOUR_APP_ID';
TDRemoteConfig.init({
    appId,
    serverUrl: 'https://config.example.com',
    onLocalCacheReady() {
        console.log('本地配置', TDRemoteConfig.getData(appId).get('banner').stringValue());
    },
    onFetchSuccess() {
        console.log('当前配置', TDRemoteConfig.getData(appId).get('banner').stringValue());
    },
    onFetchFailure(code, message) {
        console.warn(code, message);
    }
});
TDRemoteConfig.setDefaultValues({ banner: '欢迎' }, appId);
```

`TDRemoteConfig.getSDKVersion()` 可在初始化前同步读取版本。手动拉取时，使用 `TDRemoteConfig.fetch(appId).addOnSuccessListener(callback).addOnFailureListener(onError)`。Web 和小程序、小游戏使用包内的 `assets/tdremoteconfig.d.ts`。

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `npm run lint` | 检查 SDK 源码 |
| `npm test` | 运行账号切换测试，打包并离线安装到临时项目，检查入口、类型和模拟宿主行为 |
| `npm run build:npm -- web` | 构建 Web 到 `dist/npm/web/`，目标也可换为 `mp-mg` 或 `cocoscreator` |
| `npm run pack:npm -- mp-mg` | 重新构建并在仓库根目录生成所选目标的 tgz |
| `npm run pack:npm` | 在含原生依赖的完整仓库中分别生成三个 tgz |
| `npm run build` | 使用交互菜单构建下载版 SDK 到 `build/` |
| `npm run release` | 根据已有下载版构建整理本地 `release/` 产物 |

根目录为私有构建工程。上述命令均不会上传。公开源码不含 `src/native/cc`，可单独打包 Web、MP/MG 并执行 `npm test`。构建 Cocos Creator npm 包需完整的原生文件。Node 模拟测试不覆盖开发者工具编译和原生真机运行。
