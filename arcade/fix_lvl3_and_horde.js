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
    console.log('Saved & synced: ' + name);
}

// Use the proven working level1.html engine as the clean template
let engineBase = getFile('level1.html') || getFile('level2.html') || getFile('level4.html');
if (!engineBase) {
    console.error('Could not find base level file!');
    process.exit(1);
}

// Ensure unified cyan DASH button is active on the base template
engineBase = engineBase.replace(/this\.this\./g, 'this.');
engineBase = engineBase.replace(/'DEF'/g, "'DASH'").replace(/"DEF"/g, '"DASH"');

// ============================================================================
// 1. BUILD LEVEL 3: THE FOUNDRY ON THE PROVEN WORKING ENGINE
// ============================================================================
let level3Code = engineBase
    .replace(/<title>.*?<\/title>/, '<title>Vanguard X - Level 3: The Foundry</title>')
    // Force all player & shotgun/grunt projectiles in Level 3 to fire cyan/blue rectangular laser bolts
    .replace(/add\.circle\(([^,]+),([^,]+),\s*\d+,\s*0xffaa00\)/g, 'add.rectangle($1,$2,16,4,0x00ffff)')
    .replace(/0xff6600/g, '0x00aaff')
    .replace(/color:\s*0xffaa00/g, 'color: 0x00ffff');

