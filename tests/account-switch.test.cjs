const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { dirname, resolve } = require('node:path');
const { test } = require('node:test');
const { gzipSync } = require('node:zlib');
const { transformFileSync } = require('@babel/core');

const appId = 'account-switch-test';
const templateCode = 'td_strategy';
const distinctId = 'test-visitor';
const firstAccount = 'account-a';
const secondAccount = 'account-b';
const firstClientUserId = 'client-user-a';
const localUserKey = `${appId}_localUser`;
const fetchConfigKey = `${appId}_${templateCode}_fetch_configs`;
const templateInfoKey = `${appId}_${templateCode}_infos`;
const versionKey = 'task_version';
const source = resolve(__dirname, '../src');
const compiled = new Map();

function loadRemoteConfig(platform) {
    const modules = new Map();

    function load(path) {
        const filename = path.endsWith('.js') ? path : path + '.js';
        if (filename === resolve(source, 'PlatformAPI.js')) return { __esModule: true, default: platform };
        if (filename === resolve(source, 'regenerator-runtime/runtime.js')) return {};
        if (modules.has(filename)) return modules.get(filename);
        if (!compiled.has(filename)) {
            const { code } = transformFileSync(filename, {
                babelrc: false,
                configFile: false,
                presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]]
            });
            compiled.set(filename, new Function('require', 'exports', 'setTimeout', code));
        }
        const exports = {};
        modules.set(filename, exports);
        compiled.get(filename)(id => load(resolve(dirname(filename), id)), exports, (callback, delay) => {
            return setTimeout(callback, delay).unref();
        });
        return exports;
    }

    return load(resolve(source, 'TDRemoteConfig.js')).default;
}

function configResponse(version, localUserId, config = { [versionKey]: version }) {
    const timestamp = String(1000 + version);
    const data = gzipSync(JSON.stringify({
        localUserId,
        config,
        type: {},
        templateInfo: { activationStrategy: 'immediately', expirationPeriod: 3600 }
    })).toString('base64');
    const sign = createHash('sha256').update(timestamp + data + 'thinkingdata-remote-config').digest('base64');
    return { data: { code: 0, data }, header: { timestamp, sign } };
}

