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

// Check *_lvl3.png files and print their sizes
['bg1_lvl3.png', 'bg2_lvl3.png', 'bg3_lvl3.png', 'floor_lvl3.png'].forEach(f => {
    let p = fs.existsSync('www/assets/' + f) ? 'www/assets/' + f : (fs.existsSync('assets/' + f) ? 'assets/' + f : null);
    if (p) {
        let stat = fs.statSync(p);
        console.log('Found ' + p + ' (' + Math.round(stat.size / 1024) + ' KB)');
    } else {
        console.log('Warning: ' + f + ' not found, procedural Foundry fallback will cover it.');
    }
});

// Start from the proven working level1.html engine (which booted 100% cleanly on the phone)
let engineBase = getFile('level1.html');
if (!engineBase) {
    console.error('level1.html not found!');
    process.exit(1);
}

// Ensure unified cyan DASH button & blue/cyan laser bolts
let level3Code = engineBase
    .replace(/<title>.*?<\/title>/, '<title>Vanguard X - Level 3: The Foundry</title>')
    .replace(/this\.this\./g, 'this.')
    .replace(/'DEF'/g, "'DASH'")
    .replace(/"DEF"/g, '"DASH"')
    .replace(/add\.circle\(([^,]+),([^,]+),\s*\d+,\s*0xffaa00\)/g, 'add.rectangle($1,$2,16,4,0x00ffff)')
    .replace(/0xff6600/g, '0x00aaff')
    .replace(/color:\s*0xffaa00/g, 'color: 0x00ffff');

const foundryGpuSafeInjection = `
        // --- LEVEL 3: THE FOUNDRY (GPU-SAFE PARALLAX BACKGROUNDS, CONVEYORS & LAVA) ---
        // 1. Hide Level 1's default background TileSprites from currentScene.children
        currentScene.children.list.forEach(child => {
            if (child && child.type === 'TileSprite' && child.texture && ['bg1', 'bg2', 'bg3', 'bg4'].includes(child.texture.key)) {
                child.setVisible(false);
                child.setAlpha(0);
            }
        });

        // 2. Create dark industrial Foundry base sky + 3 viewport-locked 800x400 parallax layers (zero WebGL memory spike)
        let foundrySky = currentScene.add.rectangle(0, 0, 800, 400, 0x1a0904).setOrigin(0, 0).setScrollFactor(0).setDepth(-10);
        let fBg1 = null, fBg2 = null, fBg3 = null;

        function loadGpuSafeBg(url, texKey, depth, originY) {
            let img = new Image();
            img.onload = function() {
                try {
                    let targetH = 400;
                    let ratio = (img.height > 0) ? (targetH / img.height) : 1;
                    let targetW = Math.min(1024, Math.max(256, Math.round(img.width * ratio)));
                    let c = document.createElement('canvas');
                    c.width = targetW;
                    c.height = targetH;
                    let ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0, targetW, targetH);
                    if (currentScene.textures.exists(texKey)) currentScene.textures.remove(texKey);
                    currentScene.textures.addCanvas(texKey, c);
                    let ts = currentScene.add.tileSprite(0, originY === 1 ? 400 : 0, 800, 400, texKey)
                        .setOrigin(0, originY)
                        .setScrollFactor(0)
                        .setDepth(depth);
                    if (texKey === 'f_bg1') fBg1 = ts;
                    if (texKey === 'f_bg2') fBg2 = ts;
                    if (texKey === 'f_bg3') fBg3 = ts;
                } catch (err) {
                    console.warn('Fallback for ' + url, err);
                }
            };
            img.src = url;
        }

        loadGpuSafeBg('assets/bg1_lvl3.png', 'f_bg1', -5, 0);
        loadGpuSafeBg('assets/bg2_lvl3.png', 'f_bg2', -4, 1);
        loadGpuSafeBg('assets/bg3_lvl3.png', 'f_bg3', -3, 1);

        // Also safely downscale floor_lvl3.png to 32x32 and swap onto platforms & conveyors
        let foundryConveyors = currentScene.physics.add.staticGroup();
        let foundryLavaGroup = currentScene.physics.add.staticGroup();
        let foundryBeltsList = [];
        let foundryLavaLayers = [];

        let floorImg = new Image();
        floorImg.onload = function() {
            try {
                let fc = document.createElement('canvas');
                fc.width = 32; fc.height = 32;
                fc.getContext('2d').drawImage(floorImg, 0, 0, 32, 32);
                if (currentScene.textures.exists('f_floor3')) currentScene.textures.remove('f_floor3');
                currentScene.textures.addCanvas('f_floor3', fc);
                platforms.getChildren().forEach(p => { if (p && p.setTexture) p.setTexture('f_floor3'); });
                foundryBeltsList.forEach(b => { if (b && b.setTexture) b.setTexture('f_floor3'); });
            } catch (err) {}
        };
        floorImg.src = 'assets/floor_lvl3.png';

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

        // Elevated Foundry Conveyor Bridges & Molten Lava Pits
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

        // Update parallax scroll, conveyor treads, lava waves & cyan bolts
        currentScene.time.addEvent({
            delay: 30,
            loop: true,
            callback: () => {
                let now = currentScene.time.now;
                let camX = currentScene.cameras.main.scrollX;
                if (fBg1) fBg1.tilePositionX = camX * 0.15;
                if (fBg2) fBg2.tilePositionX = camX * 0.40;
                if (fBg3) fBg3.tilePositionX = camX * 0.70;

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

level3Code = level3Code.replace(/applyCharacterLoadout\(\);/, foundryGpuSafeInjection);
saveFile('level3.html', level3Code);
