const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const {
    copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync
} = require('node:fs');
const { createRequire } = require('node:module');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { runInNewContext } = require('node:vm');
const { gzipSync } = require('node:zlib');
const { version } = require('../package.json');
const hasNative = existsSync(resolve(__dirname, '../src/native/cc'));

const name = 'thinkingdata-rcc';
const browserVersion = '2.7.3';
const mini = name + '-mini';
const cocos = name + '-cocos';
const hosts = { wechat: 'wx', douyin: 'tt', alipay: 'my', kuaishou: 'ks' };
const entries = Object.keys(hosts).flatMap(host => ['mp/' + host, 'mg/' + host]);
const consumer = realpathSync(mkdtempSync(join(tmpdir(), 'remote-config-npm-')));
const installed = join(consumer, 'node_modules', name);
const load = createRequire(join(consumer, 'index.cjs'));
const npm = (args, cwd) => execFileSync('npm', ['--offline', '--cache', join(consumer, 'cache'), ...args], {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
});

function pack(target, expectedName, files) {
    assert.equal(require('../npm/' + target + '.json').version, undefined);
    const dir = resolve(__dirname, '..');
    npm(['run', 'build:npm', '--', target], dir);
    const [packed] = JSON.parse(npm(['pack', './dist/npm/' + target, '--json', '--pack-destination', consumer], dir));
    assert.equal(packed.name, expectedName);
    assert.equal(packed.version, version);
    const expected = ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.txt', 'package.json', ...files];
    assert.deepEqual(packed.files.map(file => file.path).sort(), expected.sort());
    return './' + packed.filename;
}

function installPackages() {
    const archives = [
        pack('web', name, [
            'assets/tdremoteconfig.d.ts', 'web/index.cjs.js', 'web/index.esm.mjs',
            'web/index.umd.js', 'web/index.amd.js', 'web/index.d.ts', 'web/index.d.mts', 'web/package.json'
        ]),
        pack('mp-mg', mini, [
            'assets/tdremoteconfig.d.ts', 'miniprogram_dist/mp/wechat.js', 'miniprogram_dist/mg/wechat.js',
            ...entries.flatMap(entry => [entry + '.js', entry + '.d.ts'])
        ])
    ];
    // 公开仓库不分发原生依赖，完整源码仓库必须验证整个 Cocos 归档。
    if (hasNative) {
        archives.push(pack('cocoscreator', cocos, [
            'index.js', 'index.d.ts', 'android/TDRemoteConfig.aar', 'android/TDRemoteConfigProxyApi.java',
            'ios/TDRemoteConfigProxyApi.h', 'ios/TDRemoteConfigProxyApi.mm',
            'ios/TDRemoteConfig.framework/TDRemoteConfig', 'ios/TDRemoteConfig.framework/Info.plist',
            'ios/TDRemoteConfig.framework/Modules/module.modulemap',
            ...['TDObject', 'TDRCFetchTask', 'TDRemoteConfig', 'TDRemoteConfigSettings', 'TDRemoteConfigSettingsPrivate']
                .map(name => 'ios/TDRemoteConfig.framework/Headers/' + name + '.h'),
            'openharmony/TDRemoteConfig.har', 'openharmony/TDRemoteConfigProxyApi.ts'
        ]));
    }
    // 离线测试通过本地同版本包满足 Web 的必需依赖，避免请求 npm 仓库。
    mkdirSync(join(consumer, 'browser'));
    writeFileSync(join(consumer, 'browser/package.json'), JSON.stringify({ name: 'thinkingdata-browser', version: browserVersion }));
    writeFileSync(join(consumer, 'package.json'), '{"private":true}');
    npm(['install', './browser', ...archives, '--ignore-scripts', '--no-audit', '--no-fund'], consumer);
}

// Node 19.8.1 不执行文件顶层的 before/after，先注册清理，再同步安装测试包。
process.once('exit', () => rmSync(consumer, { recursive: true, force: true }));
installPackages();

test('only the Web archive requires exactly thinkingdata-browser ' + browserVersion, () => {
    for (const pkg of hasNative ? [name, mini, cocos] : [name, mini]) {
        const manifest = load(pkg + '/package.json');
        assert.equal(manifest.dependencies?.['thinkingdata-browser'], pkg === name ? browserVersion : undefined);
        assert.equal(manifest.optionalDependencies?.['thinkingdata-browser'], undefined);
        assert.equal(manifest.peerDependencies?.['thinkingdata-browser'], undefined);
    }
});

