import PlatformProxy from 'R_PLATFORM_PROXY';

export default class PlatformAPI {

    static _getCurrentPlatform() {
        return this.currentPlatform || (this.currentPlatform = PlatformProxy.createInstance());
    }

    static initPageLifeCycle(callback) {
        return this._getCurrentPlatform().initPageLifeCycle(callback);
    }

    static setStorage(name, value, encrypt) {
        return this._getCurrentPlatform().setStorage(name, value, encrypt);
    }

    static getStorage(name, encrypt) {
        return this._getCurrentPlatform().getStorage(name, encrypt);
    }

    static readFile(path) {
        return this._getCurrentPlatform().readFile(path);
    }

    static getStorageSync(name) {
        return this._getCurrentPlatform().getStorageSync(name);
    }

    static request(options) {
        return this._getCurrentPlatform().request(options);
    }

    static getSystemInfo() {
        return this._getCurrentPlatform().getSystemInfo();
    }

    static isNetWorkConnect() {
        return this._getCurrentPlatform().isNetWorkConnect();
    }

    static onNetworkStatusChange(listener) {
        return this._getCurrentPlatform().onNetworkStatusChange(listener);
    }

    static getAnalyticGlobalData() {
        return this._getCurrentPlatform().getAnalyticGlobalData();
    }

    static getStrategyGlobalData() {
        return this._getCurrentPlatform().getStrategyGlobalData();
    }

    static setGlobalData(data) {
        // 仅 Web 入口复用已注册的同版本 SDK，避免不同模块格式各自初始化。
        if (PlatformProxy.getRegisteredSDK) {
            const registered = PlatformProxy.getRegisteredSDK(data.getSDKVersion());
            if (registered) return registered;
        }
        this._getCurrentPlatform().setGlobalData(data);
        return data;
    }

    static getLibName() {
        this._getCurrentPlatform().getLibName();
    }

}
