import PlatformAPI from '../PlatformAPI';

const TASK_INTERVAL_NORMAL = 30000;
const TASK_INTERVAL_DEBUG = 5000;
const TASK_CONTROL_DELAY = 60000;
export default class RemoteTimerTask {

    constructor() {
        this.normalTasks = [];
        this.debugTasks = [];
        this.callbackList = [];
        this.controlTimerList = {};
        this.hasRegisterLifeCycle = false;
    }

    static getInstance() {
        if (!RemoteTimerTask.instance) {
            RemoteTimerTask.instance = new RemoteTimerTask();
        }
        return RemoteTimerTask.instance;
    }

    addTimerTaskCallBack(callback) {
        this.callbackList.push(callback);
    }

    registerPageLifeCycle() {
        var self = this;
        if (!this.hasRegisterLifeCycle) {
            PlatformAPI.initPageLifeCycle(() => {
                self.callTimerTask(3);
            });
            this.hasRegisterLifeCycle = true;
        }
    }

    addNewConfigs(config) {
        if (config.debugMode === 'debug' || config.debugMode === 'debugOnly') {
            if (!this.isTaskExist(this.debugTasks, config.appId, config.templateCode)) {
                this.debugTasks.push({
                    appId: config.appId,
                    tempCode: config.templateCode,
                    isDebug: true
                });
                this.startDebugTimerTask();
            }
        } else {
            if (!this.isTaskExist(this.normalTasks, config.appId, config.templateCode)) {
                this.normalTasks.push({
                    appId: config.appId,
                    tempCode: config.templateCode,
                    isDebug: false
                });
                this.startNormalTimerTask();
            }
        }
    }

    startNormalTimerTask() {
        var self = this;
        clearTimeout(this.normalTimer);
        this.normalTimer = setTimeout(function () {
            self.callTimerTask(0);
            self.startNormalTimerTask();
        }, TASK_INTERVAL_NORMAL);
    }

    callTimerTask(code, obj) {
        for (let i = 0; i < this.callbackList.length; i++) {
            this.callbackList[i](code, obj);
        }
    }

    startDebugTimerTask() {
        var self = this;
        clearTimeout(this.debuglTimer);
        this.debuglTimer = setTimeout(function () {
            self.callTimerTask(1);
            self.startDebugTimerTask();
        }, TASK_INTERVAL_DEBUG);
    }

    isTaskExist(list, appId, tempCode) {
        for (let i = 0; i < list.length; i++) {
            if (list[i].appId === appId && list[i].tempCode === tempCode) {
                return true;
            }
        }
        return false;
    }

    removeSystemErrorTask(appId, tempCode) {
        this.debugTasks = this.debugTasks.filter(item => {
            return item.appId !== appId && item.tempCode !== tempCode;
        });
        this.normalTasks = this.normalTasks.filter(item => {
            return item.appId !== appId && item.tempCode !== tempCode;
        });
        if (this.debugTasks.length === 0) {
            clearTimeout(this.debuglTimer);
        }
        if (this.normalTasks.length === 0) {
            clearTimeout(this.normalTimer);
        }
    }

    sendFetchControlDelayTask(appId, tempCode) {
        var self = this;
        this.controlTimerList[appId + tempCode] = setTimeout(function () {
            self.callTimerTask(2, {
                appId: appId,
                tempCode: tempCode
            });
        }, TASK_CONTROL_DELAY);
    }

    removeDelayTemplateMessage(appId, tempCode) {
        let timer = this.controlTimerList[appId + tempCode];
        clearTimeout(timer);
        this.controlTimerList[appId + tempCode] = undefined;
    }

    debugTaskToNormal(appId, tempCode) {
        this.debugTasks = this.debugTasks.filter(item => {
            return item.appId !== appId && item.tempCode !== tempCode;
        });
        if (this.debugTasks.length === 0) {
            clearTimeout(this.debuglTimer);
        }
        this.normalTasks.push({
            appId: appId,
            tempCode: tempCode,
            isDebug: false
        });
        this.startNormalTimerTask();
    }

}