test('Web root and /web share one SDK across CommonJS and ESM', async t => {
    globalThis.window = {};
    t.after(() => { delete globalThis.window; });
    const cjs = load(name);
    assert.equal(cjs, load(name + '/web'));
    assert.equal(cjs, load(join(installed, 'web')));
    assert.equal(load.resolve(name), join(installed, 'web/index.cjs.js'));
    assert.equal(cjs, window.tdremoteconfig2024);
    assert.equal(cjs.getSDKVersion(), version);

    const file = join(consumer, 'index.mjs');
    writeFileSync(file, `export { default as root } from '${name}';
        export { default as web } from '${name}/web';`);
    const { root, web } = await import(pathToFileURL(file));
    assert.equal(root, web);
    assert.equal(root, cjs);
    assert.equal(root, (await import(pathToFileURL(join(installed, 'web/index.esm.mjs')))).default);
    assert.equal(root, window.tdremoteconfig2024);
    assert.equal(root.getSDKVersion(), version);
});

test('jsDelivr and UNPKG default to the Web UMD entry and expose TDRemoteConfig', () => {
    const { main, jsdelivr, unpkg } = load(name + '/package.json');
    assert.equal(main, './web/index.cjs.js');
    assert.equal(jsdelivr, './web/index.umd.js');
    assert.equal(unpkg, jsdelivr);
    const path = resolve(installed, jsdelivr);
    assert.equal(path, load.resolve(name + '/web/index.umd.js'));
    const context = { window: {} };
    runInNewContext(readFileSync(path, 'utf8'), context);
    assert.equal(context.TDRemoteConfig, context.window.tdremoteconfig2024);
    assert.equal(context.TDRemoteConfig.getSDKVersion(), version);
});

for (const firstFormat of ['require', 'import']) {
    test('Web preserves initialized state when loaded first via ' + firstFormat, () => {
        // Node 19 的 -e 模式没有 import.meta.url，用真实的 ESM 文件隔离两种加载顺序。
        const entry = join(consumer, 'load-' + firstFormat + '.mjs');
        writeFileSync(entry, `
            import assert from 'node:assert/strict';
            import { createRequire } from 'node:module';
            const require = createRequire(import.meta.url);
            const loadCjs = () => require('${name}');
            const loadEsm = async () => (await import('${name}/web')).default;
            const listeners = [];
            let observers = 0;
            globalThis.window = {
                addEventListener(type) { listeners.push(type); },
                tdanalytics2024: {
                    getAccountId: () => 'account', getDistinctId: () => 'visitor',
                    registerAnalyticsObserver() { observers++; }
                }
            };
            // 保持 IndexedDB 打开请求未完成，验证初始化期间的同步默认值，避免网络请求。
            globalThis.indexedDB = { open: () => ({}) };
            const [loadFirst, loadSecond] = '${firstFormat}' === 'require'
                ? [loadCjs, loadEsm] : [loadEsm, loadCjs];
            const config = { appId: 'demo', serverUrl: 'https://config.example.test' };
            const first = await loadFirst();
            first.init({ ...config });
            first.setDefaultValues({ banner: 'welcome' }, config.appId);
            const second = await loadSecond();
            assert.equal(second.getData(config.appId).get('banner').stringValue(), 'welcome');
            assert.equal(second, first);
            assert.equal(window.tdremoteconfig2024, first);
            second.init({ ...config });
            assert.equal(observers, 1);
            assert.deepEqual(listeners, ['online', 'offline']);
        `);
        execFileSync(process.execPath, [entry], { cwd: consumer, stdio: 'inherit' });
    });
}

test('standalone AMD entry defines a factory returning the registered SDK', () => {
    let factory;
    function define(callback) { factory = callback; }
    define.amd = {};
    const context = { window: {}, define };
    runInNewContext(readFileSync(load.resolve(name + '/web/index.amd.js'), 'utf8'), context);
    assert.equal(typeof factory, 'function');
    assert.equal(context.window.tdremoteconfig2024, undefined);
    const sdk = factory();
    assert.equal(sdk, context.window.tdremoteconfig2024);
    assert.equal(sdk.getSDKVersion(), version);
});

