import PlatformAPI from '../PlatformAPI';
import {
    _,
    logger
} from '../utils';
import TDAppSetting from './TDAppSetting';
import '../regenerator-runtime/runtime';
import RemoteTimerTask from '../task/RemoteTimerTask';
import { Config } from '../Config.js';
import SystemConfig from '../task/SystemConfig.js';
import AnalyticUtil from '../task/AnalyticUtil.js';
import RemoteTaskQueue from '../task/RemoteTaskQueue.js';
export default class TDRemoteAPI {

    constructor(config) {
        logger.enabled = config.enableLog;
        this.tempNetStatusList = [];
        this.mAppSetting = new TDAppSetting(config);
        this.accountSession = {
            accountId: this.mAppSetting.getAccountId() || '',
            distinctId: this.mAppSetting.getDistinctId(),
            ready: true,
            networkWaits: new Set()
        };
        this.accountStateUpdate = Promise.resolve();
        RemoteTimerTask.getInstance().addTimerTaskCallBack(this.onTimerTaskCallBack.bind(this));
        var _that = this;
        AnalyticUtil.registerAnalyticsObserver(function (type, obj) {
            _that.doAnalyticsObserver(type, obj);
        }, config.appId);
        PlatformAPI.onNetworkStatusChange(function (res) {
            _that.doNetWorkChanged(res);
        });
    }

    static init(config) {
        let fetchTask = config ? config.fetchTask : null;
        config = _.checkSettings(config);
        if (!config) {
            if (fetchTask) {
                fetchTask.notifyFailure(-2, 'invalid config');
            }
            return;
        }
        var instance = TDRemoteAPI._shareInstance(config.appId);
        if (instance) {
            if (instance.mAppSetting.addTemplateCode(config)) {
                instance._init(config);
            }
        } else {
            var api = new TDRemoteAPI(config);
            TDRemoteAPI.sInstanceMap[config.appId] = api;
            if (!TDRemoteAPI._defaultInstance) {
                TDRemoteAPI._defaultInstance = api;
            }
            api._init(config);
        }
    }

    async _init(config) {
        let fetchTask = config.fetchTask;
        RemoteTaskQueue.getInstance().addTask(async function () {
            await SystemConfig.getInstance().loadLocalConfig(config);
            if (SystemConfig.getInstance().isRCCStop(config.appId)) {
                if (fetchTask) {
                    fetchTask.notifyFailure(-4, 'remote config stopped');
                }
                return;
            }
            if (!TDRemoteAPI.systemInfos) {
                TDRemoteAPI.systemInfos = await PlatformAPI.getSystemInfo();
            }
            await this.mAppSetting.initAsync(config.templateCode);
            if (_.isFunction(config.onLocalCacheReady)) {
                config.onLocalCacheReady();
            }
            RemoteTimerTask.getInstance().registerPageLifeCycle(config);
            RemoteTimerTask.getInstance().addNewConfigs(config);
            logger.info('TDRemoteConfig SDK initialize success with appId = ' + config.appId + ' , templateCode = ' + config.templateCode + ' , version = ' + Config.LIB_VERSION);
            await this.fetchWithTempCode(config.templateCode, 3, false, null, null, fetchTask);
        }.bind(this));
    }

    static _shareInstance(appId) {
        if (!TDRemoteAPI.sInstanceMap) {
            TDRemoteAPI.sInstanceMap = {};
        }
        if (TDRemoteAPI.sInstanceMap[appId] !== undefined) {
            return TDRemoteAPI.sInstanceMap[appId];
        }
        else if (TDRemoteAPI._defaultInstance !== undefined) {
            return TDRemoteAPI._defaultInstance;
        }
        else {
            return undefined;
        }
    }

