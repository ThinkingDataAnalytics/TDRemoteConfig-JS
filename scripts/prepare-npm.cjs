const { execFileSync } = require('node:child_process');
const { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { basename, dirname, join } = require('node:path');

const { version } = require('../package.json');
const targets = ['web', 'mp-mg', 'cocoscreator'];
const args = process.argv.slice(2);
const pack = args[0] === '--pack';
if (pack) args.shift();
if (args.length > 1 || (args.length && !targets.includes(args[0]))) {
    throw new Error('请选择 web、mp-mg 或 cocoscreator');
}

const common = "import TDRemoteConfig = require('../assets/tdremoteconfig');\nexport = TDRemoteConfig;\n";
const nativeFiles = [
    'android/TDRemoteConfig.aar', 'android/TDRemoteConfigProxyApi.java',
    'ios/TDRemoteConfigProxyApi.h', 'ios/TDRemoteConfigProxyApi.mm',
    'ios/TDRemoteConfig.framework/TDRemoteConfig', 'ios/TDRemoteConfig.framework/Info.plist',
    'ios/TDRemoteConfig.framework/Modules/module.modulemap',
    ...['TDObject', 'TDRCFetchTask', 'TDRemoteConfig', 'TDRemoteConfigSettings', 'TDRemoteConfigSettingsPrivate']
        .map(name => 'ios/TDRemoteConfig.framework/Headers/' + name + '.h'),
    'openharmony/TDRemoteConfig.har', 'openharmony/TDRemoteConfigProxyApi.ts'
];

function build(target) {
    const pkg = { ...require('../npm/' + target + '.json'), version };
    const dir = join('dist/npm', target);
    function copy(from, to = from) {
        mkdirSync(dirname(join(dir, to)), { recursive: true });
        copyFileSync(from, join(dir, to));
    }
    function write(file, content) {
        writeFileSync(join(dir, file), content);
    }

    // 各目标独立清理，避免上次构建的文件进入本次归档。
    rmSync(dir, { recursive: true, force: true });
    if (target === 'cocoscreator') {
        for (const file of nativeFiles) copy(join('src/native/cc', file), file);
        write('index.d.ts', readFileSync('assets/tdremoteconfig.cc.d.ts', 'utf8') + '\nexport = TDRemoteConfig;\n');
    } else {
        copy('assets/tdremoteconfig.d.ts');
    }
    execFileSync(process.execPath, [require.resolve('rollup/dist/bin/rollup'), '-c', '--silent'], {
        stdio: 'inherit',
        env: { ...process.env, BUILD: 'NPM', RCC_NPM_TARGET: target }
    });

    if (target === 'web') {
        const web = { main: basename(pkg.main), module: basename(pkg.module), types: 'index.d.ts' };
        write('web/package.json', JSON.stringify(web, null, 2) + '\n');
        write('web/index.d.ts', common);
        write('web/index.d.mts', "import TDRemoteConfig from '../assets/tdremoteconfig.js';\nexport default TDRemoteConfig;\n");
    } else if (target === 'mp-mg') {
        for (const [entry, file] of Object.entries(pkg.exports)) {
            if (!/^\.\/(mp|mg)\//.test(entry)) continue;
            write(file.replace(/\.js$/, '.d.ts'), common);
            if (entry.endsWith('/wechat')) copy(join(dir, file), join(pkg.miniprogram, file));
        }
    }

    copy('README.md');
    copy('LICENSE');
    write('THIRD_PARTY_NOTICES.txt', ['src/encrypt/fflate.LICENSE', 'src/regenerator-runtime/LICENSE']
        .map(file => readFileSync(file, 'utf8')).join('\n'));
    write('package.json', JSON.stringify(pkg, null, 2) + '\n');
    console.log(pkg.name + '@' + pkg.version + ' -> ' + dir);
    if (pack) execFileSync('npm', ['pack', './' + dir, '--ignore-scripts'], { stdio: 'inherit' });
}

for (const target of args.length ? args : targets) build(target);