async function verifyMiniSDK(code, host, kind, expectedVersion, ccPlatform) {
    const cocosAlipay = ccPlatform !== undefined && host === 'alipay';
    const calls = [];
    const requests = [];
    const data = gzipSync(JSON.stringify({
        config: { banner: 'welcome' }, type: {}, templateInfo: { activationStrategy: 'immediately' }
    })).toString('base64');
    const platform = {
        getStorage: opt => opt.fail(),
        setStorage: opt => opt.success(),
        getSystemInfo: opt => opt.success({}),
        getNetworkType: opt => opt.success({ networkType: 'wifi', networkAvailable: true }),
        onAppShow: () => calls.push('appShow'),
        onAppHide: () => calls.push('appHide'),
        onShow: () => calls.push('show'),
        onHide: () => calls.push('hide'),
        request(opt) {
            if (opt.method === 'POST') requests.push(opt.data);
            const status = cocosAlipay ? { status: 200, headers: {} } : { statusCode: 200 };
            opt.success({ ...status, data: opt.method === 'POST' ? { code: 0, data } : {} });
        }
    };
    const context = {
        [hosts[host]]: platform, GameGlobal: {}, global: {}, module: { exports: {} },
        setTimeout() {}, clearTimeout() {}, queueMicrotask
    };
    if (ccPlatform !== undefined) {
        context.cc = { sys: { isNative: false, platform: ccPlatform } };
        context.window = {};
    }
    const bridge = kind === 'mp'
        ? { wechat: context, alipay: context.global, douyin: platform, kuaishou: platform }[host]
        : host === 'wechat' ? context.GameGlobal : context;
    // Cocos 采集 SDK 在支付宝小游戏中将采集实例挂在 my 上。
    const analyticsHost = cocosAlipay ? platform : bridge;
    analyticsHost.tdanalytics2024 = {
        getAccountId: () => 'account', getDistinctId: () => 'visitor',
        getDeviceId: () => 'device', getSDKVersion: () => 'test', registerAnalyticsObserver() {}
    };
    runInNewContext(code, context, { filename: kind + '/' + host });
    const sdk = context.module.exports;
    assert.equal(sdk, bridge.tdremoteconfig2024);
    if (ccPlatform !== undefined) {
        assert.equal(sdk, context.window.TDRemoteConfig);
    } else {
        assert.equal(sdk.getSDKVersion(), expectedVersion);
    }
    let success = false;
    sdk.init({
        appId: 'demo', serverUrl: 'https://config.example.test',
        onFetchSuccess() { success = true; }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, kind === 'mp' ? ['appShow', 'appHide'] : ['show', 'hide']);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].request_params['#account_id'], 'account');
    assert.equal(requests[0].request_params.sdk_version_detail.tdRemoteConfig, expectedVersion);
    assert.equal(success, true);
    assert.equal(sdk.getData().get('banner').stringValue(), 'welcome');

    if (cocosAlipay) {
        platform.request = opt => opt.fail({ errorMessage: 'network unavailable' });
        let failure;
        sdk.fetch('demo').addOnFailureListener((code, message) => { failure = { code, message }; });
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(failure, { code: -10001, message: 'network unavailable' });
        assert.equal(sdk.getData().get('banner').stringValue(), 'welcome');
    }
}

for (const host of Object.keys(hosts)) {
    for (const kind of ['mp', 'mg']) {
        const entry = kind + '/' + host;
        test(entry + ' registers the selected SDK, reads identity and applies config', async () => {
            const file = load.resolve(mini + '/' + entry);
            assert.equal(file, join(consumer, 'node_modules', mini, entry + '.js'));
            const code = readFileSync(file, 'utf8');
            if (host === 'wechat') {
                assert.equal(readFileSync(join(consumer, 'node_modules', mini, 'miniprogram_dist', entry + '.js'), 'utf8'), code);
            }
            await verifyMiniSDK(code, host, kind, version);
        });
    }
}

test('installed TypeScript declarations support ESM and CommonJS consumers', () => {
    const paths = [name + '/web', ...entries.map(entry => mini + '/' + entry)];
    if (hasNative) paths.push(cocos);
    writeFileSync(join(consumer, 'check.mts'), `
        import SDK from '${name}';
        const options: SDK.InitOptions = { appId: 'demo', serverUrl: 'https://config.example.test' };
        SDK.init(options);
        SDK.fetch().addOnSuccessListener(() => {}).addOnFailureListener((code, msg) => msg + code.toFixed());
        const flag: boolean | undefined = SDK.getData().get('flag').booleanValue();
        // @ts-expect-error serverUrl is required
        SDK.init({ appId: 'demo' });
        ${paths.map((entry, i) => `import E${i} from '${entry}'; E${i}.init(options);`).join('\n')}
    `);
    writeFileSync(join(consumer, 'check.cts'), `
        import SDK = require('${name}');
        const version: string = SDK.getSDKVersion();
        ${paths.map((entry, i) => `import C${i} = require('${entry}'); C${i}.fetch();`).join('\n')}
    `);
    execFileSync(process.execPath, [
        require.resolve('typescript/bin/tsc'), '--strict', '--noEmit', '--module', 'NodeNext', 'check.mts', 'check.cts'
    ], { cwd: consumer, stdio: 'inherit' });
});