const foundryInjection = `
        // --- LEVEL 3: THE FOUNDRY (CONVEYOR BELTS, MOLTEN LAVA POOLS & SAFE-PLATFORM GRUNTS) ---
        if (typeof bg1Tile !== 'undefined' && bg1Tile) bg1Tile.setTint(0xff9966);
        if (typeof bg2Tile !== 'undefined' && bg2Tile) bg2Tile.setTint(0xff7744);
        if (typeof bg3Tile !== 'undefined' && bg3Tile) bg3Tile.setTint(0xdd5522);
        if (typeof bg4Tile !== 'undefined' && bg4Tile) bg4Tile.setTint(0xaa3311);

        let foundryConveyors = currentScene.physics.add.staticGroup();
        let foundryLavaGroup = currentScene.physics.add.staticGroup();
        let foundryBeltsList = [];
        let foundryLavaLayers = [];

        // Clear default grunts so we place Foundry Grunts strictly on safe solid ground/platforms
        enemiesGroup.getChildren().slice().forEach(e => {
            if (e && e.enemyData && !e.enemyData.isBoss) {
                if (e.enemyData.bars) e.enemyData.bars.destroy();
                if (e.enemyData.hitbox) e.enemyData.hitbox.destroy();
                e.destroy();
            }
        });

        function addFoundryConveyor(cx, cy, width, speed) {
            let belt = currentScene.add.tileSprite(cx, cy, width, 28, 'floorTile');
            belt.setTint(0xffaa44);
            currentScene.physics.add.existing(belt, true);
            belt.beltSpeed = speed;
            foundryConveyors.add(belt);
            foundryBeltsList.push(belt);
        }

        function addFoundryLava(startX, endX) {
            let width = endX - startX;
            let centerX = startX + width / 2;
            let lavaZone = currentScene.add.rectangle(centerX, 376, width, 24, 0xff3300, 0);
            currentScene.physics.add.existing(lavaZone, true);
            foundryLavaGroup.add(lavaZone);

            let lg = currentScene.add.graphics().setDepth(12);
            foundryLavaLayers.push({ g: lg, startX: startX, width: width });

            // Rising molten forge sparks
            let vents = Math.max(3, Math.floor(width / 60));
            for (let i = 0; i < vents; i++) {
                let vx = startX + 25 + i * ((width - 50) / Math.max(1, vents - 1));
                currentScene.time.addEvent({
                    delay: Phaser.Math.Between(220, 480),
                    loop: true,
                    callback: () => {
                        let sx = vx + Phaser.Math.Between(-18, 18);
                        let spark = currentScene.add.circle(sx, 375, Phaser.Math.Between(2, 4), 0xffdd00, 1).setDepth(13);
                        currentScene.tweens.add({
                            targets: spark,
                            y: 320 + Phaser.Math.Between(-25, 10),
                            x: sx + Phaser.Math.Between(-15, 15),
                            alpha: 0,
                            duration: Phaser.Math.Between(450, 750),
                            onComplete: () => spark.destroy()
                        });
                    }
                });
            }
        }

        // Elevated Foundry Platforms & Conveyor Bridges across the sector
        [
            { x: 480,  y: 295, w: 220, speed: 1.6 },
            { x: 1120, y: 275, w: 260, speed: -2.0 },
            { x: 1780, y: 285, w: 260, speed: 1.8 },
            { x: 2420, y: 275, w: 280, speed: -2.2 }
        ].forEach(b => addFoundryConveyor(b.x, b.y, b.w, b.speed));

        // Molten Lava Pits underneath conveyor bridges (jump onto bridges/platforms or DASH across!)
        addFoundryLava(380, 580);
        addFoundryLava(990, 1250);
        addFoundryLava(1650, 1910);
        addFoundryLava(2290, 2550);

        // Colliders for Conveyor Belts & Molten Lava
        currentScene.physics.add.collider([player, enemiesGroup, grenadesGroup], foundryConveyors, (ent, belt) => {
            if (ent.body && ent.body.touching.down && belt.body.touching.up) {
                ent.x += belt.beltSpeed;
            }
        });

        currentScene.physics.add.overlap(player, foundryLavaGroup, () => {
            if (playerHealth > 0 && !isInvincible) {
                if (typeof spawnDamageText === 'function') spawnDamageText(player.x, player.y - 25, 'LAVA!', true, true);
                playerTakeDamage(35, player.x);
                player.body.setVelocityY(-420);
                isInvincible = true;
                currentScene.time.delayedCall(600, () => { isInvincible = false; });
            }
        });

        // Entrenched Foundry Grunts on safe solid ground & elevated platforms
        [260, 720, 860, 1380, 1520, 2040, 2180, 2680, 2820, 2950].forEach(gx => {
            spawnEnemyAt(gx, 180);
        });

        // Animate conveyor treads & waving molten lava surface every frame
        currentScene.time.addEvent({
            delay: 30,
            loop: true,
            callback: () => {
                let now = currentScene.time.now;
                foundryBeltsList.forEach(b => { b.tilePositionX -= b.beltSpeed * 1.5; });
                foundryLavaLayers.forEach(layer => {
                    let g = layer.g;
                    g.clear();
                    g.fillStyle(0x440000, 0.95).fillRect(layer.startX, 368, layer.width, 32);
                    g.fillStyle(0xff4400, 0.92).beginPath().moveTo(layer.startX, 400);
                    for (let x = layer.startX; x <= layer.startX + layer.width; x += 8) {
                        let wy = 366 + Math.sin((x * 0.06) + (now * 0.004)) * 3;
                        g.lineTo(x, wy);
                    }
                    g.lineTo(layer.startX + layer.width, 400).closePath().fillPath();
                    g.lineStyle(2, 0xffdd00, 0.95).beginPath();
                    for (let x = layer.startX; x <= layer.startX + layer.width; x += 8) {
                        let wy = 366 + Math.sin((x * 0.06) + (now * 0.004)) * 3;
                        if (x === layer.startX) g.moveTo(x, wy); else g.lineTo(x, wy);
                    }
                    g.strokePath();
                });

                // Ensure any enemy projectiles in Level 3 are cyan/blue laser bolts
                enemyProjectiles.getChildren().forEach(p => {
                    if (p && p.active && p.fillColor && p.fillColor !== 0x00ffff && p.fillColor !== 0x00aaff) {
                        p.fillColor = 0x00aaff;
                    }
                });
            }
        });

        if (typeof showCenterMessage === 'function') {
            currentScene.time.delayedCall(400, () => showCenterMessage('SECTOR 3: THE FOUNDRY', '#00ffff'));
        }
        applyCharacterLoadout();
`;

level3Code = level3Code.replace(/applyCharacterLoadout\(\);/, foundryInjection);
saveFile('level3.html', level3Code);

// ============================================================================
// 2. BUILD ENDLESS HORDE (arena.html) WITH CONTINUOUS MULTI-WAVE SPAWNER
// ============================================================================
let arenaCode = engineBase
    .replace(/<title>.*?<\/title>/, '<title>Vanguard X - Endless Horde Arena</title>')
    .replace(/const WORLD_WIDTH\s*=\s*\d+;/, 'const WORLD_WIDTH = 1600;');

