import { Config } from '../Config';
import {
    _,
    logger
} from '../utils';
import '../regenerator-runtime/runtime';
import PlatformAPI from '../PlatformAPI';
import RemoteTimerTask from '../task/RemoteTimerTask';
import AnalyticUtil from '../task/AnalyticUtil';
export default class TDTemplateSetting {

    constructor(config, appSetting) {
        this.config = config;
        this.appSetting = appSetting;
        this.customParams = {};
        this.requestControlCount = 0;
        this.lastIssuedRequestId = 0;
        this.lastAppliedRequestId = 0;
        this.lastFetchTime = 0;
        this.mFetchListeners = [];
        this.defaultConfigKey = this.config.appId + '_' + this.config.templateCode + '_default_configs';
        this.fetchConfigKey = this.config.appId + '_' + this.config.templateCode + '_fetch_configs';
        this.tempInfoKey = this.config.appId + '_' + this.config.templateCode + '_infos';
        this.customBucketIdKey = this.config.appId + '_' + this.config.templateCode + '_custom_bucket_id';
        this.customBucketId = {};
        this.parseServerUrl();
        this.mergeCustomFetchParams(this.config.customFetchParams);
    }

    async initTemplateAsync() {
        this.templateInfo = await PlatformAPI.getStorage(this.tempInfoKey);
        if (!this.templateInfo) {
            this.templateInfo = {};
        }
        var storedCustomBucketId = await PlatformAPI.getStorage(this.customBucketIdKey);
        if (_.isObject(storedCustomBucketId)) {
            _.extend(this.customBucketId, storedCustomBucketId);
        }
        if (_.isObject(this.config.customBucketId)) {
            _.extend(this.customBucketId, this.config.customBucketId);
        }
        if (Object.keys(this.customBucketId).length > 0) {
            await PlatformAPI.setStorage(this.customBucketIdKey, this.customBucketId);
            logger.info1('custom bucket id result :', this.customBucketId);
        }
        var defaultConfig = await PlatformAPI.getStorage(this.defaultConfigKey);
        this.loadDefaultValues(defaultConfig);
        var fetchConfig = await PlatformAPI.getStorage(this.fetchConfigKey);
        this.loadFetchValues(fetchConfig);
    }

    loadDefaultValues(localConfig) {
        if (localConfig && !this.defaultParams) {
            var configJson = localConfig.config;
            var typeJson = localConfig.type;
            if (configJson && typeJson) {
                _.parseJsonConfig(configJson, typeJson);
                this.defaultParams = {};
                _.extend(this.defaultParams, configJson);
            }
        }
        if (!this.defaultParams) {
            this.defaultParams = {};
        }
    }

    loadFetchValues(localConfig) {
        if (localConfig) {
            var configJson = localConfig.config;
            var typeJson = localConfig.type;
            if (localConfig.expirationPeriod) {
                this.expirationTime = localConfig.expirationPeriod;
            }
            if (configJson && typeJson) {
                _.parseJsonConfig(configJson, typeJson);
                if (!this.applyConfigs) {
                    this.applyConfigs = {};
                }
                _.extend(this.applyConfigs, configJson);
            }
        }
        if (!this.applyConfigs) {
            this.applyConfigs = {};
        }
    }

    parseServerUrl() {
        if (_.isDebug(this.config.debugMode)) {
            this.serverUrl = this.config.serverUrl + '/v1/remote-config/debug';
        } else {
            this.serverUrl = this.config.serverUrl + '/v1/remote-config/get';
        }
    }

    getTempCode() {
        if (this.config.templateCode === Config.TEMPLATE_DEFAULT) {
            return '';
        }
        return this.config.templateCode;
    }

    getConfigTempCode() {
        return this.config.templateCode;
    }

    getServerUrl() {
        return this.serverUrl;
    }

    mergeCustomFetchParams(params) {
        if (params) {
            _.extend(this.customParams, params);
            logger.info1('custom fetch params result :', this.customParams);
        }
    }

    mergeCustomBucketId(customBucketId) {
        if (!_.isObject(customBucketId)) return;
        _.extend(this.customBucketId, customBucketId);
        if (Object.keys(this.customBucketId).length > 0) {
            PlatformAPI.setStorage(this.customBucketIdKey, this.customBucketId);
            logger.info1('custom bucket id result :', this.customBucketId);
        }
    }

    removeCustomParams(key) {
        if (key) {
            delete this.customParams[key];
            logger.info1('custom fetch params result :', this.customParams);
        }
    }

    mergeDefaultParams(params) {
        if (params) {
            if (!this.defaultParams) {
                let defaultConfig = PlatformAPI.getStorageSync(this.defaultConfigKey);
                this.loadDefaultValues(defaultConfig);
            }
            _.extend(this.defaultParams, params);
            logger.info1('default params result :', this.defaultParams);
            var newDefault = _.parseConfigToJson(this.defaultParams);
            PlatformAPI.setStorage(this.defaultConfigKey, newDefault);
        }
    }

    clearDefaultParams() {
        this.defaultParams = {};
        logger.info('clear default params');
        PlatformAPI.setStorage(this.defaultConfigKey, {});
    }

    addConfigFetchListener(listener) {
        this.mFetchListeners.push(listener);
    }

    getCustomParams() {
        return this.customParams;
    }

    getCustomBucketId() {
        return this.customBucketId;
    }

