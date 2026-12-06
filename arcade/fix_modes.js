const fs = require('fs');

// 1. Repair level1.html, level2.html, level3.html, and arena.html so joyStickLeft is declared and wired to movement
['www/level1.html', 'www/level2.html', 'www/level3.html', 'www/arena.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // Ensure joyStickLeft is declared in global scope so update() never throws ReferenceError
    if (!c.includes('let joyStickLeft')) {
        c = c.replace('let player,', 'let player, joyStickLeft,');
    }

    // Connect continuous Virtual Joystick X-axis directly to isMovingLeft / isMovingRight inside update()
    const joySync = `
        if (typeof joyStickLeft !== 'undefined' && joyStickLeft) {
            if (joyStickLeft.force >= 4) {
                let cosA = Math.cos(joyStickLeft.rotation);
                if (typeof isMovingLeft !== 'undefined') isMovingLeft = (cosA <= -0.22);
                if (typeof isMovingRight !== 'undefined') isMovingRight = (cosA >= 0.22);
                joyStickLeft.left = (cosA <= -0.22);
                joyStickLeft.right = (cosA >= 0.22);
            } else {
                if (typeof isMovingLeft !== 'undefined') isMovingLeft = false;
                if (typeof isMovingRight !== 'undefined') isMovingRight = false;
                joyStickLeft.left = false;
                joyStickLeft.right = false;
            }
        }
    `;
    if (!c.includes('let cosA = Math.cos(joyStickLeft.rotation);')) {
        c = c.replace('function update() {', 'function update() {\n' + joySync);
    }

    fs.writeFileSync(file, c, 'utf8');
    fs.writeFileSync(file.replace(/^www\//, ''), c, 'utf8');
    console.log('Repaired joystick & update() loop in: ' + file);
});

// 2. Build 100% Clean, Self-Contained 1v1 Proving Grounds (www/pvp1v1.html) from working level4 engine + Level 1 Scenery
let l4 = fs.readFileSync('www/level4.html', 'utf8');

function buildFromCleanEngine(title, bgHex, bannerText, modeType) {
    let code = l4;
    code = code.replace('<title>Needful Thingz - Level 4: Android Assembly Lab</title>', `<title>${title}</title>`);
    code = code.replace('#020a14', bgHex);

    // Swap Level 4 lab assets to Level 1 Outskirts / Proving Grounds scenery
    code = code.replace("this.load.image('bg1', 'assets/bg1_lvl4.png');", "this.load.image('bg1', 'assets/bg1.png');");
    code = code.replace("this.load.image('bg2', 'assets/bg2_lvl4.png');", "this.load.image('bg2', 'assets/bg2.png');");
    code = code.replace("this.load.image('bg3', 'assets/bg3_lvl4.png');", "this.load.image('bg3', 'assets/bg3.png');");
    code = code.replace("this.load.image('floorTile', 'assets/floor_lvl4.png');", "this.load.image('floorTile', 'assets/floor.png');");
    code = code.replace("uiElements.push(this.add.text(400, 20, 'Ready'", `uiElements.push(this.add.text(400, 20, '${bannerText}'`);

    // Replace acid vats with solid tactical arena platforms so PvP & BR have pure combat footing
    code = code.replace(/createBioVat\(\s*(\d+),\s*(\d+)\s*\);/g, "platforms.add(this.add.tileSprite(($1+$2)/2, 360, ($2-$1), 32, 'floorTile'));");

    if (modeType === 'pvp1v1') {
        const rivalArenaSetup = `
        applyCharacterLoadout();
        // --- 1V1 PROVING GROUNDS: 3-STOCK RIVAL SQUAD DUEL ---
        enemiesGroup.clear(true, true);
        bossActive = false;
        this.physics.world.setBounds(0, 0, 1200, 400);
        this.cameras.main.setBounds(0, 0, 1200, 400);
        platforms.add(this.add.tileSprite(600, 360, 1200, 32, 'floorTile'));
        platforms.add(this.add.tileSprite(350, 240, 180, 24, 'floorTile'));
        platforms.add(this.add.tileSprite(600, 175, 200, 24, 'floorTile'));
        platforms.add(this.add.tileSprite(850, 240, 180, 24, 'floorTile'));

        const rivalSquad = [
            { name: 'RIVAL VANGUARD', key: 'vanguard', tint: 0xff3366, hp: 260, armor: 100 },
            { name: 'RIVAL RECON',    key: 'recon',    tint: 0xffaa00, hp: 220, armor: 80  },
            { name: 'RIVAL HEAVY',    key: 'heavy',    tint: 0xaa00ff, hp: 320, armor: 140 }
        ];
        let rivalIdx = 0;

        const deployRival = (idx) => {
            let rDef = rivalSquad[idx];
            let rival = currentScene.physics.add.sprite(Math.min(1050, player.x + 360), 160, 'grunt');
            rival.setScale(2.1).setTint(rDef.tint);
            rival.body.setSize(18, 37);
            rival.body.setOffset(19, 0);
            rival.body.setCollideWorldBounds(true);
            let hitbox = currentScene.add.rectangle(-100, -100, 32, 32, 0xffffff).setAlpha(0);
            currentScene.physics.add.existing(hitbox);
            hitbox.body.setAllowGravity(false);
            let barGraphics = currentScene.add.graphics().setDepth(12);
            rival.enemyData = {
                isBoss: false, hp: rDef.hp, maxHp: rDef.hp,
                armor: rDef.armor, maxArmor: rDef.armor, state: 'idle',
                canAttack: true, isStunned: false, hitbox: hitbox, bars: barGraphics, hasJumped: false
            };
            enemiesGroup.add(rival);
            showCenterMessage(rDef.name + ' DROPS IN! (' + (3 - idx) + ' RIVAL LIVES)', '#ff3366');

            let watchRival = currentScene.time.addEvent({
                delay: 200, loop: true,
                callback: () => {
                    if (rival.enemyData.hp <= 0 && !rival.enemyData.counted) {
                        rival.enemyData.counted = true;
                        watchRival.remove();
                        rivalIdx++;
                        if (rivalIdx < rivalSquad.length) {
                            currentScene.time.delayedCall(1200, () => deployRival(rivalIdx));
                        } else {
                            showCenterMessage('RIVAL SQUAD ELIMINATED! +750 CR', '#00ff88');
                            currentScene.time.delayedCall(2500, () => {
                                window.location.href = 'debrief.html?status=win&mode=pvp1v1&score=' + (score + 2500);
                            });
                        }
                    }
                }
            });
        };
        deployRival(0);
        `;
        code = code.replace('applyCharacterLoadout();', rivalArenaSetup);
        code = code.replace('debrief.html?status=lose&level=4', 'debrief.html?status=lose&mode=pvp1v1');
    } else if (modeType === 'battleroyale') {
        const brCratesSetup = `
        applyCharacterLoadout();
        // --- BATTLE ROYALE SUPPLY CRATES ---
        const crateSpots = [550, 1250, 1950, 2750, 3550, 4450, 5200];
        const ultPool = ['Plasma_Devastator', 'Singularity_Cannon', 'Arc_Lightning_Projector'];
        crateSpots.forEach((cx, idx) => {
            let uKey = ultPool[idx % ultPool.length];
            let crate = this.add.rectangle(cx, 120, 28, 28, 0xffaa00).setStrokeStyle(2, 0xffff00).setDepth(12);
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
                playerHealth = Math.min(100, playerHealth + 35);
                crate.destroy();
            });
        });
        `;
        code = code.replace('applyCharacterLoadout();', brCratesSetup);
        code = code.replace('PROTOTYPE DESTROYED! +1000 CR', 'VICTORY ROYALE! +1000 CR');
        code = code.replace('debrief.html?status=win&level=4', 'debrief.html?status=win&mode=battleroyale');
        code = code.replace('debrief.html?status=lose&level=4', 'debrief.html?status=lose&mode=battleroyale');
    }
    return code;
}

const cleanPvp = buildFromCleanEngine('Needful Thingz - 1v1 Proving Grounds', '#140c1c', '1V1 PROVING GROUNDS: 3-CHAR DUEL', 'pvp1v1');
fs.writeFileSync('www/pvp1v1.html', cleanPvp, 'utf8');
fs.writeFileSync('pvp1v1.html', cleanPvp, 'utf8');
console.log('Built clean, freeze-free www/pvp1v1.html');

const cleanBr = buildFromCleanEngine('Needful Thingz - The Drop Zone (Battle Royale)', '#0b0e17', 'DROP ZONE: BATTLE ROYALE', 'battleroyale');
fs.writeFileSync('www/battleroyale.html', cleanBr, 'utf8');
fs.writeFileSync('battleroyale.html', cleanBr, 'utf8');
console.log('Built clean, freeze-free www/battleroyale.html');