const endlessInjection = `
        // --- ENDLESS HORDE CONTINUOUS WAVE CONTROLLER ---
        let currentWave = 1;
        let waveTransitioning = false;

        // Completely remove all default campaign grunts & boss so off-screen enemies never block Wave 2+
        if (typeof bossAIEvent !== 'undefined' && bossAIEvent) bossAIEvent.remove();
        if (typeof bossWall !== 'undefined' && bossWall && bossWall.body) {
            bossWall.body.checkCollision.none = true;
            bossWall.setAlpha(0);
        }
        enemiesGroup.getChildren().slice().forEach(e => {
            if (e.enemyData && e.enemyData.bars) e.enemyData.bars.destroy();
            if (e.enemyData && e.enemyData.hitbox) e.enemyData.hitbox.destroy();
            e.destroy();
        });
        enemiesGroup.clear(true, true);

        // Tactical Arena Jump Platforms across the 1600px survival floor
        [320, 640, 960, 1280].forEach((px, idx) => {
            let py = (idx % 2 === 0) ? 265 : 205;
            let p = currentScene.add.tileSprite(px, py, 192, 32, 'floorTile');
            platforms.add(p);
        });

        let waveBanner = currentScene.add.text(400, 92, 'WAVE 1  |  HOSTILES: 0  |  SCORE: 0', {
            fontSize: '15px', fill: '#00ffcc', fontStyle: 'bold', backgroundColor: '#000000'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(30);

        function spawnHordeWave(waveNum) {
            if (playerHealth <= 0) return;
            waveTransitioning = true;
            let count = Math.min(3 + waveNum * 2, 14);
            if (typeof showCenterMessage === 'function') {
                showCenterMessage('HORDE WAVE ' + waveNum + ' (' + count + ' HOSTILES)', '#00ffff');
            }
            for (let i = 0; i < count; i++) {
                currentScene.time.delayedCall(i * 380, () => {
                    if (playerHealth <= 0) return;
                    let sx = Phaser.Math.Between(140, 1460);
                    if (Math.abs(sx - player.x) < 150) {
                        sx = (player.x < 800) ? Phaser.Math.Between(950, 1450) : Phaser.Math.Between(140, 650);
                    }
                    spawnEnemyAt(sx, 70);
                    let list = enemiesGroup.getChildren();
                    let grunt = list[list.length - 1];
                    if (grunt && grunt.body) {
                        grunt.setCollideWorldBounds(true);
                        grunt.x = Phaser.Math.Clamp(grunt.x, 100, 1500);
                    }
                    if (i === count - 1) {
                        currentScene.time.delayedCall(400, () => { waveTransitioning = false; });
                    }
                });
            }
        }

        // Launch Wave 1 immediately on arena boot
        currentScene.time.delayedCall(600, () => {
            spawnHordeWave(1);
        });

        // Active Full-Arena Pursuit AI & Wave Completion Monitor
        currentScene.time.addEvent({
            delay: 400,
            loop: true,
            callback: () => {
                if (playerHealth <= 0) return;

                let activeHostiles = [];
                enemiesGroup.getChildren().slice().forEach(e => {
                    if (!e || !e.active || !e.enemyData) return;
                    if (e.enemyData.isBoss) { e.destroy(); return; }
                    // Clean up any out-of-bounds enemy so waves never stall
                    if (e.y > 420 || e.x < -40 || e.x > 1640) {
                        if (e.enemyData.bars) e.enemyData.bars.destroy();
                        if (e.enemyData.hitbox) e.enemyData.hitbox.destroy();
                        e.destroy();
                        return;
                    }
                    if (e.enemyData.state !== 'dead' && e.enemyData.hp > 0) {
                        activeHostiles.push(e);
                        // Make distant Grunts actively march toward the player across the whole 1600px arena
                        let dist = Phaser.Math.Distance.Between(e.x, e.y, player.x, player.y);
                        if (dist > 320 && !e.enemyData.isStunned && e.enemyData.state !== 'attack' && e.enemyData.state !== 'shoot') {
                            let dir = (player.x > e.x) ? 1 : -1;
                            e.body.setVelocityX(120 * dir);
                            e.setFlipX(dir === -1);
                            e.anims.play('grunt_run_normal', true);
                            if ((e.body.blocked.left || e.body.blocked.right) && e.body.touching.down) {
                                e.body.setVelocityY(-410);
                            }
                        }
                    }
                });

                waveBanner.setText('WAVE ' + currentWave + '  |  HOSTILES: ' + activeHostiles.length + '  |  SCORE: ' + score);

                if (activeHostiles.length === 0 && !waveTransitioning) {
                    waveTransitioning = true;
                    currentWave++;
                    currentOrdnanceAmmo = Math.min(activeOrdnance.maxAmmo, currentOrdnanceAmmo + 1);
                    playerHealth = Math.min(maxPlayerHealth, playerHealth + 20);
                    if (typeof updateUI === 'function') updateUI();
                    currentScene.time.delayedCall(1200, () => {
                        spawnHordeWave(currentWave);
                    });
                }
            }
        });

        applyCharacterLoadout();
`;

arenaCode = arenaCode.replace(/applyCharacterLoadout\(\);/, endlessInjection);
saveFile('arena.html', arenaCode);
