const fs = require('fs');

function getFile(name) {
    if (fs.existsSync('www/' + name)) return fs.readFileSync('www/' + name, 'utf8');
    if (fs.existsSync(name)) return fs.readFileSync(name, 'utf8');
    return null;
}

function saveFile(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('Updated & synced: ' + name);
}

// 1. Upgrade DEF to instant DASH across a file's code
function upgradeToUnifiedDashControls(code) {
    if (!code) return code;

    // Fix accidental duplicate calls or supabase conflicts
    code = code.replace(/this\.this\./g, 'this.');

    // Replace DEF button label and color with DASH (cyan/electric blue)
    code = code.replace(/'DEF'/g, "'DASH'");
    code = code.replace(/"DEF"/g, '"DASH"');
    code = code.replace(/0x888888(\)\.setAlpha\(0\.[78]\)\.setInteractive\(\);\s*uiElements\.push\(btnDefend\))/g, '0x00bbff$1');

    // Make btnDefend (now DASH) always executeDash() immediately on tap, even cancelling attack/block
    const oldDefHandlerRegex = /btnDefend\.on\('pointerdown',\s*\(\)\s*=>\s*\{[\s\S]*?\}\);/;
    const newDashHandler = `btnDefend.on('pointerdown', () => {
            if (isSpawning || playerHealth <= 0) return;
            isBlocking = false;
            if (isAttacking) {
                isAttacking = false;
                if (typeof attackActiveTimer !== 'undefined' && attackActiveTimer) attackActiveTimer.remove();
                if (typeof attackRecoveryTimer !== 'undefined' && attackRecoveryTimer) attackRecoveryTimer.remove();
            }
            if (typeof joyStickLeft !== 'undefined') {
                if (joyStickLeft.left) facingDirection = Math.PI;
                else if (joyStickLeft.right) facingDirection = 0;
            }
            if (canDash && !isDashing) {
                executeDash();
            }
        });`;
    code = code.replace(oldDefHandlerRegex, newDashHandler);

    // Upgrade executeDash() so it feels snappy, responsive, and has a fast 800ms cooldown
    const oldExecDashRegex = /function executeDash\(\)\s*\{[\s\S]*?\n    \}/;
    const newExecDash = `function executeDash() {
        isDashing = true; canDash = false; isInvincible = true; isBlocking = false;
        if (typeof actionText !== 'undefined' && actionText) actionText.setText('DASH!');
        player.setAlpha(0.55); player.setTint(0x00ffff);
        let dashDir = (facingDirection === 0) ? 1 : -1;
        if (typeof joyStickLeft !== 'undefined') {
            if (joyStickLeft.left) { dashDir = -1; facingDirection = Math.PI; }
            else if (joyStickLeft.right) { dashDir = 1; facingDirection = 0; }
        }
        player.setFlipX(dashDir === -1);
        player.body.setVelocityY(0);
        player.body.setVelocityX(750 * dashDir);
        let ghost = currentScene.add.rectangle(player.x, player.y, 28, 48, 0x00ffff, 0.45).setDepth(9);
        currentScene.tweens.add({ targets: ghost, alpha: 0, scaleX: 1.5, duration: 220, onComplete: () => ghost.destroy() });
        currentScene.time.delayedCall(240, () => {
            isDashing = false; isInvincible = false;
            if (player && player.active) { player.setAlpha(1); player.clearTint(); }
            if (typeof actionText !== 'undefined' && actionText && playerHealth > 0) actionText.setText('Ready');
        });
        currentScene.time.delayedCall(750, () => { canDash = true; });
    }`;
    if (oldExecDashRegex.test(code)) {
        code = code.replace(oldExecDashRegex, newExecDash);
    }

    return code;
}

