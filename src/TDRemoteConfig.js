import TDObject from './core/TDObject';
import TDRemoteAPI from './core/TDRemoteAPI';
import TDFetchTask from './core/TDFetchTask';
import PlatformAPI from './PlatformAPI';
import TDClientValueManager from './task/TDClientValueManager';
import { Config } from './Config.js';
import { logger, _ } from './utils';
class TDRemoteConfig {

    static getSDKVersion() {
        return Config.LIB_VERSION;
    }

    static init(config) {
        if (config && !config.fetchTask) {
            if (_.isFunction(config.onFetchSuccess) || _.isFunction(config.onFetchFailure)) {
                let tempCode = config.templateCode ? config.templateCode : '';
                config.fetchTask = new TDFetchTask(null, tempCode);
                if (_.isFunction(config.onFetchSuccess)) {
                    config.fetchTask.addOnSuccessListener(config.onFetchSuccess);
                }
                if (_.isFunction(config.onFetchFailure)) {
                    config.fetchTask.addOnFailureListener(config.onFetchFailure);
                }
            }
        }
        TDRemoteAPI.init(config);
    }

    static setDefaultValues(defaultValues, appId) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.applyDefaultParams(defaultValues);
        }
    }

    static setDefaultValuesWithJsonFile(path, appId) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.applyDefaultParamsWithJsonFile(path);
        }
    }

    static clearDefaultValues(appId) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.clearDefaultParams();
        }
    }

    static setCustomFetchParams(fetchParams, appId, tempCode) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.setCustomFetchParams(fetchParams, tempCode);
        }
    }

    static setCustomBucketId(customBucketId, appId, tempCode) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.setCustomBucketId(customBucketId, tempCode);
        }
    }

    static removeCustomFetchParam(key, appId, tempCode) {
        let api = TDRemoteAPI._shareInstance(appId);
        if (api) {
            api.removeCustomFetchParams(key, tempCode);
        }
    }

    static fetch(appId, tempCode) {
        let api = TDRemoteAPI._shareInstance(appId);
        return new TDFetchTask(api, tempCode);
    }

    static setLogPrintListener(listener) {
        logger.listener = listener;
    }

    static addConfigFetchListener(listener) {
        let api = TDRemoteAPI._shareInstance();
        if (api) {
            return api.addConfigFetchListener(listener);
        }
    }

    static getData(appId, tempCode) {
        let api = TDRemoteAPI._shareInstance(appId);
        let values;
        if (api) {
            values = api.getAll(tempCode);
        }
        return new TDObject(values);
    }

    static addClientParams(params) {
        TDClientValueManager.addClientParams(params);
    }

    static removeClientParam(key){
        TDClientValueManager.removeClientParam(key);
    }

    static accumulateNum(key,num){
        TDClientValueManager.accumulateNum(key,num);
    }

    static getClientParamValueForKey(key){
        return TDClientValueManager.get(key);
    }

    static getClientParams(){
        return TDClientValueManager.getAllClientParams();
    }

}
TDRemoteConfig.TDFetchTask = TDFetchTask;
export default PlatformAPI.setGlobalData(TDRemoteConfig);
