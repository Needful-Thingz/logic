const fs = require('fs');

['www/level3.html', 'level3.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let code = fs.readFileSync(file, 'utf8');

    // Print what preload currently loads
    let preloadMatches = code.match(/this\.load\.image\([^)]+\)/g) || [];
    console.log(file + ' preload images before:', preloadMatches.join(' | '));

    // Force the floorTile key (whether it was bg.floor.png, floor.png, floor_lvl3.png, etc.) to load floor_lvl3_ok.png
    code = code.replace(/this\.load\.image\(\s*['"]floorTile['"]\s*,\s*['"][^'"]+['"]\s*\)/g, "this.load.image('floorTile', 'assets/floor_lvl3_ok.png')");

    // Also ensure every platform in platforms group is visible and full alpha
    if (!code.includes('// --- ENSURE SOLID FOUNDRY FLOOR VISIBILITY ---')) {
        const floorEnsure = `
        // --- ENSURE SOLID FOUNDRY FLOOR VISIBILITY ---
        platforms.getChildren().forEach(p => {
            if (p) {
                p.setVisible(true);
                p.setAlpha(1);
                p.setDepth(5);
                if (p.setTexture) p.setTexture('floorTile');
            }
        });
        `;
        code = code.replace(/applyCharacterLoadout\(\);/, floorEnsure + '\n        applyCharacterLoadout();');
    }

    fs.writeFileSync(file, code, 'utf8');
});
console.log('Successfully wired floorTile -> assets/floor_lvl3_ok.png!');
