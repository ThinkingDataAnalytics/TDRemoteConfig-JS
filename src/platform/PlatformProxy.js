/* global wx */
import '../regenerator-runtime/runtime';
import {
    _
} from '../utils';
import { Config } from '../Config.js';
export default class PlatformProxy {

    constructor(api, p) {
        this.api = api;
        this.platform = p;
    }

    static createInstance() {
        return this._createInstance('R_CURRENT_PLATFORM');
    }

    /* eslint-disable */
    static _createInstance(option) {
        switch (option) {
            case 'wechat_mp':
                return new PlatformProxy(wx, 'wechat_mp');
            case 'wechat_mg':
                return new PlatformProxy(wx, 'wechat_mg');
            case 'tt_mg':
                return new PlatformProxy(tt, 'tt_mg');
            case 'tt_mp':
                return new PlatformProxy(tt, 'tt_mp');
            case 'ks_mg':
                return new PlatformProxy(ks, 'ks_mg');
            case 'ks_mp':
                return new PlatformProxy(ks, 'ks_mp');
        }
    }
    /* eslint-enable */
    initPageLifeCycle(callback) {
        if (this.platform === 'wechat_mg' || this.platform === 'tt_mg' || this.platform === 'ks_mg') {
            this.api.onShow(() => {
                callback();
            });
            this.api.onHide(() => {
                callback();
            });
        } else if (this.platform === 'wechat_mp' || this.platform === 'tt_mp' || this.platform === 'ks_mp') {
            this.api.onAppShow(() => {
                callback();
            });
            this.api.onAppHide(() => {
                callback();
            });
        }
    }

    setStorage(name, value, _encrypt) {
        return new Promise((resolve, _reject) => {
            try {
                this.api.setStorage({
                    key: name,
                    data: value,
                    // encrypt: encrypt,
                    success() {
                        resolve(true);
                    },
                    fail() {
                        resolve(false);
                    }
                });
            } catch (e) {
                resolve(false);
            }
        });
    }

    getStorage(name, _encrypt) {
        return new Promise((resolve, _reject) => {
            try {
                this.api.getStorage({
                    key: name,
                    // encrypt: encrypt,
                    success(res) {
                        resolve(res.data);
                    },
                    fail() {
                        resolve(undefined);
                    }
                });
            } catch (e) {
                resolve(undefined);
            }
        });
    }

    readFile(path) {
        return new Promise((resolve, _reject) => {
            try {
                const fs = this.api.getFileSystemManager();
                fs.readFile({
                    filePath: path,
                    encoding: 'utf8',
                    success(res) {
                        resolve(res.data);
                    },
                    fail() {
                        resolve(undefined);
                    }
                });
            } catch (e) {
                resolve(undefined);
            }
        });
    }

    getStorageSync(name) {
        try {
            return this.api.getStorageSync(name);
        } catch (e) {
            return undefined;
        }
    }

    request(options) {
        return new Promise((resolve, _reject) => {
            try {
                this.api.request({
                    url: options.url,
                    data: options.data,
                    header: options.header,
                    method: options.method,
                    timeout: 30000,
                    success(res) {
                        if (res.statusCode === 200) {
                            resolve(res);
                        } else {
                            resolve({
                                data: {
                                    code: res.statusCode,
                                    msg: ''
                                },
                                header: {}
                            });
                        }
                    },
                    fail(error) {
                        var res = {
                            data: {
                                code: -10001,
                                msg: error.errMsg
                            },
                            header: {}
                        };
                        if (error.errMsg.includes('timeout')) {
                            res.data.code = Config.NETWORK_TIMEOUT;
                        }
                        resolve(res);
                    }
                });
            } catch (e) {
                resolve({
                    data: {
                        code: -10003,
                        msg: 'error'
                    },
                    header: {}
                });
            }
        });
    }

    getSystemInfo() {
        return new Promise((resolve, _reject) => {
            this.api.getSystemInfo({
                success(res) {
                    let osInfo = res.system ? res.system.replace(/\s+/g, ' ').split(' ') : [];
                    var systemInfos = {
                        '#manufacturer': res.brand,
                        '#device_model': res.model,
                        '#os': osInfo[0],
                        '#os_version': osInfo[1],
                        '#screen_width': Number(res.screenWidth),
                        '#screen_height': Number(res.screenHeight),
                        '#system_language': res.language
                    };
                    resolve(systemInfos);
                },
                fail() {
                    resolve({});
                }
            });
        });
    }

    isNetWorkConnect() {
        return new Promise((resolve, _reject) => {
            try {
                this.api.getNetworkType({
                    success(res) {
                        resolve(res.networkType !== 'none');
                    },
                    fail() {
                        resolve(false);
                    }
                });
            } catch (e) {
                resolve(false);
            }
        });
    }

    onNetworkStatusChange(listener) {
        if (_.isFunction(this.api.onNetworkStatusChange)) {
            this.api.onNetworkStatusChange(listener);
        } else {
            listener({
                isConnected: false,
                networkType: 'none'
            });
        }
    }

    getLibName() {
        if (this.platform.includes('mp')) {
            return 'MP';
        } else {
            return 'MG';
        }
    }

    /* eslint-disable */
    getAnalyticGlobalData() {
        if (this.platform === 'wechat_mg') {
            if (GameGlobal) {
                return GameGlobal.tdanalytics2024;
            }
        } else if (this.platform === 'ali_mp') {
            return global.tdanalytics2024;
        } else if (this.platform === 'tt_mp' || this.platform === 'ks_mp') {
            return this.api.tdanalytics2024
        } else {
            return globalThis.tdanalytics2024;
        }
    }

    getStrategyGlobalData(){
        if (this.platform === 'wechat_mg') {
            if (GameGlobal) {
                return GameGlobal.tdstrategy2024;
            }
        } else if (this.platform === 'ali_mp') {
            return global.tdstrategy2024;
        } else if (this.platform === 'tt_mp' || this.platform === 'ks_mp') {
            return this.api.tdstrategy2024;
        } else {
            return globalThis.tdstrategy2024;
        }
    }

    setGlobalData(data) {
        if (this.platform === 'wechat_mg') {
            if (GameGlobal) {
                GameGlobal.tdremoteconfig2024 = data;
            }
        } else if (this.platform === 'ali_mp') {
            global.tdremoteconfig2024 = data;
        } else if (this.platform === 'tt_mp' || this.platform === 'ks_mp') {
            this.api.tdremoteconfig2024 = data;
        } else {
            globalThis.tdremoteconfig2024 = data;
        }
    }
    /* eslint-enable */

}
