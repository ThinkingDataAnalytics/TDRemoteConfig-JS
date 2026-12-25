import PlatformAPI from '../PlatformAPI';
import {
    _
} from '../utils';
import '../regenerator-runtime/runtime';
import AccountTaskQueue from '../task/AccountTaskQueue';
export default class ClientUserManager {

    static getInstance(appId) {
        if (!ClientUserManager.instanceMaps) {
            ClientUserManager.instanceMaps = {};
        }
        if (!ClientUserManager.instanceMaps[appId]) {
            ClientUserManager.instanceMaps[appId] = new ClientUserManager(appId);
        }
        return ClientUserManager.instanceMaps[appId];
    }

    constructor(appId) {
        this.tUsers = appId + '_users';
    }

    loadClientUserId() {
        AccountTaskQueue.getInstance().addTask(async function () {
            let userList = await PlatformAPI.getStorage(this.tUsers, true);
            if (_.isArray(userList) && userList.length > 1000) {
                let deleteCount = userList.length - 900;
                userList.splice(0, deleteCount);
                await PlatformAPI.setStorage(this.tUsers, userList, true);
            }
        }.bind(this));
    }

    getClientUserId(accountId, distinctId, callback) {
        AccountTaskQueue.getInstance().addTask(async function () {
            let userList = await PlatformAPI.getStorage(this.tUsers, true);
            if (!_.isArray(userList)) {
                userList = [];
            }
            if (_.isStrEmpty(accountId)) {
                let user1 = this.findUserByDistinctId(userList, distinctId);
                if (user1) {
                    callback(user1.clientUserId);
                } else {
                    let clientUserId = _.UUID();
                    await this.createNewUser(userList, '', distinctId, clientUserId);
                    callback(clientUserId);
                }
            } else {
                let user = undefined;
                let userDis = undefined;
                for (let i = 0; i < userList.length; i++) {
                    if (userList[i].accountId === accountId) {
                        user = userList[i];
                    }
                    if (userList[i].distinctId === distinctId) {
                        userDis = userList[i];
                    }
                }
                if (!user) {
                    if (!userDis) {
                        var clientUserId1 = _.UUID();
                        await this.createNewUser(userList, accountId, distinctId, clientUserId1);
                        callback(clientUserId1);
                    } else {
                        if (_.isStrEmpty(userDis.accountId)) {
                            userDis.accountId = accountId;
                            await PlatformAPI.setStorage(this.tUsers, userList, true);
                            callback(userDis.clientUserId);
                        } else {
                            var clientUserId2 = _.UUID();
                            await this.createNewUser(userList, accountId, '', clientUserId2);
                            callback(clientUserId2);
                        }
                    }
                } else {
                    if (!userDis) {
                        if (_.isStrEmpty(user.distinctId)) {
                            user.distinctId = distinctId;
                            await PlatformAPI.setStorage(this.tUsers, userList, true);
                        } else {
                            await this.createNewUser(userList, user.accountId, distinctId, user.clientUserId);
                        }
                    }
                    callback(user.clientUserId);
                }
            }
        }.bind(this));
    }

    findUserByDistinctId(userList, distinctId) {
        for (let i = 0; i < userList.length; i++) {
            if (userList[i].distinctId === distinctId) {
                return userList[i];
            }
        }
        return undefined;
    }

    findUserByAccountId(userList, accountId) {
        for (let i = 0; i < userList.length; i++) {
            if (userList[i].accountId === accountId) {
                return userList[i];
            }
        }
        return undefined;
    }

    async createNewUser(userList, accountId, distinctId, clientUserId) {
        userList.push({
            accountId: accountId,
            distinctId: distinctId,
            clientUserId: clientUserId,
        });
        await PlatformAPI.setStorage(this.tUsers, userList, true);
    }
}