    async updateRemoteConfigs(response, isCurrentAccount) {
        if (!response) return;
        let data = response.data;
        if (!data) return;
        this.updateLastFetchTime();
        this.templateInfo.lastFetchStamp = response.timeStamp;
        const saveTemplateInfo = PlatformAPI.setStorage(this.tempInfoKey, this.templateInfo);
        var configJson = data.config;
        var typeJson = data.type;
        if (!configJson || !typeJson) return saveTemplateInfo;
        var templateInfoJson = data.templateInfo;
        var expiration = 0;
        var strategy;
        if (templateInfoJson) {
            strategy = templateInfoJson.activationStrategy;
            expiration = templateInfoJson.expirationPeriod;
        }
        if (!expiration || expiration <= 0) {
            expiration = Config.CONFIG_EXPIRED_TIME;
        }
        var time = AnalyticUtil.getCurrentTimeStamp() / 1000 + expiration;
        var newJson = {
            'config': configJson,
            'type': typeJson,
            'expirationPeriod': time
        };
        await Promise.all([saveTemplateInfo, PlatformAPI.setStorage(this.fetchConfigKey, newJson)]);
        if (!isCurrentAccount()) return;
        if (strategy === Config.ACTIVATION_STRATEGY_IMMEDIATELY) {
            //立即生效
            this.expirationTime = time;
            this.activationSrategy = strategy;
            _.parseJsonConfig(configJson, typeJson);
            if (!this.applyConfigs) {
                this.applyConfigs = {};
            }
            _.extend(this.applyConfigs, configJson);
            if (this.config.remoteconfigObserver) {
                this.config.remoteconfigObserver('onConfigApplySuccess', {
                    appId: this.config.appId,
                    templateCode: this.getConfigTempCode(),
                    clientUserId: this.appSetting.getClientUserId()
                });
            }
            logger.info('remote config applied, template = ' + this.getConfigTempCode());
            let statusJson = {
                'strategy_status_map': configJson['strategyStatusMap']
            };
            for (let j = 0; j < this.mFetchListeners.length; j++) {
                this.mFetchListeners[j](statusJson);
            }
        }

    }

    isStrategyNoExpired() {
        if (this.activationSrategy === Config.ACTIVATION_STRATEGY_NEXT) {
            return true;
        }
        return !this.isExpired();
    }

    isFetchExpired() {
        return AnalyticUtil.getCurrentTimeStamp() - this.templateInfo.lastFetchStamp > 6 * 3600 * 1000;
    }

    isExpired() {
        if (this.expirationTime) {
            var isExpired = AnalyticUtil.getCurrentTimeStamp() / 1000 > this.expirationTime;
            if (isExpired) {
                logger.info('remote config is expired');
            }
            return isExpired;
        }
        return false;
    }

    loadParamsSync() {
        if (!this.defaultParams) {
            var defaultConfig = PlatformAPI.getStorageSync(this.defaultConfigKey);
            this.loadDefaultValues(defaultConfig);
        }
        if (!this.applyConfigs) {
            var fetchConfig = PlatformAPI.getStorageSync(this.fetchConfigKey);
            this.loadFetchValues(fetchConfig);
        }
    }

    getAll() {
        this.loadParamsSync();
        var all = {
            second: this.defaultParams
        };
        if (this.isStrategyNoExpired()) {
            all.first = this.applyConfigs;
        }
        return all;
    }

    uploadDebugEvent(code) {
        if (!_.isDebug(this.config.debugMode)) return;
        if (this.hasSendDebugEvent) return;
        this.hasSendDebugEvent = true;
        AnalyticUtil.trackDebugFailEvent(this.config.appId, code);
    }

    downGradeMode() {
        if (_.isDebug(this.config.debugMode)) {
            this.config.debugMode = 'normal';
            this.parseServerUrl();
            RemoteTimerTask.getInstance().debugTaskToNormal(this.config.appId, this.getConfigTempCode());
        }
    }

    async clearOldConfig() {
        this.applyConfigs = {};
        await PlatformAPI.setStorage(this.fetchConfigKey, {});
    }

    addRequestCount() {
        if (_.isDebug(this.config.debugMode)) return;
        this.requestControlCount++;
    }

    updateLastFetchTime() {
        if (_.isDebug(this.config.debugMode)) return;
        var currentTimeMinute = AnalyticUtil.getCurrentDate().getMinutes();
        if (currentTimeMinute !== this.lastFetchTime) {
            this.requestControlCount = 1;
        }
        this.lastFetchTime = currentTimeMinute;
    }

    isRequestControl() {
        if (_.isDebug(this.config.debugMode)) return false;
        if (AnalyticUtil.getCurrentDate().getMinutes() === this.lastFetchTime) {
            var isControl = this.requestControlCount > 3;
            if (isControl) {
                RemoteTimerTask.getInstance().sendFetchControlDelayTask(this.config.appId, this.config.templateCode);
            }
            return isControl;
        }
        return false;
    }

    async notifyConfigChanged(clinetUserId) {
        let uid = clinetUserId;
        if (!uid) {
            uid = this.appSetting.getClientUserId();
        }
        if (this.config.remoteconfigObserver) {
            this.config.remoteconfigObserver('onConfigChanged', {
                appId: this.config.appId,
                templateCode: this.getConfigTempCode(),
                clientUserId: uid
            });
        }
    }

}
