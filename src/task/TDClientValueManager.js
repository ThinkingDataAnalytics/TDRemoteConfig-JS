import PlatformAPI from '../PlatformAPI';
import { _ } from '../utils.js';
import RemoteTaskQueue from './RemoteTaskQueue.js';
const TABLE_NAME_REMOTE_INFO = 't_remoteconfig_info';
const KEY_CLIENT_VALUE = 'client_value';
const TDClientValueManager = {

    addClientParams: async function (params) {
        if (!params) return;
        RemoteTaskQueue.getInstance().addTask(async function () {
            await this.loadLocalClientParams();
            _.extend(this.mClientValueParams, params);
            await PlatformAPI.setStorage(TABLE_NAME_REMOTE_INFO, {
                [KEY_CLIENT_VALUE]: this.mClientValueParams
            });
        }.bind(this));
    },

    removeClientParam: async function (key) {
        if (key === undefined) return;
        RemoteTaskQueue.getInstance().addTask(async function () {
            await this.loadLocalClientParams();
            delete this.mClientValueParams[key];
            await PlatformAPI.setStorage(TABLE_NAME_REMOTE_INFO, {
                [KEY_CLIENT_VALUE]: this.mClientValueParams
            });
        }.bind(this));
    },

    accumulateNum: function (key, num) {
        if (key === undefined || num === 0) return;
        RemoteTaskQueue.getInstance().addTask(async function () {
            await this.loadLocalClientParams();
            let p = this.mClientValueParams[key];
            if (_.isNumber(p)) {
                this.mClientValueParams[key] = p + num;
                await PlatformAPI.setStorage(TABLE_NAME_REMOTE_INFO, {
                    [KEY_CLIENT_VALUE]: this.mClientValueParams
                });
            }
        }.bind(this));
    },

    get: function (key) {
        if (key === undefined) return undefined;
        if (!this.mClientValueParams) {
            let strategyInfo = PlatformAPI.getStorageSync(TABLE_NAME_REMOTE_INFO);
            if (strategyInfo) {
                this.mClientValueParams = strategyInfo[KEY_CLIENT_VALUE];
            }
        }
        if (!this.mClientValueParams) {
            this.mClientValueParams = {};
        }
        return this.mClientValueParams[key];
    },

    getAllClientParams: function () {
        if (!this.mClientValueParams) {
            let strategyInfo = PlatformAPI.getStorageSync(TABLE_NAME_REMOTE_INFO);
            if (strategyInfo) {
                this.mClientValueParams = strategyInfo[KEY_CLIENT_VALUE];
            }
        }
        if (!this.mClientValueParams) {
            this.mClientValueParams = {};
        }
        return this.mClientValueParams;
    },

    loadLocalClientParams: async function () {
        if (!this.mClientValueParams) {
            let strategyInfo = await PlatformAPI.getStorage(TABLE_NAME_REMOTE_INFO);
            if (strategyInfo) {
                this.mClientValueParams = strategyInfo[KEY_CLIENT_VALUE];
            }
        }
        if (!this.mClientValueParams) {
            this.mClientValueParams = {};
        }
    }


};
export default TDClientValueManager;
