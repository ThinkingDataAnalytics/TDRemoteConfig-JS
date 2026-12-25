import RemoteTaskQueue from '../task/RemoteTaskQueue';
import { Config } from '../Config.js';
import { _ } from '../utils';

export default class TDFetchTask {

    constructor(api, tempCode) {
        this.api = api;
        this.tempCode = tempCode;
        this.successListener = null;
        this.failureListener = null;
        this.pendingSuccess = false;
        this.pendingFailure = null;
        if (api) {
            const self = this;
            queueMicrotask(function () {
                RemoteTaskQueue.getInstance().addTask(async function () {
                    await api.fetchWithTempCode(self.tempCode, 1, true, null, null, self);
                });
            });
        } else if (api !== null) {
            this.notifyFailure(-2, 'sdk not initialized');
        }
    }

    addOnSuccessListener(listener) {
        if (_.isFunction(listener)) {
            this.successListener = listener;
            if (this.pendingSuccess) {
                this.pendingSuccess = false;
                this.successListener();
            }
        }
        return this;
    }

    addOnFailureListener(listener) {
        if (_.isFunction(listener)) {
            this.failureListener = listener;
            if (this.pendingFailure) {
                const pending = this.pendingFailure;
                this.pendingFailure = null;
                this.failureListener(pending.code, pending.msg);
            }
        }
        return this;
    }

    notifySuccess() {
        if (this.successListener) {
            this.successListener();
        } else {
            this.pendingSuccess = true;
        }
    }

    notifyFailure(code, msg) {
        const message = msg || '';
        if (this.failureListener) {
            this.failureListener(code, message);
        } else {
            this.pendingFailure = { code: code, msg: message };
        }
    }

    notifyFailureFromResponse(response) {
        if (!response) {
            this.notifyFailure(Config.NETWORK_TIMEOUT, 'network error');
            return;
        }
        this.notifyFailure(response.code, response.msg || '');
    }

}
