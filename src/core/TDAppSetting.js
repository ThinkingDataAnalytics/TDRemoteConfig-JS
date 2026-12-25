import ClientUserManager from '../user/ClientUserManager.js';
import TDTemplateSetting from './TDTemplateSetting';
import {
    _,
    logger
} from '../utils';
import { Config } from '../Config.js';
import PlatformAPI from '../PlatformAPI.js';
import SystemConfig from '../task/SystemConfig.js';
import '../regenerator-runtime/runtime';
import AnalyticUtil from '../task/AnalyticUtil.js';
export default class TDAppSetting {

    constructor(config) {
        this.appId = config.appId;
        this.templateSettings = {};
        this.tUsers = this.appId + '_users';
        this.localUserKey = this.appId + '_localUser';
        this.addTemplateCode(config);
    }

    async initAsync(tempCode) {
        ClientUserManager.getInstance(this.appId).loadClientUserId();
        const accountId = this.getAccountId() || '';
        this.clientUserId = await this.getClientUserIdAsync(accountId, this.getDistinctId());
        this.accountId = accountId;
        let template = this.getTemplateSetting(tempCode);
        if (template) {
            await template.initTemplateAsync();
        }
        await this.checkLocalUserId();
    }

    getTemplateSetting(tempCode) {
        if (SystemConfig.getInstance().isRCCStop(this.appId)) return undefined;
        if (_.isStrEmpty(tempCode)) {
            return this.templateSettings[Config.TEMPLATE_DEFAULT];
        }
        return this.templateSettings[tempCode];
    }

    addTemplateCode(config) {
        if (this.templateSettings[config.templateCode]) {
            return false;
        }
        let templateSetting = new TDTemplateSetting(config, this);
        this.templateSettings[config.templateCode] = templateSetting;
        return true;
    }

    getAppId() {
        return this.appId;
    }

    getAccountId() {
        return AnalyticUtil.getAccountId(this.appId);
    }

    getDistinctId() {
        return AnalyticUtil.getDistinctId(this.appId);
    }

    getClientUserId() {
        return this.clientUserId;
    }

    async getClientUserIdAsync(accountId, distinctId) {
        return new Promise((resolve, _reject) => {
            ClientUserManager.getInstance(this.appId).getClientUserId(accountId, distinctId, function (cuid) {
                resolve(cuid);
            });
        });
    }

    async checkLocalUserId() {
        const lastLocalUser = await PlatformAPI.getStorage(this.localUserKey);
        if (lastLocalUser && (lastLocalUser.lastClientUserId !== this.clientUserId ||
            (lastLocalUser.lastAccountId || '') !== this.accountId)) {
            await PlatformAPI.setStorage(this.localUserKey, {});
        }
    }

    async updateAppConfigs(data) {
        if (!data) return;
        var userId = data.localUserId;
        if (userId && userId > 0) {
            var templateInfo = data.templateInfo;
            if (!templateInfo) return;
            var userIdPeriod = templateInfo.userIdPeriod;
            if (!userIdPeriod || userIdPeriod < 0) {
                userIdPeriod = Config.USER_ID_EXPIRED_TIME;
            }
            var expiredTime = AnalyticUtil.getCurrentTimeStamp() / 1000 + userIdPeriod;
            var localUser = {
                localUserId: userId,
                userIdExpiredTime: expiredTime,
                lastClientUserId: this.clientUserId,
                lastAccountId: this.accountId
            };
            await PlatformAPI.setStorage(this.localUserKey, localUser);
        }
    }

    async getLocalUserId() {
        let localUser = await PlatformAPI.getStorage(this.localUserKey);
        if (!localUser) return '';
        if (localUser.userIdExpiredTime === -1) return '';
        if (AnalyticUtil.getCurrentTimeStamp() / 1000 > localUser.userIdExpiredTime) {
            logger.info('local userId has expired and has been cleared');
            return '';
        }
        return localUser.localUserId;
    }

    async doChangeAccount(accountId, clientUserId) {
        const isFirstChange = !this.clientUserId;
        const isChangeAccount = this.clientUserId !== clientUserId || this.accountId !== accountId;
        if (isChangeAccount) {
            this.accountId = accountId;
            this.clientUserId = clientUserId;
            await PlatformAPI.setStorage(this.localUserKey, {
                lastAccountId: accountId,
                lastClientUserId: clientUserId,
                localUserId: '',
                userIdExpiredTime: -1
            });
        }
        return { isFirstChange, isChangeAccount };
    }

}