test('platform packages do not expose unrelated SDK entries', () => {
    assert.throws(() => load.resolve(name + '/mp/wechat'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => load.resolve(mini + '/web'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
});

for (const [host, platform] of [['alipay', 113], ['alipay', 'ALIPAY_MINI_GAME'], ['wechat', 104], ['douyin', 117]]) {
    test('Cocos Creator loads and fetches config on ' + host + ' ' + platform, { skip: !hasNative }, async () => {
        const code = readFileSync(load.resolve(cocos), 'utf8');
        await verifyMiniSDK(code, host, 'mg', version, platform);
    });
}

test('Cocos Creator registers its facade and calls each native bridge', { skip: !hasNative }, () => {
    const code = readFileSync(load.resolve(cocos), 'utf8');
    assert.ok(code.includes(version));
    for (const os of ['Android', 'iOS', 'OpenHarmony']) {
        const calls = [];
        const context = {
            cc: { sys: { isNative: true, os } }, window: {}, module: { exports: {} },
            jsb: { reflection: { callStaticMethod: (...args) => calls.push(args) } }
        };
        runInNewContext(code, context);
        const sdk = context.module.exports;
        assert.equal(sdk, context.window.TDRemoteConfig);
        assert.equal(sdk, context.window.tdremoteconfig2024);
        sdk.init({ appId: 'demo', serverUrl: 'https://config.example.test' });
        assert.equal(calls.length, 1);
        const [api, method, ...args] = calls[0];
        assert.match(api, /TDRemoteConfigProxyApi$/);
        assert.equal(method, os === 'iOS' ? 'initWithAppId:serverUrl:templateCode:mode:fetchParams:enableLog:' : 'init');
        assert.equal(os === 'OpenHarmony' ? JSON.parse(args[0]).appId : args[os === 'Android' ? 1 : 0], 'demo');
    }
});

test('download build uses the root version for all platforms', async () => {
    const dir = join(consumer, 'downloads');
    mkdirSync(dir);
    for (const file of ['rollup.config.js', '.babelrc']) {
        copyFileSync(resolve(__dirname, '..', file), join(dir, file));
    }
    for (const folder of ['src', 'node_modules']) {
        symlinkSync(resolve(__dirname, '..', folder), join(dir, folder), 'junction');
    }
    const nextVersion = '3.4.0-beta.5';
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: nextVersion }));
    execFileSync(process.execPath, [require.resolve('rollup/dist/bin/rollup'), '-c', '--silent'], {
        cwd: dir, env: { ...process.env, BUILD: 'ALL', RCC_NPM_TARGET: 'web' }
    });
    const suffixes = ['umd', 'amd', 'cjs', 'esm', 'mg.cc', ...['wx', 'my', 'tt', 'ks'].flatMap(host => [host, 'mg.' + host])];
    for (const suffix of suffixes) {
        const file = 'tdremoteconfig.' + suffix + '.js';
        assert.ok(readFileSync(join(dir, 'build', file), 'utf8').includes(nextVersion), file);
    }

    // 公开仓库没有原生库，也可以验证 Cocos 下载版的小游戏适配。
    const cocosCode = readFileSync(join(dir, 'build/tdremoteconfig.mg.cc.js'), 'utf8');
    for (const platform of [113, 'ALIPAY_MINI_GAME']) {
        await verifyMiniSDK(cocosCode, 'alipay', 'mg', nextVersion, platform);
    }

    const context = { window: {} };
    runInNewContext(readFileSync(load.resolve(name + '/web/index.umd.js'), 'utf8'), context);
    const previous = context.TDRemoteConfig;
    runInNewContext(readFileSync(join(dir, 'build/tdremoteconfig.umd.js'), 'utf8'), context);
    assert.notEqual(context.TDRemoteConfig, previous);
    assert.equal(context.TDRemoteConfig.getSDKVersion(), nextVersion);
    assert.equal(context.window.tdremoteconfig2024, context.TDRemoteConfig);
});
