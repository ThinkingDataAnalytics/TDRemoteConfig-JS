/* eslint-disable no-undef */
import replace from 'rollup-plugin-replace';
import babel from 'rollup-plugin-babel';
import { terser } from 'rollup-plugin-terser';

const BUILD_CONFIG = {};
if (process.env.BUILD) {
  BUILD_CONFIG[process.env.BUILD] = true;
} else {
  BUILD_CONFIG.ALL = true;
}

const platforms = [];
const npmTarget = BUILD_CONFIG.NPM && process.env.RCC_NPM_TARGET;
const npmDir = 'dist/npm/' + npmTarget + '/';
const sdkVersion = require('./package.json').version;

var addConfig = function (input, output, proxy, currentPlatform) {
  platforms.push({
    input: input,
    output: {
      file: output,
      name: 'rcc',
      format: 'cjs'
    },
    plugins: [
      replace({
        include: ['src/Config.js', 'src/PlatformAPI.js', 'src/platform/' + proxy],
        R_VERSION: sdkVersion,
        R_PLATFORM_PROXY: './platform/' + proxy,
        R_CURRENT_PLATFORM: currentPlatform,
      }),
      babel({
        exclude: 'node_modules/**'
      })
    ]
  });
};

// npm 和下载包共用同一份宿主映射。每个入口只加载对应平台的适配器。
function addMiniPlatform(target, name, suffix, platform, proxy = 'PlatformProxy.js') {
  ['mp', 'mg'].forEach(kind => {
    if (npmTarget !== 'mp-mg' && !BUILD_CONFIG.ALL && !BUILD_CONFIG[target + '_' + kind.toUpperCase()]) return;
    const file = BUILD_CONFIG.NPM
      ? npmDir + kind + '/' + name + '.js'
      : 'build/tdremoteconfig.' + (kind === 'mg' ? 'mg.' : '') + suffix + '.js';
    addConfig('src/TDRemoteConfig.js', file, proxy, platform + '_' + kind);
  });
}

addMiniPlatform('WECHAT', 'wechat', 'wx', 'wechat');
addMiniPlatform('ALIPAY', 'alipay', 'my', 'ali', 'PlatformProxy.my.js');
addMiniPlatform('DY', 'douyin', 'tt', 'tt');
addMiniPlatform('KS', 'kuaishou', 'ks', 'ks');

var addWebConfig = function (format, file) {
  platforms.push({
    input: 'src/TDRemoteConfig.js',
    output: {
      file: file || 'build/tdremoteconfig.' + format + '.js',
      name: 'TDRemoteConfig',
      format: format
    },
    plugins: [
      replace({
        include: ['src/Config.js', 'src/PlatformAPI.js'],
        R_VERSION: sdkVersion,
        R_PLATFORM_PROXY: './platform/PlatformProxy.web.js',
      }),
      babel({
        exclude: 'node_modules/**'
      })
    ]
  });
}

if (BUILD_CONFIG.WEB || BUILD_CONFIG.ALL) {
  addWebConfig('umd');
  addWebConfig('cjs');
  addWebConfig('amd');
  addWebConfig('esm');
}

if (npmTarget === 'web') {
  addWebConfig('umd', npmDir + 'web/index.umd.js');
  addWebConfig('cjs', npmDir + 'web/index.cjs.js');
  addWebConfig('esm', npmDir + 'web/index.esm.mjs');
  addWebConfig('amd', npmDir + 'web/index.amd.js');
}

if (npmTarget === 'cocoscreator') {
  addConfig('src/TDRemoteConfig.cc.js', npmDir + 'index.js', 'PlatformProxy.cc.js');
}

if (npmTarget) {
  platforms.forEach(config => {
    config.plugins.push(terser({ numWorkers: 1, sourcemap: false }));
  });
}

if (BUILD_CONFIG.COCOSCREATOR_MG || BUILD_CONFIG.ALL) {
  addConfig('src/TDRemoteConfig.cc.js', 'build/tdremoteconfig.mg.cc.js', 'PlatformProxy.cc.js');
}

export default platforms;
