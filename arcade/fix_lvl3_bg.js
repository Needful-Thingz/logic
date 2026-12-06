const fs = require('fs');

function hasAsset(filename) {
    return fs.existsSync('assets/' + filename) || fs.existsSync('www/assets/' + filename);
}

let p = fs.existsSync('www/level3.html') ? 'www/level3.html' : 'level3.html';
let code = fs.readFileSync(p, 'utf8');

// List detected Level 3 assets in terminal
['bg1_lvl3.png', 'bg2_lvl3.png', 'bg3_lvl3.png', 'bg4_lvl3.png', 'floor_lvl3.png'].forEach(f => {
    console.log('Asset check [' + f + ']: ' + (hasAsset(f) ? 'FOUND' : 'MISSING'));
});

// 1. Swap Level 1 background and floor paths in preload() to Level 3 Foundry assets
if (hasAsset('bg1_lvl3.png')) {
    code = code.replace(/assets\/bg1\.png/g, 'assets/bg1_lvl3.png');
}
if (hasAsset('bg2_lvl3.png')) {
    code = code.replace(/assets\/bg2\.png/g, 'assets/bg2_lvl3.png');
}
if (hasAsset('bg3_lvl3.png')) {
    code = code.replace(/assets\/bg3\.png/g, 'assets/bg3_lvl3.png');
}
if (hasAsset('floor_lvl3.png')) {
    code = code.replace(/assets\/floor\.png/g, 'assets/floor_lvl3.png');
}

// 2. Handle 4th layer (Level 1 uses bg4.png, whereas Level 3 uses 3 layers unless bg4_lvl3.png exists)
const hideBg4 = hasAsset('bg4_lvl3.png') ? '' : `
        if (typeof bg4Tile !== 'undefined' && bg4Tile) { bg4Tile.setVisible(false); bg4Tile.setAlpha(0); }`;
if (hasAsset('bg4_lvl3.png')) {
    code = code.replace(/assets\/bg4\.png/g, 'assets/bg4_lvl3.png');
}

// 3. Remove the temporary orange tints on bg1Tile..bg4Tile so the true Foundry art displays cleanly
code = code
    .replace(/if \(typeof bg1Tile !== 'undefined' && bg1Tile\) bg1Tile\.setTint\([^)]+\);/g, 'if (typeof bg1Tile !== "undefined" && bg1Tile) bg1Tile.clearTint();')
    .replace(/if \(typeof bg2Tile !== 'undefined' && bg2Tile\) bg2Tile\.setTint\([^)]+\);/g, 'if (typeof bg2Tile !== "undefined" && bg2Tile) bg2Tile.clearTint();')
    .replace(/if \(typeof bg3Tile !== 'undefined' && bg3Tile\) bg3Tile\.setTint\([^)]+\);/g, 'if (typeof bg3Tile !== "undefined" && bg3Tile) bg3Tile.clearTint();')
    .replace(/if \(typeof bg4Tile !== 'undefined' && bg4Tile\) bg4Tile\.setTint\([^)]+\);/g, hideBg4);

fs.writeFileSync('www/level3.html', code, 'utf8');
fs.writeFileSync('level3.html', code, 'utf8');
console.log('Successfully wired Level 3 Foundry backgrounds into level3.html!');
