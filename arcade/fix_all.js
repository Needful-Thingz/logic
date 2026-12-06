const fs = require('fs');

function fixHtmlFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    let c = fs.readFileSync(filePath, 'utf8');

    // 1. Fix accidental double this.this.add.circle
    c = c.replace(/this\.this\.add\.circle/g, 'this.add.circle');

    // 2. Fix Supabase client references so index.html and levels never crash on boot
    c = c.replace(/let\s+supabase\s*=\s*null\s*;/g, 'let supabaseClient = null;');
    c = c.replace(/const\s+supabase\s*=\s*window\.supabase/g, 'const supabaseClient = window.supabase');
    c = c.replace(/if\s*\(\s*supabase\s*\)/g, 'if (supabaseClient)');
    c = c.replace(/if\s*\(\s*supabase\s*&&/g, 'if (supabaseClient &&');
    c = c.replace(/await\s+supabase\./g, 'await supabaseClient.');
    c = c.replace(/supabase\.auth/g, 'supabaseClient.auth');
    c = c.replace(/supabase\.from/g, 'supabaseClient.from');
    c = c.replace(/supabase\.rpc/g, 'supabaseClient.rpc');
    c = c.replace(/supabase\.channel/g, 'supabaseClient.channel');

    // 3. Move SWAP to far right between JUMP and ULT (760, 280)
    c = c.replace(/this\.add\.circle\(\s*\d+,\s*\d+,\s*25,\s*0x8800ff\)/g, 'this.add.circle(760, 280, 25, 0x8800ff)');
    c = c.replace(/this\.add\.text\(\s*\d+,\s*\d+,\s*'SWAP'/g, "this.add.text(760, 280, 'SWAP'");

    // 4. Move DEF directly underneath TOSS (680, 275)
    c = c.replace(/this\.add\.circle\(\s*\d+,\s*\d+,\s*25,\s*0x888888\)/g, 'this.add.circle(680, 275, 25, 0x888888)');
    c = c.replace(/this\.add\.text\(\s*\d+,\s*\d+,\s*'DEF'/g, "this.add.text(680, 275, 'DEF'");

    fs.writeFileSync(filePath, c, 'utf8');
    const rootCopy = filePath.replace(/^www[\/\\]/, '');
    fs.writeFileSync(rootCopy, c, 'utf8');
    console.log('Successfully repaired and updated HUD in: ' + filePath);
}

// Repair index.html and all campaign levels first
['www/index.html', 'www/level1.html', 'www/level2.html', 'www/level3.html', 'www/level4.html'].forEach(fixHtmlFile);

// Rebuild a 100% clean battleroyale.html from the repaired level1.html
if (fs.existsSync('www/level1.html')) {
    let br = fs.readFileSync('www/level1.html', 'utf8');
    br = br.replace('<title>Needful Thingz - Level 1: Scorched Outskirts</title>', '<title>Needful Thingz - The Drop Zone (Battle Royale)</title>');
    br = br.replace(/#121a12/g, '#0b0e17');
    br = br.replace("uiElements.push(this.add.text(400, 20, 'Ready'", "uiElements.push(this.add.text(400, 20, 'DROP ZONE: FLOATING ISLANDS'");
    br = br.replace('WARNING: GOLIATH MECH', 'WARNING: DROP ZONE OVERLORD');
    br = br.replace('SECTOR CLEARED! +500 CR', 'VICTORY ROYALE! +1000 CR');
    br = br.replace('credits: currentBalance + 500', 'credits: currentBalance + 1000');

    const crateCode = `
        const crateSpots = [650, 1350, 2000, 2750, 3650, 4300];
        const ultPool = ['Plasma_Devastator', 'Singularity_Cannon', 'Arc_Lightning_Projector'];
        crateSpots.forEach((cx, idx) => {
            let uKey = ultPool[idx % ultPool.length];
            let crate = this.add.rectangle(cx, 120, 26, 26, 0xffaa00).setDepth(12);
            this.physics.add.existing(crate);
            crate.body.setBounce(0.2);
            crate.body.setCollideWorldBounds(true);
            this.physics.add.collider(crate, platforms);
            this.physics.add.overlap(player, crate, () => {
                if (!crate.active) return;
                activeCharDef.gun2 = uKey;
                usingPrimaryGun = false;
                activeGun = gunArmory[uKey];
                gunText.setText('ULT: ' + activeGun.name);
                showCenterMessage('SCAVENGED: ' + activeGun.name.toUpperCase(), '#00ffff');
                playerHealth = Math.min(maxPlayerHealth, playerHealth + 35);
                crate.destroy();
            });
        });
        applyCharacterLoadout();`;
    br = br.replace('applyCharacterLoadout();', crateCode);
    fs.writeFileSync('www/battleroyale.html', br, 'utf8');
    fs.writeFileSync('battleroyale.html', br, 'utf8');
    console.log('Rebuilt clean www/battleroyale.html');
}

// Create www/arena.html from repaired www/index.html so Endless Horde & Arena links never 404
if (fs.existsSync('www/index.html')) {
    fs.copyFileSync('www/index.html', 'www/arena.html');
    fs.copyFileSync('www/index.html', 'arena.html');
    console.log('Created clean www/arena.html for Endless Horde mode');
}
