const fs = require('fs');

function polishArenaFile(filePath, mode) {
    if (!fs.existsSync(filePath)) return;
    let c = fs.readFileSync(filePath, 'utf8');

    // 1. Ensure floor_lvl4.png (guaranteed 32px metallic tech tile) is used as a fallback if floor.png has different dimensions
    c = c.replace("this.load.image('floorTile', 'assets/floor.png');", "this.load.image('floorTile', 'assets/floor_lvl2.png');");

    if (mode === 'pvp1v1') {
        // Clear old Level 4 platforms & conveyors BEFORE building the Proving Grounds 1v1 layout, and use 32px height + real Operator sprites
        const oldBlockRegex = /\/\/ --- 1V1 PROVING GROUNDS: 3-STOCK RIVAL SQUAD DUEL ---[\s\S]*?deployRival\(0\);/;
        const cleanPvpBlock = `// --- 1V1 PROVING GROUNDS: 3-STOCK RIVAL SQUAD DUEL ---
        enemiesGroup.clear(true, true);
        platforms.clear(true, true);
        conveyorGroup.clear(true, true);
        conveyorBelts = [];
        bossActive = false;
        if (boss) boss.destroy();

        this.physics.world.setBounds(0, 0, 1200, 400);
        this.cameras.main.setBounds(0, 0, 1200, 400);

        // Clean 32px native height platforms with aligned hitboxes
        const pFloor = this.add.tileSprite(600, 368, 1200, 32, 'floorTile');
        const pLeft  = this.add.tileSprite(320, 255, 192, 32, 'floorTile');
        const pMid   = this.add.tileSprite(600, 175, 224, 32, 'floorTile');
        const pRight = this.add.tileSprite(880, 255, 192, 32, 'floorTile');
        [pFloor, pLeft, pMid, pRight].forEach(p => {
            platforms.add(p);
            p.body.y += 10;
        });

        const rivalSquad = [
            { name: 'RIVAL VANGUARD (BOT)', key: 'vanguard', tint: 0xff3366, hp: 260, armor: 100 },
            { name: 'RIVAL RECON (BOT)',    key: 'recon',    tint: 0xffaa00, hp: 220, armor: 80  },
            { name: 'RIVAL HEAVY (BOT)',    key: 'heavy',    tint: 0xaa00ff, hp: 320, armor: 140 }
        ];
        let rivalIdx = 0;

        const deployRival = (idx) => {
            let rDef = rivalSquad[idx];
            let rival = currentScene.physics.add.sprite(Math.min(1050, player.x + 360), 140, rDef.key);
            rival.setScale(2).setTint(rDef.tint);
            rival.body.setSize(18, 37);
            rival.body.setOffset(19, 0);
            rival.body.setCollideWorldBounds(true);
            let hitbox = currentScene.add.rectangle(-100, -100, 32, 32, 0xffffff).setAlpha(0);
            currentScene.physics.add.existing(hitbox);
            hitbox.body.setAllowGravity(false);
            let barGraphics = currentScene.add.graphics().setDepth(12);
            rival.enemyData = {
                isBoss: false, spriteKey: rDef.key, hp: rDef.hp, maxHp: rDef.hp,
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
        deployRival(0);`;

        c = c.replace(oldBlockRegex, cleanPvpBlock);

        // Allow Rival Bot to play its own class animations (vanguard/recon/heavy)
        c = c.replace(/enemy\.anims\.play\('grunt_unarmed_idle'/g, "enemy.anims.play((enemy.enemyData.spriteKey || 'grunt') + '_unarmed_idle'");
        c = c.replace(/enemy\.anims\.play\('grunt_run_normal'/g, "enemy.anims.play((enemy.enemyData.spriteKey || 'grunt') + '_run_normal'");
        c = c.replace(/enemy\.anims\.play\('grunt_punch_right'/g, "enemy.anims.play((enemy.enemyData.spriteKey || 'grunt') + '_punch_right'");
        c = c.replace(/enemy\.anims\.play\('grunt_punch_left'/g, "enemy.anims.play((enemy.enemyData.spriteKey || 'grunt') + '_punch_left'");
        c = c.replace(/enemy\.anims\.play\('grunt_die'/g, "enemy.anims.play((enemy.enemyData.spriteKey || 'grunt') + '_die'");
    }

    fs.writeFileSync(filePath, c, 'utf8');
    fs.writeFileSync(filePath.replace(/^www\//, ''), c, 'utf8');
    console.log('Polished platforms & Rival Operator sprites in: ' + filePath);
}

polishArenaFile('www/pvp1v1.html', 'pvp1v1');
polishArenaFile('www/battleroyale.html', 'battleroyale');
