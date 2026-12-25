
import PlatformAPI from '../PlatformAPI';
var AnalyticUtil = {};
const CLIENT_DEBUG_EVENT = 'te_ops_client_debug_test';
const CLIENT_RISK_EVENT = 'te_ops_client_risk_record';

var TDAnalytics = PlatformAPI.getAnalyticGlobalData();

AnalyticUtil.getCurrentTimeStamp = function () {
    return Date.now();
};

AnalyticUtil.getCurrentDate = function () {
    return new Date(Date.now());
};

AnalyticUtil.trackDebugFailEvent = function (appId, failCode) {
    if (!TDAnalytics) return;
    TDAnalytics.trackInternal({
        eventName: CLIENT_DEBUG_EVENT,
        properties: {
            '#rcc_pull_result': {
                'business_type': 1,
                'is_pull_success': false,
                'pull_fail_code': failCode
            }
        },
        debugMode: 'debugOnly'
    }, appId);
};

AnalyticUtil.trackRiskEvent = function (appId) {
    if (!TDAnalytics) return;
    TDAnalytics.trackInternal({
        eventName: CLIENT_RISK_EVENT,
        properties: {
            '#ops_risk_type': 1
        }
    }, appId);
};

AnalyticUtil.getAccountId = function (appId) {
    if (!TDAnalytics) return '';
    return TDAnalytics.getAccountId(appId);
};

AnalyticUtil.getDistinctId = function (appId) {
    if (!TDAnalytics) return '';
    return TDAnalytics.getDistinctId(appId);
};

AnalyticUtil.getDeviceId = function () {
    if (!TDAnalytics) return '';
    return TDAnalytics.getDeviceId();
};

AnalyticUtil.getAnalyticSDKVersion = function () {
    if (!TDAnalytics) return '';
    return TDAnalytics.getSDKVersion();
};

AnalyticUtil.getStrategySDKVersion = function () {
    var TDStrategy = PlatformAPI.getStrategyGlobalData();
    if (!TDStrategy) return '';
    return TDStrategy.getSDKVersion();
};

AnalyticUtil.registerAnalyticsObserver = function (func, appId) {
    if (!TDAnalytics) return;
    TDAnalytics.registerAnalyticsObserver(func, appId);
};
export default AnalyticUtil;
