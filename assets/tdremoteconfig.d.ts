declare class TDRemoteConfig {
    private constructor();
    static getSDKVersion(): string;
    static init(config: TDRemoteConfig.InitOptions): void;
    static setDefaultValues(values: Record<string, unknown>, appId?: string): void;
    static setDefaultValuesWithJsonFile(path: string, appId?: string): void;
    static clearDefaultValues(appId?: string): void;
    static setCustomFetchParams(params: Record<string, unknown>, appId?: string, templateCode?: string): void;
    static setCustomBucketId(ids: Record<string, string>, appId?: string, templateCode?: string): void;
    static removeCustomFetchParam(key: string, appId?: string, templateCode?: string): void;
    static fetch(appId?: string, templateCode?: string): TDRemoteConfig.TDFetchTask;
    static setLogPrintListener(listener: ((message: string) => void) | null): void;
    static addConfigFetchListener(listener: (status: { strategy_status_map: unknown }) => void): void;
    static getData(appId?: string, templateCode?: string): TDRemoteConfig.TDObject;
    static addClientParams(params: Record<string, unknown>): void;
    static removeClientParam(key: string): void;
    static accumulateNum(key: string, num: number): void;
    static getClientParamValueForKey(key: string): unknown;
    static getClientParams(): Record<string, unknown>;
}

declare namespace TDRemoteConfig {
    interface InitOptions {
        appId: string;
        serverUrl: string;
        templateCode?: string;
        enableLog?: boolean;
        debugMode?: 'normal' | 'debug' | 'debugOnly';
        customFetchParams?: Record<string, unknown>;
        customBucketId?: Record<string, string>;
        onLocalCacheReady?: () => void;
        onFetchSuccess?: () => void;
        onFetchFailure?: (code: number, message: string) => void;
        fetchTask?: TDFetchTask;
        remoteconfigObserver?: (
            type: 'onConfigApplySuccess' | 'onConfigChanged',
            event: { appId: string; templateCode: string; clientUserId: string }
        ) => void;
    }

    class TDFetchTask {
        constructor(api: null, templateCode?: string);
        addOnSuccessListener(listener: () => void): this;
        addOnFailureListener(listener: (code: number, message: string) => void): this;
    }

    interface TDObject {
        get(key: string | number, defaultValue?: unknown): this;
        getDefaultValue(): unknown;
        arrayWithFilter(filter: (item: TDObject) => boolean): this;
        stringValue(): string | undefined;
        numberValue(): number | undefined;
        booleanValue(): boolean | undefined;
        objectValue(): Record<string, unknown> | undefined;
        arrayValue(): unknown[] | undefined;
    }
}

export = TDRemoteConfig;
