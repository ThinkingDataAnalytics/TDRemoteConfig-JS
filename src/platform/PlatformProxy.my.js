import '../regenerator-runtime/runtime';
import {
    _
} from '../utils';
import { Config } from '../Config.js';
export default class PlatformProxy {

    constructor(api, mp) {
        this.api = api;
        this.mp = mp;
    }

    static createInstance() {
        return this._createInstance('R_CURRENT_PLATFORM');
    }

    /* eslint-disable */
    static _createInstance(option) {
        switch (option) {
            case 'ali_mp':
                return new PlatformProxy(my, true);
            case 'ali_mg':
                return new PlatformProxy(my, false);
        }
    }
    /* eslint-enable */

    initPageLifeCycle(callback) {
        if (this.mp) {
            this.api.onAppShow(() => {
                callback();
            });
            this.api.onAppHide(() => {
                callback();
            });
        } else {
            this.api.onShow(() => {
                callback();
            });
            this.api.onHide(() => {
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
                        if (res.success) {
                            resolve(res.data);
                        } else {
                            resolve(undefined);
                        }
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
            return this.api.getStorageSync({
                key: name
            });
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
                    headers: options.header,
                    method: options.method,
                    timeout: 30000,
                    success(res) {
                        const status = res.statusCode === undefined ? res.status : res.statusCode;
                        if (status === 200) {
                            resolve({
                                data: res.data,
                                header: res.headers
                            });
                        } else {
                            resolve({
                                data: {
                                    code: status,
                                    msg: ''
                                },
                                header: {}
                            });
                        }
                    },
                    fail(error) {
                        const message = error.errMsg || error.errorMessage || '';
                        var res = {
                            data: {
                                code: -10001,
                                msg: message
                            },
                            header: {}
                        };
                        if (message.includes('timeout')) {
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
                    var systemInfos = {
                        '#device_model': res.model,
                        '#os': res.platform,
                        '#os_version': res.system,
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
                        resolve(res.networkAvailable);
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
        if (this.mp) {
            return 'MP';
        } else {
            return 'MG';
        }
    }

    /* eslint-disable */
    getAnalyticGlobalData() {
        if (this.mp) {
            return global.tdanalytics2024;
        } else {
            return this.api.tdanalytics2024 || globalThis.tdanalytics2024;
        }
    }

    getStrategyGlobalData(){
        if (this.mp) {
            return global.tdstrategy2024;
        } else {
            return globalThis.tdstrategy2024;
        }
    }

    setGlobalData(data) {
        if (this.mp) {
            global.tdremoteconfig2024 = data;
        } else {
            globalThis.tdremoteconfig2024 = data;
        }
    }
    /* eslint-enable */

}
