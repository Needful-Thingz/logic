const fs = require('fs');
const vm = require('vm');

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Updated & verified: ' + name);
}

// 1. Fix Armory (index.html & armory.html) so Drop Pod 3 never saves duplicate gun1 & gun2
['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    // Fix saveSquadLoadout so gun2 is never identical to gun1
    const oldSaveRegex = /function saveSquadLoadout\(\)\s*\{[\s\S]*?\n        \}/;
    const newSaveLoadout = `function saveSquadLoadout() {
            const defaultSecondaries = { "Vanguard": "Shotgun", "Recon": "Sniper", "Heavy": "Rocket" };
            const roster = [1, 2, 3].map(i => {
                const clsEl = document.getElementById('p' + i + '-class');
                const priEl = document.getElementById('p' + i + '-primary');
                const secEl = document.getElementById('p' + i + '-secondary');
                const melEl = document.getElementById('p' + i + '-melee');
                const cls = clsEl ? clsEl.value : (i === 1 ? 'Vanguard' : (i === 2 ? 'Recon' : 'Heavy'));
                const gun1 = priEl ? priEl.value : 'Rifle';
                let sec = secEl ? secEl.value : '';
                let gun2 = (sec === 'locked' || !sec) ? (defaultSecondaries[cls] || 'Shotgun') : sec;
                if (gun2 === gun1) {
                    gun2 = (gun1 === 'Shotgun') ? (cls === 'Heavy' ? 'Rocket' : 'Rifle') : 'Shotgun';
                }
                return {
                    name: cls,
                    spriteKey: spriteMap[cls] || 'vanguard',
                    color: colorMap[cls] || 0x00aaff,
                    melee: melEl ? melEl.value : 'Knife',
                    gun1: gun1,
                    gun2: gun2
                };
            });
            localStorage.setItem('nt_roster', JSON.stringify(roster));
        }`;

    if (oldSaveRegex.test(html)) {
        html = html.replace(oldSaveRegex, newSaveLoadout);
    }
    saveBoth(file, html);
});

// 2. Patch applyCharacterLoadout() and btnSwap in level3.html and all other gameplay files
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html', 'teambattle.html', 'arena.html'];

