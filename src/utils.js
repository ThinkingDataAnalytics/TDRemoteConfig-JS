/* global cc, jsb */
import { Config } from './Config';
import { encode, decode } from './encrypt/base64.js';
import { ungzip } from './encrypt/ungzip.js';
var _ = {};

var ArrayProto = Array.prototype,
    ObjProto = Object.prototype,
    slice = ArrayProto.slice,
    nativeToString = ObjProto.toString,
    nativeHasOwnProperty = Object.prototype.hasOwnProperty,
    nativeForEach = ArrayProto.forEach,
    nativeIsArray = Array.isArray,
    breaker = {};

_.checkSettings = function (config) {
    if (!config) return undefined;
    if (_.isStrEmpty(config.appId) || _.isStrEmpty(config.serverUrl)) return undefined;
    config.appId = _.checkAppId(config.appId);
    config.serverUrl = _.checkUrl(config.serverUrl);
    if (_.isStrEmpty(config.templateCode)) {
        config.templateCode = Config.TEMPLATE_DEFAULT;
    }
    return config;
};

_.checkAppId = function (appId) {
    appId = appId.replace(/\s*/g, '');
    return appId;
};

_.checkUrl = function (url) {
    url = url.replace(/\s*/g, '');
    url = _.url('basic', url);
    return url;
};