    setCustomFetchParams(fetchParams, tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            RemoteTaskQueue.getInstance().addTask(function () {
                tempSetting.mergeCustomFetchParams(fetchParams);
            });
        }
    }

    setCustomBucketId(customBucketId, tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            RemoteTaskQueue.getInstance().addTask(function () {
                tempSetting.mergeCustomBucketId(customBucketId);
            });
        }
    }

    removeCustomFetchParams(key, tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            RemoteTaskQueue.getInstance().addTask(function () {
                tempSetting.removeCustomParams(key);
            });
        }
    }

    applyDefaultParams(defaultParams, tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            tempSetting.mergeDefaultParams(defaultParams);
        }
    }

    clearDefaultParams(tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            tempSetting.clearDefaultParams();
        }
    }

    async applyDefaultParamsWithJsonFile(path, tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            let dataStr = await PlatformAPI.readFile(path);
            tempSetting.mergeDefaultParams(JSON.parse(dataStr));
        }
    }

    addConfigFetchListener(listener, tempCode) {
        if (!_.isFunction(listener)) return;
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            tempSetting.addConfigFetchListener(listener);
        }
    }

    getAll(tempCode) {
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (tempSetting) {
            return tempSetting.getAll();
        }
        return undefined;
    }

    isFetchCurrent(accountSession, fetchCallback, tempSetting, requestId = 0) {
        let reason;
        if (accountSession !== this.accountSession || !accountSession.ready) {
            reason = 'account changed';
        } else if (requestId && requestId <= tempSetting.lastAppliedRequestId) {
            reason = 'newer config already applied';
        } else {
            return true;
        }
        if (fetchCallback) fetchCallback.notifyFailure(-1, reason);
        return false;
    }

    async waitForAccountNetwork(accountSession, start) {
        if (accountSession !== this.accountSession) return;
        let stopWaiting;
        const switched = new Promise(resolve => { stopWaiting = resolve; });
        accountSession.networkWaits.add(stopWaiting);
        try {
            return await Promise.race([start(), switched]);
        } finally {
            accountSession.networkWaits.delete(stopWaiting);
        }
    }

    async fetchWithTempCode(tempCode, retryCount, isNeedControl, account, distinct, fetchCallback) {
        const accountSession = this.accountSession;
        if (!this.isFetchCurrent(accountSession, fetchCallback)) return;
        let tempSetting = this.mAppSetting.getTemplateSetting(tempCode);
        if (!tempSetting) {
            if (fetchCallback) {
                fetchCallback.notifyFailure(-1, 'template not found');
            }
            return;
        }
        if (isNeedControl && tempSetting.isRequestControl()) {
            if (fetchCallback) {
                fetchCallback.notifyFailure(-1, 'request is controlled');
            }
            return;
        }
        let postJson = this.obtainPostParams(tempSetting, {
            accountId: account || this.mAppSetting.getAccountId(),
            distinctId: distinct || this.mAppSetting.getDistinctId(),
            clientUserId: this.mAppSetting.getClientUserId(),
            userId: await this.mAppSetting.getLocalUserId()
        });
        await this.fetchAsync(tempSetting, retryCount, postJson, isNeedControl, fetchCallback, accountSession);
    }

    async fetchAsync(tempSetting, retryCount, postJson, isNeedControl, fetchCallback, accountSession, retryRequestId) {
        let isNetConnect = await this.waitForAccountNetwork(accountSession, () => PlatformAPI.isNetWorkConnect());
        if (!this.isFetchCurrent(accountSession, fetchCallback, tempSetting, retryRequestId)) return;
        if (!isNetConnect) {
            this.tempNetStatusList.push(tempSetting.getConfigTempCode());
            if (fetchCallback) {
                fetchCallback.notifyFailure(Config.NETWORK_TIMEOUT, 'network unavailable');
            }
            return;
        }
        tempSetting.addRequestCount();
        if (isNeedControl && tempSetting.isRequestControl()) {
            if (fetchCallback) {
                fetchCallback.notifyFailure(-1, 'request is controlled');
            }
            return;
        }
        const requestId = retryRequestId || ++tempSetting.lastIssuedRequestId;
        let timeStamp = AnalyticUtil.getCurrentTimeStamp();
        let sign = _.sign(timeStamp, JSON.stringify(postJson));
        logger.info1('fetch config start with appId = ' + this.mAppSetting.getAppId() + ' template = ' + tempSetting.getConfigTempCode() + ' params = ', postJson);
        let res = await this.waitForAccountNetwork(accountSession, () => PlatformAPI.request({
            url: tempSetting.getServerUrl(),
            header: {
                'Content-Type': 'application/json',
                'device_id': postJson['request_params']['#device_id'],
                'template_code': postJson['template_code'],
                'appid': this.mAppSetting.getAppId(),
                'timestamp': timeStamp + '',
                'sign': sign
            },
            method: 'POST',
            data: postJson
        }));
        if (!this.isFetchCurrent(accountSession, fetchCallback, tempSetting, requestId)) return;
        let response = _.parseResponse(res);
        if (response.code === 0) {
            logger.info1('get remote config success = ', response.data);
            await this.updateAccountState(async () => {
                if (!this.isFetchCurrent(accountSession, fetchCallback, tempSetting, requestId)) return;
                // Record the request order before updating either cache.
                tempSetting.lastAppliedRequestId = requestId;
                await this.mAppSetting.updateAppConfigs(response.data);
                if (!this.isFetchCurrent(accountSession, fetchCallback)) return;
                await tempSetting.updateRemoteConfigs(response, () => accountSession === this.accountSession);
                if (this.isFetchCurrent(accountSession, fetchCallback) && fetchCallback) {
                    fetchCallback.notifySuccess();
                }
            });
        } else {
            logger.info('get remote config fail with code = ' + response.code + ' msg = ' + response.msg);
            if (response.code < 0 && response.code > -100) {
                //错误最终态
                tempSetting.uploadDebugEvent(response.code);
                //从定时任务中移除
                RemoteTimerTask.getInstance().removeSystemErrorTask(this.mAppSetting.getAppId(), tempSetting.getConfigTempCode());
                if (fetchCallback) {
                    fetchCallback.notifyFailureFromResponse(response);
                }
            } else if ((response.code <= -100 && response.code >= -200) || response.code === -201) {
                retryCount--;
                if (retryCount > 0) {
                    logger.info('retry fetch after 3 seconds');
                    await this.waitForAccountNetwork(accountSession, () => this.setTimeoutAsync(3000));
                    if (!this.isFetchCurrent(accountSession, fetchCallback, tempSetting, requestId)) return;
                    await this.fetchAsync(tempSetting, retryCount, postJson, isNeedControl, fetchCallback, accountSession, requestId);
                } else if (fetchCallback) {
                    fetchCallback.notifyFailureFromResponse(response);
                }
            } else if (response.code === -202 || response.code === -203) {
                //降级处理
                tempSetting.downGradeMode();
                if (fetchCallback) {
                    fetchCallback.notifyFailureFromResponse(response);
                }
            } else if ((response.code >= 500 && response.code < 600) || response.code === Config.NETWORK_TIMEOUT) {
                //500-600 请求超时暂时不处理 轮循请求
            } else if (response.code === Config.SIGN_ILLEGAL) {
                //签名校验失败
                AnalyticUtil.trackRiskEvent(this.mAppSetting.getAppId());
                if (fetchCallback) {
                    fetchCallback.notifyFailureFromResponse(response);
                }
            } else {
                RemoteTimerTask.getInstance().removeSystemErrorTask(this.mAppSetting.getAppId(), tempSetting.getConfigTempCode());
                if (fetchCallback) {
                    fetchCallback.notifyFailureFromResponse(response);
                }
            }
        }
    }

    async setTimeoutAsync(interval) {
        return new Promise((resolve, _reject) => {
            setTimeout(function () {
                resolve(true);
            }, interval);
        });
    }

    updateAccountState(update) {
        // Order local account changes and config writes while requests remain independent.
        const pending = this.accountStateUpdate.then(update);
        this.accountStateUpdate = pending.catch(() => {});
        return pending;
    }

    obtainPostParams(tempSetting, userInfo) {
        let postJson = {};
        postJson['appid'] = this.mAppSetting.getAppId();
        let localUserId = userInfo.userId;
        if (localUserId) {
            postJson['local_user_id'] = localUserId;
        }
        postJson['template_code'] = tempSetting.getTempCode();
        postJson['last_fetch_time'] = (tempSetting.templateInfo && tempSetting.templateInfo.lastFetchStamp) ? tempSetting.templateInfo.lastFetchStamp + '' : '0';
        let requestPramas = {
            '#account_id': userInfo.accountId,
            '#distinct_id': userInfo.distinctId,
            '#client_user_id': userInfo.clientUserId,
            '#device_id': AnalyticUtil.getDeviceId(),
            '#lib': PlatformAPI.getLibName(),
            'sdk_version_detail': {
                'tdAnalytics': AnalyticUtil.getAnalyticSDKVersion(),
                'tdRemoteConfig': Config.LIB_VERSION,
                'tdStrategy': AnalyticUtil.getStrategySDKVersion()
            }
        };
        let customBucketId = tempSetting.getCustomBucketId();
        if (_.isObject(customBucketId) && Object.keys(customBucketId).length > 0) {
            requestPramas['#custom_bucketid'] = customBucketId;
        }
        _.extend(requestPramas, TDRemoteAPI.systemInfos);
        _.extend(requestPramas, tempSetting.getCustomParams());
        postJson['request_params'] = requestPramas;
        return postJson;
    }

    onTimerTaskCallBack(code, obj) {
        RemoteTaskQueue.getInstance().addTask(async function () {
            if (code === 0 || code === 1) {
                let list = [];
                if (code === 0) {
                    list = RemoteTimerTask.getInstance().normalTasks;
                } else if (code === 1) {
                    list = RemoteTimerTask.getInstance().debugTasks;
                }
                for (let i = 0; i < list.length; i++) {
                    let appId = list[i].appId;
                    let tempCode = list[i].tempCode;
                    if (appId === this.mAppSetting.getAppId()) {
                        let templateSetting = this.mAppSetting.getTemplateSetting(tempCode);
                        if (!templateSetting) continue;
                        let isExpired = templateSetting.isExpired();
                        if (isExpired) {
                            templateSetting.notifyConfigChanged();
                        }
                        if (isExpired || list[i].isDebug) {
                            await this.fetchWithTempCode(tempCode, 1, false);
                        }
                    }
                }
            } else if (code === 2) {
                if (obj.appId === this.mAppSetting.getAppId()) {
                    await this.fetchWithTempCode(obj.tempCode, 1, true);
                }
            } else if (code === 3) {
                let list = RemoteTimerTask.getInstance().normalTasks;
                for (let i = 0; i < list.length; i++) {
                    let appId = list[i].appId;
                    let tempCode = list[i].tempCode;
                    if (appId === this.mAppSetting.getAppId()) {
                        let templateSetting = this.mAppSetting.getTemplateSetting(tempCode);
                        if (!templateSetting) continue;
                        if (templateSetting.isFetchExpired()) {
                            await this.fetchWithTempCode(tempCode, 1, true);
                        }
                    }
                }
            }
        }.bind(this));
    }

    async doAnalyticsObserver(type, obj) {
        const appId = this.mAppSetting.getAppId();
        if (type !== 'onAccountChanged' || SystemConfig.getInstance().isRCCStop(appId)) return;
        const accountId = obj.accountId || '';
        const distinctId = obj.distinctId;
        const previous = this.accountSession;
        if (accountId !== previous.accountId || (!accountId && distinctId !== previous.distinctId)) {
            // Replace the session even when the user switches back to a previous account.
            this.accountSession = { accountId, distinctId, ready: false, networkWaits: new Set() };
            previous.networkWaits.forEach(stopWaiting => stopWaiting());
        }
        const accountSession = this.accountSession;
        const clientUserId = await this.mAppSetting.getClientUserIdAsync(accountId, distinctId);
        RemoteTaskQueue.getInstance().addTask(() => this.updateAccountState(async () => {
            if (accountSession !== this.accountSession) return;
            const changeInfo = await this.mAppSetting.doChangeAccount(accountId, clientUserId);
            if (accountSession !== this.accountSession || (accountSession.ready && !changeInfo.isChangeAccount)) return;
            logger.info('change account success with accountId = ' + accountId + ' , distinctId = ' + distinctId);
            const settings = this.mAppSetting.templateSettings;
            const templateCodes = Object.keys(settings);
            // A previous account can have cached config without a local user record.
            if (!accountSession.ready || !changeInfo.isFirstChange) {
                await Promise.all(templateCodes.map(code => settings[code].clearOldConfig()));
            }
            if (accountSession !== this.accountSession) return;
            accountSession.ready = true;
            for (const templateCode of templateCodes) {
                if (accountSession !== this.accountSession) break;
                settings[templateCode].notifyConfigChanged(clientUserId);
                RemoteTimerTask.getInstance().removeDelayTemplateMessage(appId, templateCode);
                this.fetchWithTempCode(templateCode, 1, true, accountId, distinctId);
            }
        }));
    }

    doNetWorkChanged(res) {
        if (res && res.isConnected) {
            RemoteTaskQueue.getInstance().addTask(async function () {
                for (let i = 0; i < this.tempNetStatusList.length; i++) {
                    await this.fetchWithTempCode(self.tempNetStatusList[i], 1, false);
                }
                this.tempNetStatusList = [];
            }.bind(this));
        }
    }
}