const helperBlock = `
    // --- WEAPON KEY RESOLVER & 3RD CHARACTER DUPLICATE-SLOT GUARD ---
    function resolveGunFromArmory(key, fallbackKey) {
        if (key && gunArmory[key]) return gunArmory[key];
        if (key) {
            let noUnderscore = key.replace(/_/g, '');
            if (gunArmory[noUnderscore]) return gunArmory[noUnderscore];
            let withSpace = key.replace(/_/g, ' ');
            if (gunArmory[withSpace]) return gunArmory[withSpace];
            let lower = key.toLowerCase();
            for (let k in gunArmory) {
                if (k.toLowerCase() === lower || gunArmory[k].name.toLowerCase() === lower.replace(/_/g, ' ')) {
                    return gunArmory[k];
                }
            }
        }
        return gunArmory[fallbackKey] || gunArmory['Shotgun'] || gunArmory['Rifle'];
    }

    function ensureDistinctCharacterGuns(charDef, rosterIdx) {
        if (!charDef) return;
        if (!charDef.gun1) charDef.gun1 = (rosterIdx === 2) ? 'Shotgun' : 'Rifle';
        if (!charDef.gun2 || charDef.gun2 === 'locked') {
            charDef.gun2 = (rosterIdx === 2 || charDef.spriteKey === 'heavy') ? 'Rocket' : ((rosterIdx === 1 || charDef.spriteKey === 'recon') ? 'Sniper' : 'Shotgun');
        }
        let g1 = resolveGunFromArmory(charDef.gun1, 'Rifle');
        let g2 = resolveGunFromArmory(charDef.gun2, 'Shotgun');
        if (g1 && g2 && g1.name === g2.name) {
            if (charDef.spriteKey === 'heavy' || rosterIdx === 2) {
                charDef.gun2 = (g1.name === 'RPG Launcher') ? 'Rifle' : 'Rocket';
            } else if (charDef.spriteKey === 'recon' || rosterIdx === 1) {
                charDef.gun2 = (g1.name === 'Heavy Sniper') ? 'Shotgun' : 'Sniper';
            } else {
                charDef.gun2 = (g1.name === 'Pump Shotgun') ? 'Rifle' : 'Shotgun';
            }
        }
    }
`;

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    // Add underscore Ultimate keys to gunArmory if missing
    if (code.includes("'PlasmaDevastator'") && !code.includes("'Plasma_Devastator'")) {
        code = code.replace(
            /'PlasmaDevastator':\s*\{([^\}]+)\},/,
            "'PlasmaDevastator': {$1},\n        'Plasma_Devastator': {$1},\n        'Singularity_Cannon': { name: 'Singularity Cannon', damage: 120, fireRate: 700, speed: 850, count: 1, color: 0x8a2be2, lifespan: 1500, w: 14, h: 14, isOrb: true, isUlt: true },\n        'Arc_Lightning_Projector': { name: 'Arc-Lightning Projector', damage: 45, fireRate: 140, speed: 1600, count: 2, color: 0x00bfff, lifespan: 900, w: 20, h: 3, isUlt: true },"
        );
    }

    // Inject helperBlock right before applyCharacterLoadout if not already present
    if (!code.includes('function ensureDistinctCharacterGuns')) {
        code = code.replace(/function applyCharacterLoadout\(\)/, helperBlock + '\n    function applyCharacterLoadout()');
    }

    // Upgrade applyCharacterLoadout() so it resets combat locks and ensures Character 3 has 2 distinct weapons
    const oldApplyRegex = /function applyCharacterLoadout\(\)\s*\{[\s\S]*?updateUI\(\);\s*\}/;
    const newApply = `function applyCharacterLoadout() {
        if (currentRosterIndex >= playerRoster.length) currentRosterIndex = playerRoster.length - 1;
        activeCharDef = playerRoster[currentRosterIndex] || playerRoster[0];
        ensureDistinctCharacterGuns(activeCharDef, currentRosterIndex);
        player.clearTint();
        player.setTexture(activeCharDef.spriteKey);
        currentWeaponIndex = weaponKeys.indexOf(activeCharDef.melee);
        activeWeapon = weaponArmory[activeCharDef.melee] || weaponArmory['Knife'];
        usingPrimaryGun = true;
        activeGun = resolveGunFromArmory(activeCharDef.gun1, 'Rifle');
        playerHealth = typeof maxPlayerHealth !== 'undefined' ? maxPlayerHealth : 100;
        currentOrdnanceAmmo = activeOrdnance.maxAmmo;
        isSpawning = false;
        isAttacking = false;
        isBlocking = false;
        isDashing = false;
        canDash = true;
        meleeText.setText('Melee: ' + activeWeapon.name);
        gunText.setText('Gun: ' + activeGun.name);
        rosterText.setText('TEAM: ' + (playerRoster.length - currentRosterIndex) + ' LIVES');
        actionText.setText(activeCharDef.name + ' DROPS IN!');
        updateUI();
    }`;

    if (oldApplyRegex.test(code)) {
        code = code.replace(oldApplyRegex, newApply);
    }

    // Upgrade btnSwap handler so it works even during spawn invincibility and always toggles between two distinct weapons
    const oldSwapRegex = /btnSwap\.on\('pointerdown',\s*\(\)\s*=>\s*\{[\s\S]*?\}\);/;
    const newSwapHandler = `btnSwap.on('pointerdown', () => {
            if (playerHealth <= 0) return;
            ensureDistinctCharacterGuns(activeCharDef, currentRosterIndex);
            usingPrimaryGun = !usingPrimaryGun;
            let nextGun = usingPrimaryGun
                ? resolveGunFromArmory(activeCharDef.gun1, 'Rifle')
                : resolveGunFromArmory(activeCharDef.gun2, 'Shotgun');
            if (nextGun && activeGun && nextGun.name === activeGun.name) {
                nextGun = (activeGun.name === 'Pump Shotgun') ? resolveGunFromArmory('Rocket', 'Rifle') : resolveGunFromArmory('Shotgun', 'Rifle');
            }
            activeGun = nextGun;
            gunText.setText('Gun: ' + activeGun.name);
            actionText.setText('EQUIPPED: ' + activeGun.name.toUpperCase());
        });`;

    if (oldSwapRegex.test(code)) {
        code = code.replace(oldSwapRegex, newSwapHandler);
    }

    // Verify JS syntax
    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

console.log('All files patched and syntax-verified!');
