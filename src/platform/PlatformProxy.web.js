import '../regenerator-runtime/runtime';
import {
    _
} from '../utils';
const DB_NAME = 'thinkingdata';
const TABLE_NAME = 'data';
export default class PlatformProxy {

    constructor(api) {
        this.api = api;
    }

    openDb() {
        return new Promise((resolve, _reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onerror = function (_event) {
                resolve(undefined);
            };
            request.onsuccess = function (event) {
                resolve(event.target.result);
            };
            request.onupgradeneeded = function (event) {
                const db = event.target.result;
                const objectStore = db.createObjectStore(TABLE_NAME, { keyPath: 'id', autoIncrement: true });
                objectStore.createIndex('key', 'key', { unique: true });
            };
        });
    }

    /* eslint-disable */
    static createInstance() {
        return new PlatformProxy(window);
    }
    /* eslint-enable */

    static getRegisteredSDK(version) {
        const sdk = window.tdremoteconfig2024;
        if (sdk && typeof sdk.init === 'function' && typeof sdk.getSDKVersion === 'function' &&
            sdk.getSDKVersion() === version) {
            return sdk;
        }
    }

    initPageLifeCycle(callback) {
        if ('onvisibilitychange' in document) {
            _.addEvent(document, 'visibilitychange', function () {
                callback();
            });
        }
    }

    async setStorage(name, value, _encrypt) {
        if (!this.db) {
            this.db = await this.openDb();
        }
        return new Promise((resolve, _reject) => {
            const transaction = this.db.transaction(TABLE_NAME, 'readwrite');
            const store = transaction.objectStore(TABLE_NAME);
            const index = store.index('key');
            const request = index.get(name);
            request.onsuccess = function (event) {
                const result = event.target.result;
                if (result) {
                    result.value = value;
                    const updateRequest = store.put(result);
                    updateRequest.onsuccess = function () {
                        resolve(true);
                    };
                    updateRequest.onerror = function (_event) {
                        resolve(false);
                    };
                } else {
                    const addRequest = store.add({
                        key: name,
                        value: value
                    });
                    addRequest.onsuccess = function () {
                        resolve(true);
                    };
                    addRequest.onerror = function (_event) {
                        resolve(false);
                    };
                }
            };
            request.onerror = function (_event) {
                resolve(false);
            };
        });
    }

    async getStorage(name, _encrypt) {
        if (!this.db) {
            this.db = await this.openDb();
        }
        return new Promise((resolve, _reject) => {
            const transaction = this.db.transaction(TABLE_NAME, 'readonly');
            const store = transaction.objectStore(TABLE_NAME);
            const index = store.index('key');
            const request = index.get(name);
            request.onsuccess = function (event) {
                const result = event.target.result;
                if (result) {
                    resolve(result.value);
                } else {
                    resolve(undefined);
                }
            };
            request.onerror = function (_event) {
                resolve(undefined);
            };
        });
    }

    readFile(_path) {
        return '{}';
    }

    getStorageSync(_name) {
        return {};
    }

    request(options) {
        return new Promise((resolve, _reject) => {
            try {
                let xhr = null;
                if (window.XMLHttpRequest) {
                    xhr = new XMLHttpRequest();
                } else {
                    // eslint-disable-next-line no-undef
                    xhr = new ActiveXObject('Microsoft.XMLHTTP');
                }
                xhr.open(options.method, options.url, true);
                _.each(options.header, (value, key) => {
                    xhr.setRequestHeader(key, value);
                });
                xhr.onreadystatechange = function () {
                    if (xhr.readyState === XMLHttpRequest.DONE) {
                        if ((xhr.status >= 200 && xhr.status < 300) || xhr.status === 304) {
                            var allHeaders = xhr.getAllResponseHeaders();
                            var headersArray = allHeaders.trim().split(/[\r\n]+/);
                            var headerMap = {};
                            headersArray.forEach(function (line) {
                                var parts = line.split(': ');
                                var header = parts.shift();
                                var value = parts.join(': ');
                                headerMap[header] = value;
                            });
                            resolve({
                                data: JSON.parse(xhr.response),
                                header: headerMap
                            });
                        }
                    }
                };
                if (options.data) {
                    xhr.send(JSON.stringify(options.data));
                } else {
                    xhr.send();
                }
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
        let ta = this.getAnalyticGlobalData();
        if (ta) {
            return ta.getPresetProperties().toEventPresetProperties();
        }
        return {};
    }

    isNetWorkConnect() {
        if (navigator) {
            return navigator.onLine;
        }
        return true;
    }

    onNetworkStatusChange(listener) {
        this.api.addEventListener('online', () => {
            listener({
                isConnected: true
            });
        });
        this.api.addEventListener('offline', () => {
            listener({
                isConnected: false
            });
        });
    }

    getLibName() {
        return 'WEB';
    }

    getAnalyticGlobalData() {
        return this.api.tdanalytics2024;
    }

    getStrategyGlobalData() {
        return this.api.tdstrategy2024;
    }

    setGlobalData(data) {
        this.api.tdremoteconfig2024 = data;
    }

}
