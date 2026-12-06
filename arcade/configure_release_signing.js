const fs = require('fs');
const gradlePath = 'android/app/build.gradle';
let text = fs.readFileSync(gradlePath, 'utf8');

const signingBlock = `    signingConfigs {
        release {
            storeFile file('vanguardx-release.jks')
            storePassword 'Needful2026!'
            keyAlias 'vanguardx_key'
            keyPassword 'Needful2026!'
        }
    }
`;

if (!text.includes('vanguardx-release.jks')) {
    if (text.includes('signingConfigs {')) {
        text = text.replace(/signingConfigs\s*\{/, signingBlock.trimEnd());
    } else {
        text = text.replace(/buildTypes\s*\{/, signingBlock + '    buildTypes {');
    }
}

if (!text.includes('signingConfig signingConfigs.release')) {
    text = text.replace(/(buildTypes\s*\{\s*release\s*\{)/, '$1\n            signingConfig signingConfigs.release');
}

fs.writeFileSync(gradlePath, text, 'utf8');
console.log('  Saved release signing block to android/app/build.gradle');