function harness({ anonymous = false } = {}) {
    const storage = new Map(anonymous ? [] : [
        [`${appId}_users`, [{ accountId: firstAccount, distinctId, clientUserId: firstClientUserId }]],
        [localUserKey, { lastAccountId: firstAccount, lastClientUserId: firstClientUserId }]
    ]);
    const requests = [];
    const applied = [];
    let accountId = anonymous ? undefined : firstAccount;
    let currentDistinctId = distinctId;
    let accountObserver;
    const remoteConfig = loadRemoteConfig({
        getAnalyticGlobalData: () => ({
            getAccountId: () => accountId,
            getDistinctId: () => currentDistinctId,
            getDeviceId: () => 'test-device',
            getSDKVersion: () => 'test',
            registerAnalyticsObserver: callback => { accountObserver = callback; }
        }),
        getStrategyGlobalData: () => undefined,
        getSystemInfo: async () => ({}),
        getLibName: () => 'test',
        getStorage: async key => structuredClone(storage.get(key)),
        getStorageSync: key => structuredClone(storage.get(key)),
        setStorage: async (key, value) => { storage.set(key, structuredClone(value)); },
        isNetWorkConnect: async () => true,
        onNetworkStatusChange() {},
        initPageLifeCycle() {},
        setGlobalData: sdk => sdk,
        async request({ method, data }) {
            if (method === 'GET') return { data: {} };
            return new Promise(resolve => {
                requests.push({ params: data.request_params, respond: resolve });
            });
        }
    });

    const getVersion = () => remoteConfig.getData(appId, templateCode).get(versionKey).numberValue();
    remoteConfig.init({
        appId,
        templateCode,
        serverUrl: 'https://config.example.test',
        remoteconfigObserver(type, event) {
            if (type === 'onConfigApplySuccess') {
                applied.push({ userId: event.clientUserId, version: getVersion() });
            }
        }
    });

    return {
        applied,
        getVersion,
        requests,
        storage,
        fetch: () => remoteConfig.fetch(appId, templateCode),
        login(account) {
            accountId = account;
            accountObserver('onAccountChanged', { accountId, distinctId: currentDistinctId });
        },
        identify(nextDistinctId) {
            currentDistinctId = nextDistinctId;
            accountObserver('onAccountChanged', { accountId, distinctId: currentDistinctId });
        }
    };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('logging out an unchanged anonymous identity keeps its initial config and local user', async t => {
    for (const localUserId of [undefined, 11]) {
        await t.test(`initial localUserId: ${localUserId}`, async () => {
            const { login, requests, getVersion, storage, applied } = harness({ anonymous: true });
            await flush();
            const initial = requests[0];
            const visitorUserId = initial.params['#client_user_id'];
            initial.respond(configResponse(1, localUserId));
            await flush();
            assert.equal(getVersion(), 1);

            login('');
            await flush();
            assert.equal(requests.length, 1);
            assert.equal(getVersion(), 1);
            assert.equal(storage.get(localUserKey)?.localUserId, localUserId);
            assert.deepEqual(applied, [{ userId: visitorUserId, version: 1 }]);
        });
    }
});

test('anonymous logout leaves an in-flight initial request eligible to apply', async () => {
    const { login, requests, getVersion } = harness({ anonymous: true });
    await flush();
    login('');
    await flush();
    assert.equal(requests.length, 1);
    requests[0].respond(configResponse(1));
    await flush();
    assert.equal(getVersion(), 1);
    assert.equal(requests.length, 1);
});

test('changing the anonymous visitor and logging in still reload the template', async () => {
    const { identify, login, requests, getVersion } = harness({ anonymous: true });
    await flush();
    const initial = requests[0];
    initial.respond(configResponse(1));
    await flush();

    login('');
    identify('new-visitor');
    await flush();
    assert.equal(requests.length, 2);
    const newVisitor = requests[1];
    assert.equal(newVisitor.params['#distinct_id'], 'new-visitor');
    assert.notEqual(newVisitor.params['#client_user_id'], initial.params['#client_user_id']);
    newVisitor.respond(configResponse(2));
    await flush();

    login(secondAccount);
    await flush();
    assert.equal(requests.length, 3);
    assert.equal(requests[2].params['#account_id'], secondAccount);
    requests[2].respond(configResponse(3));
    await flush();
    assert.equal(getVersion(), 3);
});

test('logging out from an account still fetches an anonymous configuration', async () => {
    const { login, requests, getVersion } = harness();
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();

    login('');
    await flush();
    assert.equal(requests.length, 2);
    assert.ok(!requests[1].params['#account_id']);
    assert.equal(getVersion(), undefined);
    requests[1].respond(configResponse(2));
    await flush();
    assert.equal(getVersion(), 2);
});

test('switching accounts clears cached config even without a stored local user', async () => {
    const { login, requests, getVersion, storage, applied } = harness();
    storage.delete(localUserKey);
    await flush();
    requests[0].respond(configResponse(1));
    await flush();
    assert.equal(storage.has(localUserKey), false);
    assert.equal(getVersion(), 1);
    assert.equal(storage.get(fetchConfigKey).config[versionKey], 1);

    login(secondAccount);
    await flush();
    const request = requests[1];
    assert.equal(request.params['#account_id'], secondAccount);
    assert.equal(getVersion(), undefined);
    assert.deepEqual(storage.get(fetchConfigKey), {});

    const newConfig = { b_flag: true };
    request.respond(configResponse(2, 22, newConfig));
    await flush();
    assert.deepEqual(storage.get(fetchConfigKey).config, newConfig);
    assert.deepEqual(applied.at(-1), {
        userId: request.params['#client_user_id'],
        version: undefined
    });
});

test('a late B response leaves the newest A config and user metadata intact', async () => {
    const { login, requests, getVersion, storage, applied } = harness();
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();

    login(secondAccount);
    await flush();
    assert.equal(requests[1].params['#account_id'], secondAccount);
    assert.notEqual(requests[1].params['#client_user_id'], firstClientUserId);
    login(firstAccount);
    await flush();
    assert.equal(requests[2].params['#account_id'], firstAccount);
    assert.equal(requests[2].params['#client_user_id'], firstClientUserId);
    requests[2].respond(configResponse(2, 22));
    await flush();
    assert.equal(getVersion(), 2);
    assert.equal(storage.get(fetchConfigKey).config[versionKey], 2);

    requests[1].respond(configResponse(1, 99));
    await flush();
    assert.equal(getVersion(), 2);
    assert.equal(storage.get(fetchConfigKey).config[versionKey], 2);
    assert.equal(storage.get(localUserKey).localUserId, 22);
    assert.equal(storage.get(templateInfoKey).lastFetchStamp, 1002);
    assert.deepEqual(applied, [
        { userId: firstClientUserId, version: 1 },
        { userId: firstClientUserId, version: 2 }
    ]);
});

test('an older request in the same account session cannot overwrite a newer response', async () => {
    const { fetch, login, requests, getVersion, storage, applied } = harness();
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();
    login(secondAccount);
    await flush();

    fetch();
    await flush();
    const older = requests[1];
    const newer = requests[2];
    assert.equal(older.params['#account_id'], secondAccount);
    assert.equal(newer.params['#client_user_id'], older.params['#client_user_id']);
    newer.respond(configResponse(3, 33));
    older.respond(configResponse(2, 22));
    await flush();

    assert.equal(getVersion(), 3);
    assert.equal(storage.get(fetchConfigKey).config[versionKey], 3);
    assert.equal(storage.get(localUserKey).localUserId, 33);
    assert.equal(storage.get(templateInfoKey).lastFetchStamp, 1003);
    assert.deepEqual(applied, [
        { userId: firstClientUserId, version: 1 },
        { userId: newer.params['#client_user_id'], version: 3 }
    ]);
});

test('a failed newer request leaves the older valid response eligible to apply', async () => {
    const { fetch, login, requests, getVersion, storage } = harness();
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();
    login(secondAccount);
    await flush();

    const failureCodes = [];
    fetch().addOnFailureListener(code => failureCodes.push(code));
    await flush();
    requests[2].respond({ data: { code: -201 } });
    await flush();
    assert.deepEqual(failureCodes, [-201]);

    requests[1].respond(configResponse(2, 22));
    await flush();
    assert.equal(getVersion(), 2);
    assert.equal(storage.get(fetchConfigKey).config[versionKey], 2);
});

test('switching away and back invalidates an earlier request for the same A UID', async () => {
    const { login, requests, getVersion, applied } = harness();
    await flush();
    assert.equal(requests[0].params['#client_user_id'], firstClientUserId);

    login(secondAccount);
    login(firstAccount);
    await flush();
    assert.deepEqual(applied, []);

    assert.equal(requests.length, 2);
    assert.equal(requests[1].params['#account_id'], firstAccount);
    assert.equal(requests[1].params['#client_user_id'], firstClientUserId);
    requests[1].respond(configResponse(2, 22));
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();
    assert.equal(getVersion(), 2);
    assert.deepEqual(applied, [{ userId: firstClientUserId, version: 2 }]);
});

test('a pending manual fetch releases the queue when its account changes', async () => {
    const { fetch, login, requests, applied, getVersion, storage } = harness();
    await flush();
    requests[0].respond(configResponse(1, 11));
    await flush();

    const results = [];
    fetch()
        .addOnSuccessListener(() => results.push('success'))
        .addOnFailureListener((code, message) => results.push({ code, message }));
    await flush();
    assert.equal(requests[1].params['#account_id'], firstAccount);
    login(secondAccount);
    await flush();

    assert.deepEqual(results, [{ code: -1, message: 'account changed' }]);
    assert.deepEqual(applied, [{ userId: firstClientUserId, version: 1 }]);
    assert.equal(getVersion(), undefined);
    assert.deepEqual(storage.get(fetchConfigKey), {});
    assert.equal(requests.length, 3);
    assert.equal(requests[2].params['#account_id'], secondAccount);
    requests[2].respond(configResponse(3, 33));
    await flush();
    assert.equal(getVersion(), 3);

    requests[1].respond(configResponse(2, 22));
    await flush();
    assert.equal(getVersion(), 3);
    assert.equal(storage.get(localUserKey).localUserId, 33);
    assert.deepEqual(results, [{ code: -1, message: 'account changed' }]);
});

test('switching accounts releases the queue during an old fetch retry delay', async () => {
    const { login, requests, getVersion } = harness();
    await flush();
    requests[0].respond({ data: { code: -201 } });
    await flush();
    assert.equal(requests.length, 1);

    login(secondAccount);
    await flush();
    assert.equal(requests.length, 2);
    assert.equal(requests[1].params['#account_id'], secondAccount);
    requests[1].respond(configResponse(2, 22));
    await flush();
    assert.equal(getVersion(), 2);
});
