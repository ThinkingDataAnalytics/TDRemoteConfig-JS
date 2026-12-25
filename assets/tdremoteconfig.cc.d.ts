declare class TDRemoteConfig {
    static init(config: any): void;
    static setDefaultValues(defaultValues: any, appId?: string): void;
    static clearDefaultValues(appId?: string): void;
    static setCustomFetchParams(fetchParams: any, appId?: string, tempCode?: string): void;
    /** 设置实验分桶 ID，支持原生平台及微信小游戏等 JS 平台。 */
    static setCustomBucketId(customBucketId: Record<string, string>, appId?: string, tempCode?: string): void;
    static removeCustomFetchParam(key: string, appId?: string, tempCode?: string): void;
    /** JS 平台返回支持成功/失败监听的拉取任务。 */
    static fetch(appId?: string, tempCode?: string): any;
    static addConfigFetchListener(listener: any): void;
    static getData(appId?: string, tempCode?: string): any;
    static addClientParams(params: any): void;
    static removeClientParam(key: string): void;
    static accumulateNum(key: string, num: number): void;
    static getClientParamValueForKey(key: string): any;
    static getClientParams(): any;
}