// 2. Patch all existing Campaign & PvP files with the unified DASH button + Level 3 cyan laser bolts
const baseFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html'];
baseFiles.forEach(f => {
    let content = getFile(f);
    if (!content) return;
    if (f === 'level3.html') {
        content = content
            .replace(/add\.circle\(([^,]+),([^,]+),\s*\d+,\s*0xffaa00\)/g, 'add.rectangle($1,$2,16,4,0x00ffff)')
            .replace(/0xff6600/g, '0x00aaff')
            .replace(/'Shotgun':\s*\{\s*name:\s*'Pump Shotgun',\s*damage:\s*10,\s*fireRate:\s*800,\s*speed:\s*850,\s*count:\s*5,\s*color:\s*0xffaa00/g, "'Shotgun': { name: 'Pump Shotgun', damage: 12, fireRate: 650, speed: 950, count: 5, color: 0x00ffff");
    }
    content = upgradeToUnifiedDashControls(content);
    saveFile(f, content);
});

// Use level1.html (or level4.html) as the clean engine template so Endless Horde & 3v3 have 100% identical controls & backgrounds
let engineBase = getFile('level1.html') || getFile('level4.html');
if (engineBase) {
    engineBase = upgradeToUnifiedDashControls(engineBase);

    // 3. Build ENDLESS HORDE (arena.html) using the exact same engine, backgrounds, and 8-button DASH controls
    let arenaCode = engineBase
        .replace(/<title>.*?<\/title>/, '<title>Vanguard X - Endless Horde Arena</title>')
        .replace(/const WORLD_WIDTH\s*=\s*\d+;/, 'const WORLD_WIDTH = 1600;');

    const endlessInjection = `
        // --- ENDLESS HORDE WAVE CONTROLLER ---
        let currentWave = 1;
        let hordeKills = 0;
        let waveBanner = currentScene.add.text(400, 92, 'WAVE 1  |  KILLS: 0', { fontSize: '16px', fill: '#00ffcc', fontStyle: 'bold', backgroundColor: '#000000' }).setOrigin(0.5).setScrollFactor(0).setDepth(30);
        if (typeof boss !== 'undefined' && boss && boss.active) { boss.setPosition(-2000, -2000); boss.body.enable = false; }
        if (typeof bossWall !== 'undefined' && bossWall && bossWall.body) { bossWall.body.checkCollision.none = true; bossWall.setAlpha(0); }

        // Extra arena jump platforms across 1600px survival floor
        [320, 640, 960, 1280].forEach((px, idx) => {
            let py = (idx % 2 === 0) ? 265 : 210;
            let p = currentScene.add.tileSprite(px, py, 192, 32, 'floorTile');
            platforms.add(p);
        });

        function spawnHordeWave() {
            if (playerHealth <= 0) return;
            let count = Math.min(3 + currentWave, 10);
            if (typeof showCenterMessage === 'function') showCenterMessage('HORDE WAVE ' + currentWave, '#00ffff');
            for (let i = 0; i < count; i++) {
                currentScene.time.delayedCall(i * 450, () => {
                    if (playerHealth <= 0) return;
                    let sx = Phaser.Math.Between(120, 1480);
                    if (Math.abs(sx - player.x) < 160) sx = (sx + 400) % 1450 + 100;
                    spawnEnemyAt(sx, 80);
                });
            }
        }

        currentScene.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () => {
                if (playerHealth <= 0) return;
                let alive = enemiesGroup.getChildren().filter(e => e.active && e.enemyData && !e.enemyData.isBoss && e.enemyData.state !== 'dead');
                waveBanner.setText('WAVE ' + currentWave + '  |  SCORE: ' + score);
                if (alive.length === 0) {
                    currentWave++;
                    spawnHordeWave();
                }
            }
        });
        applyCharacterLoadout();
    `;
    arenaCode = arenaCode.replace(/applyCharacterLoadout\(\);/, endlessInjection);
    saveFile('arena.html', arenaCode);

    // 4. Build TRUE 6-OPERATOR SIMULTANEOUS 3V3 TEAM BATTLE (teambattle.html, pvp3v3.html, team3v3.html, 3v3.html)
    let teamCode = engineBase
        .replace(/<title>.*?<\/title>/, '<title>Vanguard X - 3v3 Team Battle</title>')
        .replace(/const WORLD_WIDTH\s*=\s*\d+;/, 'const WORLD_WIDTH = 1600;');

    const teamBattleInjection = `
        // --- TRUE 6-OPERATOR ON-SCREEN 3V3 TEAM BATTLE ---
        let blueTeamKills = 0;
        let redTeamKills = 0;
        const TARGET_TEAM_KILLS = 12;
        let matchEnded3v3 = false;

        if (typeof boss !== 'undefined' && boss && boss.active) { boss.setPosition(-2000, -2000); boss.body.enable = false; }
        if (typeof bossWall !== 'undefined' && bossWall && bossWall.body) { bossWall.body.checkCollision.none = true; bossWall.setAlpha(0); }

        // Clear campaign grunts so only the 3 Red Strike Team operators and 2 Blue Allies fight with you on screen
        enemiesGroup.clear(true, true);

        // Tactical 3v3 Multi-Tier Jump Platforms
        [350, 800, 1250].forEach((px, idx) => {
            let py = (idx === 1) ? 215 : 270;
            let p = currentScene.add.tileSprite(px, py, 224, 32, 'floorTile');
            platforms.add(p);
        });

        let scoreBanner3v3 = currentScene.add.text(400, 90, 'BLUE SQUAD: 0/12   vs   RED STRIKE TEAM: 0/12', {
            fontSize: '15px', fill: '#00ffff', fontStyle: 'bold', backgroundColor: '#000000'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(30);

        let alliesGroup = currentScene.physics.add.group();
        currentScene.physics.add.collider(alliesGroup, platforms);

        // Spawn 2 AI/Co-Op Allied Operators on your team (ALLY RECON & ALLY HEAVY) on the same screen
        const allyConfigs = [
            { name: 'ALLY RECON', sprite: 'recon', startX: 180, color: 0x00ffcc },
            { name: 'ALLY HEAVY', sprite: 'heavy', startX: 260, color: 0x00aaff }
        ];

        allyConfigs.forEach(cfg => {
            let ally = currentScene.physics.add.sprite(cfg.startX, 220, cfg.sprite);
            ally.setScale(2);
            ally.setCollideWorldBounds(true);
            ally.body.setSize(18, 37);
            ally.body.setOffset(19, 0);
            ally.allyName = cfg.name;
            ally.spriteKey = cfg.sprite;
            ally.hp = 120;
            ally.maxHp = 120;
            ally.lastShot = 0;
            ally.label = currentScene.add.text(ally.x, ally.y - 48, '★ ' + cfg.name, { fontSize: '11px', fill: '#00ffcc', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(15);
            ally.hpBar = currentScene.add.graphics().setDepth(15);
            alliesGroup.add(ally);
        });

        // Spawn all 3 Enemy Strike Team Operators simultaneously on the same screen
        const redConfigs = [
            { name: 'RIVAL VANGUARD', sprite: 'vanguard', startX: 1150 },
            { name: 'RIVAL RECON',    sprite: 'recon',    startX: 1300 },
            { name: 'RIVAL HEAVY',    sprite: 'heavy',    startX: 1440 }
        ];

        function spawnRedOperator(cfg) {
            if (matchEnded3v3) return;
            let rx = Phaser.Math.Between(950, 1480);
            spawnEnemyAt(rx, 100);
            let children = enemiesGroup.getChildren();
            let rival = children[children.length - 1];
            if (rival && rival.enemyData) {
                rival.setTexture(cfg.sprite);
                rival.rivalSprite = cfg.sprite;
                rival.rivalName = cfg.name;
                rival.enemyData.hp = 110;
                rival.enemyData.maxHp = 110;
                rival.enemyData.armor = 40;
                rival.enemyData.maxArmor = 40;
                rival.nameTag = currentScene.add.text(rival.x, rival.y - 54, cfg.name, { fontSize: '11px', fill: '#ff4444', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(15);
            }
        }

        redConfigs.forEach(cfg => spawnRedOperator(cfg));

        // Real-time 6-operator AI & Score loop
        currentScene.time.addEvent({
            delay: 60,
            loop: true,
            callback: () => {
                if (matchEnded3v3) return;
                let now = currentScene.time.now;

                // Keep 3 active Red Strike Team operators on the field & count kills
                let activeReds = enemiesGroup.getChildren().filter(e => e.active && e.enemyData && !e.enemyData.isBoss);
                activeReds.forEach(r => {
                    if (r.nameTag) {
                        if (r.enemyData.state === 'dead') {
                            if (!r.countedKill) {
                                r.countedKill = true;
                                blueTeamKills++;
                                scoreBanner3v3.setText('BLUE SQUAD: ' + blueTeamKills + '/12   vs   RED STRIKE TEAM: ' + redTeamKills + '/12');
                                r.nameTag.destroy();
                                if (blueTeamKills >= TARGET_TEAM_KILLS && !matchEnded3v3) {
                                    matchEnded3v3 = true;
                                    if (typeof showCenterMessage === 'function') showCenterMessage('3V3 VICTORY! BLUE SQUAD WINS!', '#00ffcc');
                                    currentScene.time.delayedCall(2500, () => { window.location.href = 'debrief.html?status=win&mode=teambattle&score=' + score; });
                                } else {
                                    currentScene.time.delayedCall(2200, () => {
                                        let pick = redConfigs[Phaser.Math.Between(0, redConfigs.length - 1)];
                                        spawnRedOperator(pick);
                                    });
                                }
                            }
                        } else {
                            r.nameTag.setPosition(r.x, r.y - 54);
                        }
                    }
                });

                // Update Allied Operators (patrol, jump platforms, shoot Red operators, and respawn if downed)
                let livingEnemies = activeReds.filter(e => e.enemyData.state !== 'dead');
                alliesGroup.getChildren().forEach(ally => {
                    if (!ally.active) return;
                    ally.label.setPosition(ally.x, ally.y - 48);
                    ally.hpBar.clear();
                    ally.hpBar.fillStyle(0x222222, 1).fillRect(ally.x - 20, ally.y - 38, 40, 5);
                    ally.hpBar.fillStyle(0x00ffcc, 1).fillRect(ally.x - 20, ally.y - 38, 40 * Math.max(0, ally.hp / ally.maxHp), 5);

                    let target = null;
                    let minDist = 9999;
                    livingEnemies.forEach(en => {
                        let d = Phaser.Math.Distance.Between(ally.x, ally.y, en.x, en.y);
                        if (d < minDist) { minDist = d; target = en; }
                    });

                    if (target) {
                        let dir = (target.x > ally.x) ? 1 : -1;
                        ally.setFlipX(dir === -1);
                        if (minDist > 220) {
                            ally.body.setVelocityX(175 * dir);
                            ally.anims.play(ally.spriteKey + '_run_normal', true);
                        } else if (minDist < 110) {
                            ally.body.setVelocityX(-130 * dir);
                            ally.anims.play(ally.spriteKey + '_run_normal', true);
                        } else {
                            ally.body.setVelocityX(0);
                            ally.anims.play(ally.spriteKey + '_unarmed_idle', true);
                        }

                        if ((ally.body.blocked.left || ally.body.blocked.right || target.y < ally.y - 45) && ally.body.touching.down) {
                            ally.body.setVelocityY(-430);
                        }

                        if (minDist < 480 && now > ally.lastShot + 550) {
                            ally.lastShot = now;
                            let ang = Phaser.Math.Angle.Between(ally.x, ally.y, target.x, target.y);
                            let b = currentScene.add.rectangle(ally.x + (dir * 18), ally.y - 4, 14, 4, 0x00ffcc);
                            currentScene.physics.add.existing(b);
                            b.body.setAllowGravity(false);
                            currentScene.physics.velocityFromRotation(ang, 850, b.body.velocity);
                            b.rotation = ang;
                            currentScene.physics.add.overlap(b, enemiesGroup, (bolt, en) => {
                                if (en.active && en.enemyData && en.enemyData.state !== 'dead') {
                                    bolt.destroy();
                                    dealDamageToEnemy(en, 14, 0.25, 0);
                                }
                            });
                            currentScene.time.delayedCall(900, () => { if (b.active) b.destroy(); });
                        }
                    } else {
                        // Follow near player if no enemy is in range
                        let distP = player.x - ally.x;
                        if (Math.abs(distP) > 120) {
                            let d = distP > 0 ? 1 : -1;
                            ally.setFlipX(d === -1);
                            ally.body.setVelocityX(160 * d);
                            ally.anims.play(ally.spriteKey + '_run_normal', true);
                        } else {
                            ally.body.setVelocityX(0);
                            ally.anims.play(ally.spriteKey + '_unarmed_idle', true);
                        }
                    }
                });
            }
        });

        // Enemy projectiles can also hit Allies; if an Ally or Player falls, Red Squad gets +1 point and Ally respawns
        currentScene.physics.add.overlap(alliesGroup, enemyProjectiles, (ally, proj) => {
            proj.destroy();
            ally.hp -= (proj.dmg || 12);
            ally.setTint(0xff0000);
            currentScene.time.delayedCall(120, () => { if (ally.active) ally.clearTint(); });
            if (ally.hp <= 0) {
                redTeamKills++;
                scoreBanner3v3.setText('BLUE SQUAD: ' + blueTeamKills + '/12   vs   RED STRIKE TEAM: ' + redTeamKills + '/12');
                ally.hp = ally.maxHp;
                ally.setPosition(Phaser.Math.Between(120, 350), 60);
                if (redTeamKills >= TARGET_TEAM_KILLS && !matchEnded3v3) {
                    matchEnded3v3 = true;
                    if (typeof showCenterMessage === 'function') showCenterMessage('DEFEAT! RED SQUAD REACHED 12 KILLS', '#ff3300');
                    currentScene.time.delayedCall(2500, () => { window.location.href = 'debrief.html?status=lose&mode=teambattle'; });
                }
            }
        });

        applyCharacterLoadout();
    `;
    teamCode = teamCode.replace(/applyCharacterLoadout\(\);/, teamBattleInjection);
    ['teambattle.html', 'pvp3v3.html', 'team3v3.html', '3v3.html'].forEach(f => saveFile(f, teamCode));
}
