const fs = require('fs');

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Cleaned & synced: ' + name);
}

['index.html', 'armory.html', 'armoryTerminal.js'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : (fs.existsSync(file) ? file : null);
    if (!p) return;
    let code = fs.readFileSync(p, 'utf8');

    // 1. Neutralize any A67M userAgent auto-grant so no device model gets free credits
    code = code
        .replace(/\/A67M\/i\.test\([^)]+\)/g, 'false')
        .replace(/includes\(['"]A67M['"]\)/g, 'includes("__NONE__")');

    // 2. Replace hardcoded 99,999 / 99999 display or fallback defaults with 100
    //    (while keeping the manual 5-tap toggle inside initPublicEconomyAudit)
    const marker = 'initPublicEconomyAudit';
    const splitIdx = code.indexOf(marker);
    let headPart = splitIdx !== -1 ? code.slice(0, splitIdx) : code;
    let tailPart = splitIdx !== -1 ? code.slice(splitIdx) : '';

    headPart = headPart
        .replace(/99,999\s*CR/g, '100 CR')
        .replace(/99999/g, '100');

    code = headPart + tailPart;

    saveBoth(file, code);
});
