const fs = require('fs');
const vm = require('vm');

const srcFile = fs.existsSync('www/level1.html') ? 'www/level1.html' : 'level1.html';
const lvl1 = fs.readFileSync(srcFile, 'utf8');

let lvl3Path = fs.existsSync('www/level3.html') ? 'www/level3.html' : 'level3.html';
let lvl3 = fs.readFileSync(lvl3Path, 'utf8');

// Helper to extract a balanced brace block starting at a regex match
function extractBlock(code, startRegex) {
    const match = startRegex.exec(code);
    if (!match) return null;
    let startIdx = match.index;
    let braceStart = code.indexOf('{', startIdx);
    if (braceStart === -1) return null;
    let depth = 0;
    let inStr = false, strChar = '', escaped = false;
    for (let i = braceStart; i < code.length; i++) {
        let ch = code[i];
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (inStr) {
            if (ch === strChar) inStr = false;
            continue;
        }
        if (ch === "'" || ch === '"' || ch === '`') { inStr = true; strChar = ch; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') {
            depth--;
            if (depth === 0) {
                let endIdx = i + 1;
                if (code[endIdx] === ';') endIdx++;
                return code.slice(startIdx, endIdx);
            }
        }
    }
    return null;
}

const lvl1GunArmory = extractBlock(lvl1, /const\s+gunArmory\s*=\s*\{/);
const lvl1UltVfx = extractBlock(lvl1, /function\s+triggerUltimateImpactVFX\s*\([^)]*\)\s*\{/);
const lvl1ShootGun = extractBlock(lvl1, /function\s+shootGun\s*\([^)]*\)\s*\{/);

if (lvl1GunArmory) {
    const oldLvl3GunArmory = extractBlock(lvl3, /const\s+gunArmory\s*=\s*\{/);
    if (oldLvl3GunArmory) {
        lvl3 = lvl3.replace(oldLvl3GunArmory, lvl1GunArmory);
        console.log('  Restored exact gunArmory table from level1.html');
    }
}

if (lvl1ShootGun) {
    // Guard setTint/clearTint so hitting the invisible Rectangle hitbox of the Level 3 GIF Boss never errors
    let safeShootGun = lvl1ShootGun
        .replace(/enemy\.setTint\([^)]+\);/g, 'if (!enemy.enemyData.isBoss && enemy.setTint) { $& }')
        .replace(/enemy\.clearTint\(\);/g, 'if (!enemy.enemyData.isBoss && enemy.clearTint) { enemy.clearTint(); }');

    if (lvl1UltVfx && !lvl3.includes('function triggerUltimateImpactVFX')) {
        safeShootGun = lvl1UltVfx + '\n\n    ' + safeShootGun;
        console.log('  Copied triggerUltimateImpactVFX() from level1.html');
    }

    const oldLvl3ShootGun = extractBlock(lvl3, /function\s+shootGun\s*\([^)]*\)\s*\{/);
    if (oldLvl3ShootGun) {
        lvl3 = lvl3.replace(oldLvl3ShootGun, safeShootGun);
        console.log('  Restored exact shootGun() bullet shapes, colors & speeds from level1.html');
    }
}

// Verify JS syntax before saving
const scripts = [...lvl3.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
scripts.forEach((m, idx) => {
    new vm.Script(m[1], { filename: 'level3.html#script' + idx });
});
console.log('  JS Syntax verified OK for level3.html!');

fs.writeFileSync('www/level3.html', lvl3, 'utf8');
fs.writeFileSync('level3.html', lvl3, 'utf8');
