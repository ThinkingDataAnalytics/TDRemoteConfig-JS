/* global jsb */
import { _ } from '../utils';
export default class TDObjectNative {

    constructor(appId, tempCode) {
        this.dataList = [];
        this.appId = appId ? appId : '';
        this.tempCode = tempCode ? tempCode : '';
    }

    get(key, defaultValue) {
        if (key === undefined) return this;
        this.dataList.push({
            key: key,
            defaultValue: defaultValue
        });
        return this;
    }

    arrayWithFilter() {
        return this;
    }

    _getOpenHarmonyData(type) {
        return _.callCCOpenHarmonyMethod('getDataStr', JSON.stringify({
            dataList: this.dataList,
            type: type,
            appId: this.appId,
            tempCode: this.tempCode
        }));
    }

    stringValue() {
        if (_.isCCAndroid()) {
            return jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getDataStr', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;', JSON.stringify(this.dataList), 'string', this.appId, this.tempCode);
        } else if (_.isCCIOS()) {
            return jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getDataStr:withType:withAppId:withTempCode:', JSON.stringify(this.dataList), 'string', this.appId, this.tempCode);
        } else if (_.isCCOpenHarmony()) {
            return this._getOpenHarmonyData('string');
        }
    }

    numberValue() {
        if (_.isCCAndroid()) {
            let v = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getDataStr', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;', JSON.stringify(this.dataList), 'number', this.appId, this.tempCode);
            return Number(v);
        } else if (_.isCCIOS()) {
            let v = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getDataStr:withType:withAppId:withTempCode:', JSON.stringify(this.dataList), 'number', this.appId, this.tempCode);
            return Number(v);
        } else if (_.isCCOpenHarmony()) {
            return Number(this._getOpenHarmonyData('number'));
        }
    }

    booleanValue() {
        if (_.isCCAndroid()) {
            let v = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getDataStr', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;', JSON.stringify(this.dataList), 'bool', this.appId, this.tempCode);
            return v === 'true';
        } else if (_.isCCIOS()) {
            let v = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getDataStr:withType:withAppId:withTempCode:', JSON.stringify(this.dataList), 'bool', this.appId, this.tempCode);
            return v === 'YES';
        } else if (_.isCCOpenHarmony()) {
            let v = this._getOpenHarmonyData('bool');
            return v === 'true';
        }
    }

    objectValue() {
        if (_.isCCAndroid()) {
            let str = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getDataStr', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;', JSON.stringify(this.dataList), 'object', this.appId, this.tempCode);
            return JSON.parse(str);
        } else if (_.isCCIOS()) {
            let str = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getDataStr:withType:withAppId:withTempCode:', JSON.stringify(this.dataList), 'object', this.appId, this.tempCode);
            return JSON.parse(str);
        } else if (_.isCCOpenHarmony()) {
            let str = this._getOpenHarmonyData('object');
            return JSON.parse(str || '{}');
        }
    }

    arrayValue() {
        if (_.isCCAndroid()) {
            let str = jsb.reflection.callStaticMethod('com/cocos/game/TDRemoteConfigProxyApi', 'getDataStr', '(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;', JSON.stringify(this.dataList), 'array', this.appId, this.tempCode);
            return JSON.parse(str);
        } else if (_.isCCIOS()) {
            let str = jsb.reflection.callStaticMethod('TDRemoteConfigProxyApi', 'getDataStr:withType:withAppId:withTempCode:', JSON.stringify(this.dataList), 'array', this.appId, this.tempCode);
            return JSON.parse(str);
        } else if (_.isCCOpenHarmony()) {
            let str = this._getOpenHarmonyData('array');
            return JSON.parse(str || '[]');
        }
    }

}
