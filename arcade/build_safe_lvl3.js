const fs = require('fs');

let p1 = fs.existsSync('www/level1.html') ? 'www/level1.html' : 'level1.html';
let engineBase = fs.readFileSync(p1, 'utf8');

// Point preload() directly to the dimension-matched Foundry PNGs
let level3Code = engineBase
    .replace(/<title>.*?<\/title>/, '<title>Vanguard X - Level 3: The Foundry</title>')
    .replace(/assets\/bg1\.png/g, 'assets/bg1_lvl3_ok.png')
    .replace(/assets\/bg2\.png/g, 'assets/bg2_lvl3_ok.png')
    .replace(/assets\/bg3\.png/g, 'assets/bg3_lvl3_ok.png')
    .replace(/assets\/bg4\.png/g, 'assets/bg4_lvl3_ok.png')
    .replace(/assets\/floor\.png/g, 'assets/floor_lvl3_ok.png')
    .replace(/this\.this\./g, 'this.')
    .replace(/'DEF'/g, "'DASH'")
    .replace(/"DEF"/g, '"DASH"')
    .replace(/add\.circle\(([^,]+),([^,]+),\s*\d+,\s*0xffaa00\)/g, 'add.rectangle($1,$2,16,4,0x00ffff)')
    .replace(/0xff6600/g, '0x00aaff')
    .replace(/color:\s*0xffaa00/g, 'color: 0x00ffff');

const foundryInjection = `
        // --- LEVEL 3: THE FOUNDRY (CONVEYOR BELTS, MOLTEN LAVA POOLS & SAFE-PLATFORM GRUNTS) ---
        let foundryConveyors = currentScene.physics.add.staticGroup();
        let foundryLavaGroup = currentScene.physics.add.staticGroup();
        let foundryBeltsList = [];
        let foundryLavaLayers = [];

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

        [
            { x: 480,  y: 295, w: 220, speed: 1.6 },
            { x: 1120, y: 275, w: 260, speed: -2.0 },
            { x: 1780, y: 285, w: 260, speed: 1.8 },
            { x: 2420, y: 275, w: 280, speed: -2.2 }
        ].forEach(b => addFoundryConveyor(b.x, b.y, b.w, b.speed));

        addFoundryLava(380, 580);
        addFoundryLava(990, 1250);
        addFoundryLava(1650, 1910);
        addFoundryLava(2290, 2550);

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

        [260, 720, 860, 1380, 1520, 2040, 2180, 2680, 2820, 2950].forEach(gx => {
            spawnEnemyAt(gx, 180);
        });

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
fs.writeFileSync('www/level3.html', level3Code, 'utf8');
fs.writeFileSync('level3.html', level3Code, 'utf8');
console.log('Saved level3.html with dimension-matched Foundry PNGs!');
