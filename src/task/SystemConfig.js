import { Config } from '../Config';
import PlatformAPI from '../PlatformAPI';
import {
    _,
    logger
} from '../utils';
const TD_SYSTEM_CONFIG = 'td_system_config';
const RCC_CLIENT = 'rcc_client';
export default class SystemConfig {

    constructor() {
        this.loadFlags = {};
        this.systemConfigs = [];
    }

    static getInstance() {
        if (!SystemConfig.instance) {
            SystemConfig.instance = new SystemConfig();
        }
        return SystemConfig.instance;
    }

    async loadLocalConfig(config) {
        if (this.isFindAppIdConfig(config.appId)) return;
        var configList = await PlatformAPI.getStorage(TD_SYSTEM_CONFIG);
        if (!this.loadFlags[config.appId]) {
            if (_.isArray(configList)) {
                for (let i = 0; i < configList.length; i++) {
                    var conf = configList[i];
                    if (conf.appId === config.appId && conf.plat === RCC_CLIENT) {
                        this.systemConfigs.push(conf);
                    }
                }
            }
            this.loadFlags[config.appId] = true;
        }
        this.fetchRemoteSystemConfig(config.appId, config.serverUrl);
    }

    async fetchRemoteSystemConfig(appId, serverUrl) {
        var res = await PlatformAPI.request({
            url: serverUrl + '/v1/remote-config/config?appid=' + appId,
            method: 'GET'
        });
        var data = res.data;
        if (!data) return;
        logger.info1('Get system config success : ', data);
        var configList = await PlatformAPI.getStorage(TD_SYSTEM_CONFIG);
        if (!_.isArray(configList)) {
            configList = [];
        }
        this.systemConfigs = this.systemConfigs.filter(item => {
            return item.appId !== appId;
        });
        configList = configList.filter(item => {
            return item.appId !== appId;
        });
        _.each(data, (value, key) => {
            var conf = {
                appId: appId,
                plat: key,
                disabled: value['disabled'],
                disabledVersionList: value['disabled_version_list']
            };
            if (key === RCC_CLIENT) {
                this.systemConfigs.push(conf);
            }
            configList.push(conf);
        });
        await PlatformAPI.setStorage(TD_SYSTEM_CONFIG, configList);
    }

    isFindAppIdConfig(appId) {
        for (let i = 0; i < this.systemConfigs.length; i++) {
            if (this.systemConfigs[i].appId === appId) {
                return true;
            }
        }
        return false;
    }

    isRCCStop(appId) {
        if (!this.loadFlags[appId]) {
            var configList = PlatformAPI.getStorageSync(TD_SYSTEM_CONFIG);
            if (_.isArray(configList)) {
                for (let i = 0; i < configList.length; i++) {
                    var con = configList[i];
                    if (con.appId === appId && con.plat === RCC_CLIENT) {
                        this.systemConfigs.push(con);
                    }
                }
            }
            if (this.systemConfigs.length > 0) {
                this.loadFlags[appId] = true;
            }
        }
        for (let i = 0; i < this.systemConfigs.length; i++) {
            var conf = this.systemConfigs[i];
            if (conf.appId === appId) {
                if (conf.disabled) return true;
                for (let j = 0; j < conf.disabledVersionList.length; j++) {
                    if (conf.disabledVersionList[i] === Config.LIB_VERSION) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

}