_.url = (function () {
    function _t() {
        return new RegExp(/(.*?)\.?([^.]*?)\.(com|net|org|biz|ws|in|me|co\.uk|co|org\.uk|ltd\.uk|plc\.uk|me\.uk|edu|mil|br\.com|cn\.com|eu\.com|hu\.com|no\.com|qc\.com|sa\.com|se\.com|se\.net|us\.com|uy\.com|ac|co\.ac|gv\.ac|or\.ac|ac\.ac|af|am|as|at|ac\.at|co\.at|gv\.at|or\.at|asn\.au|com\.au|edu\.au|org\.au|net\.au|id\.au|be|ac\.be|adm\.br|adv\.br|am\.br|arq\.br|art\.br|bio\.br|cng\.br|cnt\.br|com\.br|ecn\.br|eng\.br|esp\.br|etc\.br|eti\.br|fm\.br|fot\.br|fst\.br|g12\.br|gov\.br|ind\.br|inf\.br|jor\.br|lel\.br|med\.br|mil\.br|net\.br|nom\.br|ntr\.br|odo\.br|org\.br|ppg\.br|pro\.br|psc\.br|psi\.br|rec\.br|slg\.br|tmp\.br|tur\.br|tv\.br|vet\.br|zlg\.br|br|ab\.ca|bc\.ca|mb\.ca|nb\.ca|nf\.ca|ns\.ca|nt\.ca|on\.ca|pe\.ca|qc\.ca|sk\.ca|yk\.ca|ca|cc|ac\.cn|net\.cn|com\.cn|edu\.cn|gov\.cn|org\.cn|bj\.cn|sh\.cn|tj\.cn|cq\.cn|he\.cn|nm\.cn|ln\.cn|jl\.cn|hl\.cn|js\.cn|zj\.cn|ah\.cn|gd\.cn|gx\.cn|hi\.cn|sc\.cn|gz\.cn|yn\.cn|xz\.cn|sn\.cn|gs\.cn|qh\.cn|nx\.cn|xj\.cn|tw\.cn|hk\.cn|mo\.cn|cn|cx|cz|de|dk|fo|com\.ec|tm\.fr|com\.fr|asso\.fr|presse\.fr|fr|gf|gs|co\.il|net\.il|ac\.il|k12\.il|gov\.il|muni\.il|ac\.in|co\.in|org\.in|ernet\.in|gov\.in|net\.in|res\.in|is|it|ac\.jp|co\.jp|go\.jp|or\.jp|ne\.jp|ac\.kr|co\.kr|go\.kr|ne\.kr|nm\.kr|or\.kr|li|lt|lu|asso\.mc|tm\.mc|com\.mm|org\.mm|net\.mm|edu\.mm|gov\.mm|ms|nl|no|nu|pl|ro|org\.ro|store\.ro|tm\.ro|firm\.ro|www\.ro|arts\.ro|rec\.ro|info\.ro|nom\.ro|nt\.ro|se|si|com\.sg|org\.sg|net\.sg|gov\.sg|sk|st|tf|ac\.th|co\.th|go\.th|mi\.th|net\.th|or\.th|tm|to|com\.tr|edu\.tr|gov\.tr|k12\.tr|net\.tr|org\.tr|com\.tw|org\.tw|net\.tw|ac\.uk|uk\.com|uk\.net|gb\.com|gb\.net|vg|sh|kz|ch|info|ua|gov|name|pro|ie|hk|com\.hk|org\.hk|net\.hk|edu\.hk|us|tk|cd|by|ad|lv|eu\.lv|bz|es|jp|cl|ag|mobi|eu|co\.nz|org\.nz|net\.nz|maori\.nz|iwi\.nz|io|la|md|sc|sg|vc|tw|travel|my|se|tv|pt|com\.pt|edu\.pt|asia|fi|com\.ve|net\.ve|fi|org\.ve|web\.ve|info\.ve|co\.ve|tel|im|gr|ru|net\.ru|org\.ru|hr|com\.hr|ly|xyz)$/);
    }

    function _d(s) {
        return _.decodeURIComponent(s.replace(/\+/g, ' '));
    }

    function _i(arg, str) {
        var sptr = arg.charAt(0);
        var split = str.split(sptr);
        if (sptr === arg) { return split; }
        arg = parseInt(arg.substring(1), 10);
        return split[arg < 0 ? split.length + arg : arg - 1];
    }

    function _f(arg, str) {
        var sptr = arg.charAt(0);
        var split = str.split('&');
        var field = [];
        var params = {};
        var tmp = [];
        var arg2 = arg.substring(1);

        for (var i = 0, ii = split.length; i < ii; i++) {
            field = split[i].match(/(.*?)=(.*)/);
            // TODO: regex should be able to handle this.
            if (!field) {
                field = [split[i], split[i], ''];
            }
            if (field[1].replace(/\s/g, '') !== '') {
                field[2] = _d(field[2] || '');
                // If we have a match just return it right away.
                if (arg2 === field[1]) { return field[2]; }
                // Check for array pattern.
                tmp = field[1].match(/(.*)\[([0-9]+)\]/);
                if (tmp) {
                    params[tmp[1]] = params[tmp[1]] || [];
                    params[tmp[1]][tmp[2]] = field[2];
                } else {
                    params[field[1]] = field[2];
                }
            }
        }
        if (sptr === arg) { return params; }
        return params[arg2];
    }

    return function (arg, url) {
        var _l = {}, tmp;
        if (arg === 'tld?') { return _t(); }
        url = url || window.location.toString();
        if (!arg) { return url; }
        arg = arg.toString();
        if (url.match(/^mailto:([^/].+)/)) {
            tmp = url.match(/^mailto:([^/].+)/);
            _l.protocol = 'mailto';
            _l.email = tmp[1];
        } else {
            // Ignore Hashbangs.
            if (url.match(/(.*?)\/#!(.*)/)) {
                tmp = url.match(/(.*?)\/#!(.*)/);
                url = tmp[1] + tmp[2];
            }
            // Hash.
            if (url.match(/(.*?)#(.*)/)) {
                tmp = url.match(/(.*?)#(.*)/);
                _l.hash = tmp[2];
                url = tmp[1];
            }
            // Return hash parts.
            if (_l.hash && arg.match(/^#/)) { return _f(arg, _l.hash); }
            // Query
            if (url.match(/(.*?)\?(.*)/)) {
                tmp = url.match(/(.*?)\?(.*)/);
                _l.query = tmp[2];
                url = tmp[1];
            }
            // Return query parts.
            if (_l.query && arg.match(/^\?/)) { return _f(arg, _l.query); }
            // Protocol.
            if (url.match(/(.*?):?\/\/(.*)/)) {
                tmp = url.match(/(.*?):?\/\/(.*)/);
                _l.protocol = tmp[1].toLowerCase();
                url = tmp[2];
            }
            // Path.
            if (url.match(/(.*?)(\/.*)/)) {
                tmp = url.match(/(.*?)(\/.*)/);
                _l.path = tmp[2];
                url = tmp[1];
            }
            // Clean up path.
            _l.path = (_l.path || '').replace(/^([^/])/, '/$1').replace(/\/$/, '');
            // Return path parts.
            if (arg.match(/^[-0-9]+$/)) { arg = arg.replace(/^([^/])/, '/$1'); }
            if (arg.match(/^\//)) { return _i(arg, _l.path.substring(1)); }
            // File.
            tmp = _i('/-1', _l.path.substring(1));
            if (tmp && (tmp = tmp.match(/(.*?)\.(.*)/))) {
                _l.file = tmp[0];
                _l.filename = tmp[1];
                _l.fileext = tmp[2];
            }
            // Port.
            if (url.match(/(.*):([0-9]+)$/)) {
                tmp = url.match(/(.*):([0-9]+)$/);
                _l.port = tmp[2];
                url = tmp[1];
            }
            // Auth.
            if (url.match(/(.*?)@(.*)/)) {
                tmp = url.match(/(.*?)@(.*)/);
                _l.auth = tmp[1];
                url = tmp[2];
            }
            // User and pass.
            if (_l.auth) {
                tmp = _l.auth.match(/(.*):(.*)/);

                _l.user = tmp ? tmp[1] : _l.auth;
                _l.pass = tmp ? tmp[2] : undefined;
            }
            // Hostname.
            _l.hostname = url.toLowerCase();
            // Return hostname parts.
            if (arg.charAt(0) === '.') { return _i(arg, _l.hostname); }
            // Domain, tld and sub domain.
            if (_t()) {
                tmp = _l.hostname.match(_t());
                if (tmp) {
                    _l.tld = tmp[3];
                    _l.domain = tmp[2] ? tmp[2] + '.' + tmp[3] : undefined;
                    _l.sub = tmp[1] || undefined;
                }
            }
            // Set port and protocol defaults if not set.
            var portInfo = _l.port ? ':' + _l.port : '';
            _l.protocol = _l.protocol || (window.location.protocol.replace(':', ''));
            // console.log(_l);
            _l.port = _l.port || (_l.protocol === 'https' ? '443' : '80');
            _l.protocol = _l.protocol || (_l.port === '443' ? 'https' : 'http');
            _l.basic = _l.protocol + '://' + _l.hostname + portInfo;
        }
        // Return arg.
        if (arg in _l) { return _l[arg]; }
        // Return everything.
        if (arg === '{}') { return _l; }
        // Default to undefined for no match.
        return '';
    };
})();

_.isStrEmpty = function (str) {
    return !str || str.length === 0;
};

_.isArray = nativeIsArray || function (obj) {
    return nativeToString.call(obj) === '[object Array]';
};

_.UUID = function () {
    var visitTime = Date.now();
    var uuid = '' + String(Math.random())
        .replace('.', '')
        .slice(1, 11) + '-' + visitTime;
    return uuid;
};

_.each = function (obj, iterator, context) {
    // eslint-disable-next-line
    if (obj === null || obj === undefined) {
        return false;
    }
    if (nativeForEach && obj.forEach === nativeForEach) {
        obj.forEach(iterator, context);
    } else if (obj.length === +obj.length) {
        for (var i = 0, l = obj.length; i < l; i++) {
            if (i in obj && iterator.call(context, obj[i], i, obj) === breaker) {
                return false;
            }
        }
    } else {
        for (var key in obj) {
            if (nativeHasOwnProperty.call(obj, key)) {
                if (iterator.call(context, obj[key], key, obj) === breaker) {
                    return false;
                }
            }
        }
    }
};

_.extend = function (obj) {
    _.each(slice.call(arguments, 1), function (source) {
        for (var prop in source) {
            if (source[prop] !==
                void 0) {
                obj[prop] = source[prop];
            }
        }
    });
    return obj;
};
_.extend1 = function (obj) {
    _.each(slice.call(arguments, 1), function (source) {
        for (var prop in source) {
            if (source[prop] !==
                void 0) {
                obj[prop.toLowerCase()] = source[prop];
            }
        }
    });
    return obj;
};
_.hexToArrayBuffer = function (hex) {
    var typedArray = new Uint8Array(hex.match(/[\da-f]{2}/gi).map(function (h) {
        return parseInt(h, 16);
    }));
    return typedArray.buffer;
};

_.sign = function (timeStamp, str) {
    var signStr = _.sha256(timeStamp + str + 'thinkingdata-remote-config');
    return encode(_.hexToArrayBuffer(signStr));
};

_.sha256 = function (s) {
    var chrsz = 8;
    var hexcase = 0;
    function safe_add(x, y) {
        var lsw = (x & 0xFFFF) + (y & 0xFFFF);
        var msw = (x >> 16) + (y >> 16) + (lsw >> 16);
        return (msw << 16) | (lsw & 0xFFFF);
    }
    function S(X, n) { return (X >>> n) | (X << (32 - n)); }
    function R(X, n) { return (X >>> n); }
    function Ch(x, y, z) { return ((x & y) ^ ((~x) & z)); }
    function Maj(x, y, z) { return ((x & y) ^ (x & z) ^ (y & z)); }
    function Sigma0256(x) { return (S(x, 2) ^ S(x, 13) ^ S(x, 22)); }
    function Sigma1256(x) { return (S(x, 6) ^ S(x, 11) ^ S(x, 25)); }
    function Gamma0256(x) { return (S(x, 7) ^ S(x, 18) ^ R(x, 3)); }
    function Gamma1256(x) { return (S(x, 17) ^ S(x, 19) ^ R(x, 10)); }
    function core_sha256(m, l) {
        var K = new Array(0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5, 0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3, 0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174, 0xE49B69C1, 0xEFBE4786, 0xFC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA, 0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x6CA6351, 0x14292967, 0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13, 0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85, 0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070, 0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3, 0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208, 0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2);
        var HASH = new Array(0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19);
        var W = new Array(64);
        var a, b, c, d, e, f, g, h, i, j; // eslint-disable-line no-unused-vars
        var T1, T2;
        m[l >> 5] |= 0x80 << (24 - l % 32);
        m[((l + 64 >> 9) << 4) + 15] = l;
        for (let i = 0; i < m.length; i += 16) {
            a = HASH[0];
            b = HASH[1];
            c = HASH[2];
            d = HASH[3];
            e = HASH[4];
            f = HASH[5];
            g = HASH[6];
            h = HASH[7];
            for (let j = 0; j < 64; j++) {
                if (j < 16) W[j] = m[j + i];
                else W[j] = safe_add(safe_add(safe_add(Gamma1256(W[j - 2]), W[j - 7]), Gamma0256(W[j - 15])), W[j - 16]);
                T1 = safe_add(safe_add(safe_add(safe_add(h, Sigma1256(e)), Ch(e, f, g)), K[j]), W[j]);
                T2 = safe_add(Sigma0256(a), Maj(a, b, c));
                h = g;
                g = f;
                f = e;
                e = safe_add(d, T1);
                d = c;
                c = b;
                b = a;
                a = safe_add(T1, T2);
            }
            HASH[0] = safe_add(a, HASH[0]);
            HASH[1] = safe_add(b, HASH[1]);
            HASH[2] = safe_add(c, HASH[2]);
            HASH[3] = safe_add(d, HASH[3]);
            HASH[4] = safe_add(e, HASH[4]);
            HASH[5] = safe_add(f, HASH[5]);
            HASH[6] = safe_add(g, HASH[6]);
            HASH[7] = safe_add(h, HASH[7]);
        }
        return HASH;
    }
    function str2binb(str) {
        var bin = Array();
        var mask = (1 << chrsz) - 1;
        for (var i = 0; i < str.length * chrsz; i += chrsz) {
            bin[i >> 5] |= (str.charCodeAt(i / chrsz) & mask) << (24 - i % 32);
        }
        return bin;
    }
    function Utf8Encode(string) {
        string = string.replace(/\r\n/g, '\n');
        var utftext = '';
        for (var n = 0; n < string.length; n++) {
            var c = string.charCodeAt(n);
            if (c < 128) {
                utftext += String.fromCharCode(c);
            }
            else if ((c > 127) && (c < 2048)) {
                utftext += String.fromCharCode((c >> 6) | 192);
                utftext += String.fromCharCode((c & 63) | 128);
            }
            else {
                utftext += String.fromCharCode((c >> 12) | 224);
                utftext += String.fromCharCode(((c >> 6) & 63) | 128);
                utftext += String.fromCharCode((c & 63) | 128);
            }
        }
        return utftext;
    }
    function binb2hex(binarray) {
        var hex_tab = hexcase ? '0123456789ABCDEF' : '0123456789abcdef';
        var str = '';
        for (var i = 0; i < binarray.length * 4; i++) {
            str += hex_tab.charAt((binarray[i >> 2] >> ((3 - i % 4) * 8 + 4)) & 0xF) +
                hex_tab.charAt((binarray[i >> 2] >> ((3 - i % 4) * 8)) & 0xF);
        }
        return str;
    }
    s = Utf8Encode(s);
    return binb2hex(core_sha256(str2binb(s), s.length * chrsz));
};

_.parseJsonConfig = function (configJson, typeJson) {
    if (configJson && typeJson) {
        _.each(typeJson, (value, key) => {
            if (value === Config.DATE_TYPE) {
                var configValue = configJson[key];
                if (configValue) {
                    configJson[key] = new Date(configValue);
                }
            }
        });
    }
};

_.isDate = function (obj) {
    return nativeToString.call(obj) === '[object Date]';
};

_.isString = function (obj) {
    return nativeToString.call(obj) === '[object String]';
};

_.isBoolean = function (obj) {
    return nativeToString.call(obj) === '[object Boolean]';
};

_.isNumber = function (obj) {
    // eslint-disable-next-line no-useless-escape
    return (nativeToString.call(obj) === '[object Number]' && /[\d\.]+/.test(String(obj)));
};

_.isObject = function (obj) {
    return (nativeToString.call(obj) === '[object Object]') && (obj !== null && obj !== undefined);
};

_.isFunction = function (f) {
    try {
        return typeof f === 'function';
    } catch (x) {
        return false;
    }
};

_.stringToBoolean = function (str) {
    switch (str.toLowerCase().trim()) {
        case 'true':
            return true;
        case 'false':
            return false;
        default:
            return undefined;
    }
};

_.formatDate = function (d) {
    function pad(n) {
        return n < 10 ? '0' + n : n;
    }

    function secondPad(n) {
        if (n < 100 && n > 9)
            return '0' + n;
        else if (n < 10)
            return '00' + n;
        else
            return n;
    }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
        pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '.' + secondPad(d.getMilliseconds());
};

_.parseConfigToJson = function (json) {
    if (json) {
        var configJson = {};
        var typeJson = {};
        _.each(json, (value, key) => {
            if (_.isDate(value)) {
                configJson[key] = _.formatDate(value);
                typeJson[key] = Config.DATE_TYPE;
            } else {
                configJson[key] = value;
            }
        });
        return {
            'config': configJson,
            'type': typeJson
        };
    }
    return {};
};

_.isDebug = function (mode) {
    return mode === 'debug' || mode === 'debugOnly';
};

_.parseResponse = function (res) {
    let response = res.data;
    if (!response.data) return response;
    let header = res.header || {};
    let timeStamp = header['Timestamp'] ? header['Timestamp'] : header['timestamp'];
    let sign = header['Sign'] ? header['Sign'] : header['sign'];
    // header 中缺少 sign 或 timestamp 时跳过验签（如 Web 跨域无法读取响应头）
    if (sign && timeStamp) {
        let dataSign = _.sign(timeStamp, response.data);
        if (sign !== dataSign) {
            return {
                code: Config.SIGN_ILLEGAL,
                msg: 'sign illegal'
            };
        }
        response.timeStamp = Number(timeStamp);
    } else if (timeStamp) {
        response.timeStamp = Number(timeStamp);
    }
    let decodeData = decode(response.data);
    const decompressed = ungzip(decodeData);
    const decodedString = _.arrayBufferToString(decompressed);
    // response.data = JSON.parse(decodedString.replace(/:\s*(\d{15,})/g, ':"$1"'));
    response.data = JSON.parse(decodedString);
    return response;
};

_.arrayBufferToString = function (buffer) {
    const bytes = new Uint8Array(buffer);
    let result = '';
    let i = 0;
    while (i < bytes.length) {
        const byte1 = bytes[i];
        if (byte1 < 0x80) {  // One-byte
            result += String.fromCharCode(byte1);
            i += 1;
        } else if (byte1 >= 0xC0 && byte1 < 0xE0) {  // Two-byte
            const byte2 = bytes[i + 1];
            result += String.fromCharCode(((byte1 & 0x1F) << 6) | (byte2 & 0x3F));
            i += 2;
        } else if (byte1 >= 0xE0 && byte1 < 0xF0) {  // Three-byte
            const byte2 = bytes[i + 1];
            const byte3 = bytes[i + 2];
            result += String.fromCharCode(((byte1 & 0x0F) << 12) | ((byte2 & 0x3F) << 6) | (byte3 & 0x3F));
            i += 3;
        } else if (byte1 >= 0xF0 && byte1 < 0xF8) {  // Four-byte
            const byte2 = bytes[i + 1];
            const byte3 = bytes[i + 2];
            const byte4 = bytes[i + 3];
            let codepoint = ((byte1 & 0x07) << 18) | ((byte2 & 0x3F) << 12) | ((byte3 & 0x3F) << 6) | (byte4 & 0x3F);
            codepoint -= 0x10000;
            result += String.fromCharCode((codepoint >> 10) + 0xD800, (codepoint & 0x3FF) + 0xDC00);
            i += 4;
        }
    }
    return result;
};

_.paramType = function (param) {
    return Object.prototype.toString.call(param).replace('[object ', '').replace(']', '');
};

_.addEvent = function (el, type, fn, useCapture) {
    if (document.addEventListener) {
        if ((this.paramType(el) === 'Array' || this.paramType(el) === 'HTMLCollection') && el.length && el !== window) {
            for (var i = 0; i < el.length; i++) {
                this.addEvent(el[i], type, fn, useCapture);
            }
        } else {
            el.addEventListener(type, fn, useCapture);
        }
    } else {
        if (el.length && el !== window) {
            for (var index = 0; index < el.length; index++) {
                this.addEvent(el[index], type, fn);
            }
        } else {
            el.attachEvent('on' + type, function () {
                return fn.call(el, window.event);
            });
        }
    }
};

_.isCCAndroid = function () {
    if (cc.sys.isNative && cc.sys.os === 'Android') {
        return true;
    } else {
        return false;
    }
};

_.isCCIOS = function () {
    if (cc.sys.isNative && cc.sys.os === 'iOS') {
        return true;
    } else {
        return false;
    }
};

_.isCCOpenHarmony = function () {
    if (cc.sys.isNative && cc.sys.os === 'OpenHarmony') {
        return true;
    } else {
        return false;
    }
};

_.isCCNativePlatform = function () {
    return _.isCCAndroid() || _.isCCIOS() || _.isCCOpenHarmony();
};

_.callCCOpenHarmonyMethod = function (method, param) {
    var classPath = 'entry/src/main/ets/TDRemoteConfigProxyApi';
    var majorVersion = 0;
    var engineVersion = cc.ENGINE_VERSION;
    if (engineVersion) {
        var match = engineVersion.match(/^(\d+)/);
        if (match && match[1]) {
            majorVersion = parseInt(match[1], 10);
        }
    }
    if (majorVersion === 2) {
        return jsb.reflection.callStaticMethod(true, classPath, method, param);
    }
    return jsb.reflection.callStaticMethod(classPath, method, param, true);
};

var logger = typeof logger === 'object' ? logger : {};
logger.info = function () {
    if (typeof console === 'object' && console.log && logger.enabled) {
        try {
            arguments[0] = '[ThinkingData] Info: ' + arguments[0];
            if (logger.listener) {
                logger.listener(arguments[0]);
            }
            return console.log.apply(console, arguments);
        } catch (e) {
            if (logger.listener) {
                logger.listener(arguments[0]);
            }
            console.log('[ThinkingData] Info: ' + arguments[0]);
        }
    }
};
logger.info1 = function (prefix, obj) {
    if (logger.enabled) {
        if (logger.listener) {
            logger.listener(prefix + JSON.stringify(obj));
        }
        logger.info(prefix + JSON.stringify(obj, null, 4));
    }
};
logger.warn = function () {
    if (typeof console === 'object' && console.log && logger.enabled) {
        try {
            arguments[0] = '[ThinkingData] Warning: ' + arguments[0];
            return console.warn.apply(console, arguments);
        } catch (e) {
            console.warn('[ThinkingData] Warning: ' + arguments[0]);
        }
    }

};

export {
    _,
    logger,
    slice
};
