/* global jsb */
import TDRemoteConfigJS from './TDRemoteConfig';
import TDObject from './core/TDObject';
import TDObjectNative from './core/TDObjectCC';
import TDRemoteAPI from './core/TDRemoteAPI';
import PlatformAPI from './PlatformAPI';
import TDClientValueManager from './task/TDClientValueManager';
import { logger, _ } from './utils';
class TDRemoteConfig {

    static init(config) {
        if (!config) return;
        if (!config.appId || !config.serverUrl) return;
        let mode = config.debugMode === 'debug' ? 1 : 0;
        let params = _.isObject(config.customFetchParams) ? JSON.stringify(config.customFetchParams) : '{}';
        let tempCode = config.templateCode ? config.templateCode : '';
        let enableLog = config.enableLog ? config.enableLog : false;
        if (_.isCCAndroid()) {
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'init', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;ILjava/lang/String;Z)V', config.appId, config.serverUrl, tempCode, mode, params, enableLog);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'initWithAppId:serverUrl:templateCode:mode:fetchParams:enableLog:', config.appId, config.serverUrl, tempCode, mode, params, enableLog);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('init', JSON.stringify({
                appId: config.appId,
                serverUrl: config.serverUrl,
                templateCode: tempCode,
                mode: mode,
                fetchParams: params,
                enableLog: enableLog
            }));
        } else {
            return TDRemoteConfigJS.init(config);
        }
    }

    static setDefaultValues(defaultValues, appId) {
        if (_.isCCAndroid()) {
            let valueStr = _.isObject(defaultValues) ? JSON.stringify(defaultValues) : '{}';
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'setDefaultValues', '(Ljava/lang/String;Ljava/lang/String;)V', valueStr, appId);
        } else if (_.isCCIOS()) {
            let valueStr = _.isObject(defaultValues) ? JSON.stringify(defaultValues) : '{}';
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'setDefaultValues:withAppId:', valueStr, appId);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('setDefaultValues', JSON.stringify({
                defaultValues: _.isObject(defaultValues) ? defaultValues : {},
                appId: appId || ''
            }));
        } else {
            let api = TDRemoteAPI._shareInstance(appId);
            if (api) {
                api.applyDefaultParams(defaultValues);
            }
        }
    }

    static clearDefaultValues(appId) {
        if (_.isCCAndroid()) {
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'clearDefaultValues', '(Ljava/lang/String;)V', appId);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'clearDefaultValuesWithAppId:', appId);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('clearDefaultValues', JSON.stringify({
                appId: appId || ''
            }));
        } else {
            let api = TDRemoteAPI._shareInstance(appId);
            if (api) {
                api.clearDefaultParams();
            }
        }
    }

    static setCustomFetchParams(fetchParams, appId, tempCode) {
        if (_.isCCAndroid()) {
            let params = _.isObject(fetchParams) ? JSON.stringify(fetchParams) : '{}';
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'setCustomFetchParams', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V', params, appId, tempCode);
        } else if (_.isCCIOS()) {
            let params = _.isObject(fetchParams) ? JSON.stringify(fetchParams) : '{}';
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'setCustomFetchParams:withAppId:withTempCode:', params, appId, tempCode);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('setCustomFetchParams', JSON.stringify({
                fetchParams: _.isObject(fetchParams) ? fetchParams : {},
                appId: appId || '',
                tempCode: tempCode || ''
            }));
        } else {
            let api = TDRemoteAPI._shareInstance(appId);
            if (api) {
                api.setCustomFetchParams(fetchParams, tempCode);
            }
        }
    }

    static setCustomBucketId(customBucketId, appId, tempCode) {
        if (_.isCCAndroid()) {
            let params = _.isObject(customBucketId) ? JSON.stringify(customBucketId) : '{}';
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'setCustomBucketId', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V', params, appId || '', tempCode || '');
        } else if (_.isCCIOS()) {
            let params = _.isObject(customBucketId) ? JSON.stringify(customBucketId) : '{}';
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'setCustomBucketId:withAppId:withTempCode:', params, appId || '', tempCode || '');
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('setCustomBucketId', JSON.stringify({
                customBucketId: _.isObject(customBucketId) ? customBucketId : {},
                appId: appId || '',
                tempCode: tempCode || ''
            }));
        } else {
            TDRemoteConfigJS.setCustomBucketId(customBucketId, appId, tempCode);
        }
    }

    static removeCustomFetchParam(key, appId, tempCode) {
        if (_.isCCAndroid()) {
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'removeCustomFetchParam', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V', key, appId, tempCode);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'removeCustomFetchParam:withAppId:withTempCode:', key, appId, tempCode);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('removeCustomFetchParam', JSON.stringify({
                key: key,
                appId: appId || '',
                tempCode: tempCode || ''
            }));
        } else {
            let api = TDRemoteAPI._shareInstance(appId);
            if (api) {
                api.removeCustomFetchParams(key, tempCode);
            }
        }
    }

    static fetch(appId, tempCode) {
        if (_.isCCAndroid()) {
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'fetch', '(Ljava/lang/String;Ljava/lang/String;)V', appId, tempCode);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'fetchWithAppId:withTempCode:', appId, tempCode);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('fetch', JSON.stringify({
                appId: appId || '',
                tempCode: tempCode || ''
            }));
        } else {
            return TDRemoteConfigJS.fetch(appId, tempCode);
        }
    }

    static setLogPrintListener(listener) {
        if (_.isCCAndroid()) {
            //to-do
        } else if (_.isCCIOS()) {
            //to-do
        } else if (_.isCCOpenHarmony()) {
            //to-do
        } else {
            logger.listener = listener;
        }
    }

    static addConfigFetchListener(listener) {
        if (!_.isFunction(listener)) return;
        if (_.isCCAndroid()) {
            window._configFetchListener = function (statusData) {
                listener(JSON.parse(statusData));
            };
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'addConfigFetchListener', '()V');
        } else if (_.isCCIOS()) {
            window._configFetchListener = function (statusData) {
                listener(JSON.parse(statusData));
            };
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'addConfigFetchListener');
        } else if (_.isCCOpenHarmony()) {
            window._configFetchListener = function (statusData) {
                listener(typeof statusData === 'string' ? JSON.parse(statusData) : statusData);
            };
            _.callCCOpenHarmonyMethod('addConfigFetchListener', '');
        } else {
            let api = TDRemoteAPI._shareInstance();
            if (api) {
                return api.addConfigFetchListener(listener);
            }
        }
    }

    static getData(appId, tempCode) {
        if (_.isCCNativePlatform()) {
            return new TDObjectNative(appId, tempCode);
        } else {
            let api = TDRemoteAPI._shareInstance(appId);
            let values;
            if (api) {
                values = api.getAll(tempCode);
            }
            return new TDObject(values);
        }
    }

    static addClientParams(params) {
        if (_.isCCAndroid()) {
            let valueStr = _.isObject(params) ? JSON.stringify(params) : '{}';
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'addClientParams', '(Ljava/lang/String;)V', valueStr);
        } else if (_.isCCIOS()) {
            let valueStr = _.isObject(params) ? JSON.stringify(params) : '{}';
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'addClientParams:', valueStr);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('addClientParams', JSON.stringify({
                params: _.isObject(params) ? params : {}
            }));
        } else {
            TDClientValueManager.addClientParams(params);
        }
    }

    static removeClientParam(key) {
        if (_.isCCAndroid()) {
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'removeClientParam', '(Ljava/lang/String;)V', key);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'removeClientParam:', key);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('removeClientParam', key || '');
        } else {
            TDClientValueManager.removeClientParam(key);
        }
    }

    static accumulateNum(key, num) {
        if (_.isCCAndroid()) {
            // Cocos JSB 不支持 JNI D(double)，用 F(float)；D 会导致 call valid:0 后 SIGSEGV
            jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'accumulateNum', '(Ljava/lang/String;F)V', key, num);
        } else if (_.isCCIOS()) {
            jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'accumulateNum:toClientParamKey:', num, key);
        } else if (_.isCCOpenHarmony()) {
            _.callCCOpenHarmonyMethod('accumulateNum', JSON.stringify({
                key: key,
                num: num
            }));
        } else {
            TDClientValueManager.accumulateNum(key, num);
        }
    }

    static getClientParamValueForKey(key) {
        if (_.isCCAndroid()) {
            let str = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getClientParamValueForKey', '(Ljava/lang/String;)Ljava/lang/String;', key);
            return parseNativeClientParamValue(str);
        } else if (_.isCCIOS()) {
            let str = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getClientParamValueForKey:', key);
            return parseNativeClientParamValue(str);
        } else if (_.isCCOpenHarmony()) {
            let str = _.callCCOpenHarmonyMethod('getClientParamValueForKey', key || '');
            return parseNativeClientParamValue(str);
        }
        return TDClientValueManager.get(key);
    }

    static getClientParams() {
        if (_.isCCAndroid()) {
            let str = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getClientParams', '()Ljava/lang/String;');
            return JSON.parse(str || '{}');
        } else if (_.isCCIOS()) {
            let str = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getClientParams');
            return JSON.parse(str || '{}');
        } else if (_.isCCOpenHarmony()) {
            let str = _.callCCOpenHarmonyMethod('getClientParams', '');
            return JSON.parse(str || '{}');
        }
        return TDClientValueManager.getAllClientParams();
    }

}

function parseNativeClientParamValue(str) {
    if (!str) return undefined;
    try {
        let obj = JSON.parse(str);
        if (obj && Object.prototype.hasOwnProperty.call(obj, 'value')) {
            return obj.value;
        }
    } catch (e) {
        // ignore invalid native payload
    }
    return undefined;
}
PlatformAPI.setGlobalData(TDRemoteConfig);
export default TDRemoteConfig;
window['TDRemoteConfig'] = TDRemoteConfig;
