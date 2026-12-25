import {
    _
} from '../utils';
export default class TDObject {

    constructor(values) {
        this.keyList = [];
        if (values) {
            this.configValues = values.first;
            this.defaultValues = values.second;
        }
    }

    get(key, defaultValue) {
        if (this.configValues === undefined) return this;
        this.keyList.push(key);
        if ((_.isString(key) && _.isObject(this.configValues)) || (_.isNumber(key) && _.isArray(this.configValues))) {
            this.configValues = this.configValues[key];
        } else {
            this.configValues = defaultValue;
        }
        if (this.configValues === undefined && this.keyList.length <= 2) {
            this.configValues = this.getDefaultValue();
            this.defaultValues = undefined;
        }
        if (this.configValues === undefined) {
            this.configValues = defaultValue;
        }
        return this;
    }

    getDefaultValue() {
        if (this.defaultValues === undefined) return undefined;
        let defaultValue = this.defaultValues;
        for (let i = 0; i < this.keyList.length; i++) {
            let k = this.keyList[i];
            defaultValue = defaultValue[k];
            if (defaultValue === undefined) {
                break;
            }
        }
        return defaultValue;
    }

    arrayWithFilter(filter) {
        if (!_.isFunction(filter) || this.configValues === undefined) return this;
        if (_.isArray(this.configValues)) {
            let newJsonArray = [];
            for (let i = 0; i < this.configValues.length; i++) {
                let tdObj = new TDObject({
                    first: this.configValues[i]
                });
                if (filter(tdObj) === true) {
                    newJsonArray.push(this.configValues[i]);
                }
            }
            this.configValues = newJsonArray;
        } else {
            this.configValues = undefined;
        }
        return this;
    }

    stringValue() {
        if (this.configValues === undefined) return undefined;
        if (_.isString(this.configValues)) {
            return this.configValues;
        } else {
            return String(this.configValues);
        }
    }

    numberValue() {
        if (this.configValues === undefined) return undefined;
        if (_.isNumber(this.configValues)) {
            return this.configValues;
        } else if (_.isString(this.configValues)) {
            let n = Number(this.configValues);
            if (!Number.isNaN(n)) {
                return n;
            }
        }
        return undefined;
    }

    booleanValue() {
        if (this.configValues === undefined) return undefined;
        if (_.isBoolean(this.configValues)) {
            return this.configValues;
        } else if (_.isString(this.configValues)) {
            return _.stringToBoolean(this.configValues);
        }
        return undefined;
    }

    objectValue() {
        if (this.configValues === undefined) return undefined;
        if (_.isObject(this.configValues)) {
            return this.configValues;
        } else if (_.isString(this.configValues)) {
            let o = JSON.parse(this.configValues);
            if (_.isObject(o)) {
                return o;
            }
        }
        return undefined;
    }

    arrayValue() {
        if (this.configValues === undefined) return undefined;
        if (_.isArray(this.configValues)) {
            return this.configValues;
        } else if (_.isString(this.configValues)) {
            let o = JSON.parse(this.configValues);
            if (_.isArray(o)) {
                return o;
            }
        }
        return undefined;
    }
}
