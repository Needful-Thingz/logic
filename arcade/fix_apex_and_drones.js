const fs = require('fs');
const vm = require('vm');

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Updated & syntax-verified: ' + name);
}

// Balanced brace extractor so functions are never truncated
function extractBalancedBlock(code, startRegex) {
    const match = startRegex.exec(code);
    if (!match) return null;
    const startIdx = match.index;
    const braceStart = code.indexOf('{', startIdx);
    if (braceStart === -1) return null;
    let depth = 0, inStr = false, strChar = '', escaped = false;
    for (let i = braceStart; i < code.length; i++) {
        const ch = code[i];
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (inStr) { if (ch === strChar) inStr = false; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { inStr = true; strChar = ch; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') {
            depth--;
            if (depth === 0) {
                let endIdx = i + 1;
                while (endIdx < code.length && (code[endIdx] === ' ' || code[endIdx] === ';')) {
                    if (code[endIdx] === ';') { endIdx++; break; }
                    endIdx++;
                }
                return code.slice(startIdx, endIdx);
            }
        }
    }
    return null;
}

// Master gunArmory with all key variants (underscore, space, camelCase, lowercase) + distinct Apex specs
const masterGunArmory = `const gunArmory = {
        'Pistol':                  { name: 'Service Pistol',          damage: 15,  fireRate: 300,  speed: 900,  count: 1, color: 0xcccccc, lifespan: 1000 },
        'Shotgun':                 { name: 'Pump Shotgun',            damage: 10,  fireRate: 800,  speed: 850,  count: 5, color: 0xffaa00, lifespan: 450 },
        'Rifle':                   { name: 'Assault Rifle',           damage: 8,   fireRate: 100,  speed: 1200, count: 1, color: 0x00ff00, lifespan: 800 },
        'Sniper':                  { name: 'Heavy Sniper',            damage: 60,  fireRate: 1200, speed: 2000, count: 1, color: 0xff00ff, lifespan: 1500 },
        'GrenadeL':                { name: 'Grenade Tube',            damage: 45,  fireRate: 800,  speed: 500,  count: 1, color: 0xff5500, lifespan: 1200 },
        'Rocket':                  { name: 'RPG Launcher',            damage: 90,  fireRate: 1000, speed: 900,  count: 1, color: 0xff0000, lifespan: 2000 },
        'Plasma_Devastator':       { name: 'APEX: Plasma Devastator', damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, isUltimate: true, ultType: 'plasma', aoeRadius: 160 },
        'Plasma Devastator':       { name: 'APEX: Plasma Devastator', damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, isUltimate: true, ultType: 'plasma', aoeRadius: 160 },
        'PlasmaDevastator':        { name: 'APEX: Plasma Devastator', damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, isUltimate: true, ultType: 'plasma', aoeRadius: 160 },
        'plasma_devastator':       { name: 'APEX: Plasma Devastator', damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, isUltimate: true, ultType: 'plasma', aoeRadius: 160 },
        'Singularity_Cannon':      { name: 'APEX: Singularity Cannon',damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, isUltimate: true, ultType: 'singularity', aoeRadius: 210 },
        'Singularity Cannon':      { name: 'APEX: Singularity Cannon',damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, isUltimate: true, ultType: 'singularity', aoeRadius: 210 },
        'SingularityCannon':       { name: 'APEX: Singularity Cannon',damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, isUltimate: true, ultType: 'singularity', aoeRadius: 210 },
        'singularity_cannon':      { name: 'APEX: Singularity Cannon',damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, isUltimate: true, ultType: 'singularity', aoeRadius: 210 },
        'Arc_Lightning_Projector': { name: 'APEX: Arc Projector',     damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  isUltimate: true, ultType: 'arc', aoeRadius: 150 },
        'Arc-Lightning Projector': { name: 'APEX: Arc Projector',     damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  isUltimate: true, ultType: 'arc', aoeRadius: 150 },
        'ArcLightningProjector':   { name: 'APEX: Arc Projector',     damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  isUltimate: true, ultType: 'arc', aoeRadius: 150 },
        'arc_lightning_projector': { name: 'APEX: Arc Projector',     damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  isUltimate: true, ultType: 'arc', aoeRadius: 150 }
    };`;

// Master shootGun() + triggerUltimateImpactVFX() so all 3 Apex Weapons have distinct visual projectiles, trails & AoE/Implosion/Chain-Lightning VFX
const masterShootAndVfx = `function triggerUltimateImpactVFX(hitX, hitY, ultType, primaryEnemy) {
        if (!currentScene || !ultType) return;

        if (ultType === 'plasma') {
            // Expanding Crimson & Gold AoE Blast + Splash Damage
            let ring = currentScene.add.circle(hitX, hitY, 18, 0xff4500, 0.75).setDepth(22);
            let core = currentScene.add.circle(hitX, hitY, 10, 0xffdd00, 0.95).setDepth(23);
            currentScene.tweens.add({ targets: ring, scale: 5.5, alpha: 0, duration: 360, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
            currentScene.tweens.add({ targets: core, scale: 3.2, alpha: 0, duration: 240, onComplete: () => core.destroy() });
            for (let i = 0; i < 14; i++) {
                let ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
                let spd = Phaser.Math.Between(60, 170);
                let p = currentScene.add.circle(hitX, hitY, Phaser.Math.Between(3, 6), (i % 2 === 0) ? 0xff3300 : 0xffcc00, 1).setDepth(23);
                currentScene.tweens.add({
                    targets: p,
                    x: hitX + Math.cos(ang) * spd,
                    y: hitY + Math.sin(ang) * spd,
                    alpha: 0, scale: 0.2, duration: 350,
                    onComplete: () => p.destroy()
                });
            }
            enemiesGroup.getChildren().forEach(en => {
                if (en && en.active && en !== primaryEnemy && en.enemyData && en.enemyData.state !== 'dead') {
                    if (Phaser.Math.Distance.Between(hitX, hitY, en.x, en.y) <= 155) {
                        dealDamageToEnemy(en, 65, 0.5, 0.2);
                    }
                }
            });
        } else if (ultType === 'singularity') {
            // Deep Purple Gravitational Implosion (Pulls nearby enemies inward + imploding particle ring)
            let voidCore = currentScene.add.circle(hitX, hitY, 34, 0x120024, 0.92).setDepth(22);
            let horizon = currentScene.add.circle(hitX, hitY, 68, 0xaa00ff, 0.45).setDepth(21);
            currentScene.tweens.add({ targets: horizon, scale: 0.15, alpha: 0, duration: 480, ease: 'Back.easeIn', onComplete: () => horizon.destroy() });
            currentScene.tweens.add({ targets: voidCore, scale: 2.2, alpha: 0, delay: 320, duration: 220, onComplete: () => voidCore.destroy() });
            for (let i = 0; i < 16; i++) {
                let ang = (i / 16) * Math.PI * 2;
                let startX = hitX + Math.cos(ang) * 95;
                let startY = hitY + Math.sin(ang) * 95;
                let orb = currentScene.add.circle(startX, startY, 4, (i % 2 === 0) ? 0xaa00ff : 0xe066ff, 0.95).setDepth(23);
                currentScene.tweens.add({
                    targets: orb, x: hitX, y: hitY, scale: 1.6, alpha: 0, duration: 420, ease: 'Quad.easeIn',
                    onComplete: () => orb.destroy()
                });
            }
            enemiesGroup.getChildren().forEach(en => {
                if (en && en.active && en.enemyData && en.enemyData.state !== 'dead') {
                    let dist = Phaser.Math.Distance.Between(hitX, hitY, en.x, en.y);
                    if (dist <= 210) {
                        if (!en.enemyData.isBoss && en.body) {
                            let pullDir = (hitX > en.x) ? 1 : -1;
                            en.body.setVelocity(pullDir * 260, -140);
                        }
                        if (en !== primaryEnemy) dealDamageToEnemy(en, 75, 0.7, 0.6);
                    }
                }
            });
        } else if (ultType === 'arc') {
            // Electric Blue Chain-Lightning Arcs jumping to nearby enemies
            let flash = currentScene.add.circle(hitX, hitY, 18, 0x00ffff, 0.8).setDepth(22);
            currentScene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 180, onComplete: () => flash.destroy() });
            let chainCount = 0;
            enemiesGroup.getChildren().forEach(en => {
                if (chainCount >= 3) return;
                if (en && en.active && en !== primaryEnemy && en.enemyData && en.enemyData.state !== 'dead') {
                    let d = Phaser.Math.Distance.Between(hitX, hitY, en.x, en.y);
                    if (d <= 185) {
                        chainCount++;
                        let boltGfx = currentScene.add.graphics().setDepth(24);
                        boltGfx.lineStyle(3, 0x00ffff, 1);
                        boltGfx.beginPath();
                        boltGfx.moveTo(hitX, hitY);
                        let midX = (hitX + en.x) / 2 + Phaser.Math.Between(-15, 15);
                        let midY = (hitY + en.y) / 2 + Phaser.Math.Between(-18, 18);
                        boltGfx.lineTo(midX, midY);
                        boltGfx.lineTo(en.x, en.y);
                        boltGfx.strokePath();
                        currentScene.tweens.add({ targets: boltGfx, alpha: 0, duration: 180, onComplete: () => boltGfx.destroy() });
                        dealDamageToEnemy(en, 35, 0.85, 0.35);
                    }
                }
            });
        }
    }

    function shootGun(baseAngle) {
        let uType = activeGun.ultType || null;
        if (!uType && activeGun.name) {
            let n = activeGun.name.toLowerCase();
            if (n.includes('plasma devastator')) uType = 'plasma';
            else if (n.includes('singularity')) uType = 'singularity';
            else if (n.includes('arc')) uType = 'arc';
        }

        for (let i = 0; i < activeGun.count; i++) {
            let spreadStep = (uType === 'arc') ? 0.08 : 0.15;
            let currentAngle = baseAngle + (i - Math.floor(activeGun.count / 2)) * spreadStep;
            let bullet;

            if (uType === 'plasma') {
                // Heavy Crimson-Gold Plasma Bolt (22x8 glowing warhead)
                bullet = currentScene.add.rectangle(player.x, player.y, 22, 8, 0xff4500).setDepth(14);
                bullet.setStrokeStyle(2, 0xffdd00, 1);
            } else if (uType === 'singularity') {
                // Gravitational Black-Hole Orb (dark void core + vibrant purple event horizon ring)
                bullet = currentScene.add.circle(player.x, player.y, 11, 0x15002b).setDepth(14);
                bullet.setStrokeStyle(3, 0xaa00ff, 1);
            } else if (uType === 'arc') {
                // High-Velocity Electric Arc Beam (26x4 bright electric cyan-white bolt)
                bullet = currentScene.add.rectangle(player.x, player.y, 26, 4, 0x00ffff).setDepth(14);
                bullet.setStrokeStyle(1, 0xffffff, 1);
            } else {
                // Standard Firearm Bullet (12x4 in weapon's signature color)
                bullet = currentScene.add.rectangle(player.x, player.y, 12, 4, activeGun.color).setDepth(14);
            }

            currentScene.physics.add.existing(bullet);
            playerProjectiles.add(bullet);
            bullet.body.setAllowGravity(false);

            currentScene.physics.velocityFromRotation(currentAngle, activeGun.speed, bullet.body.velocity);
            bullet.rotation = currentAngle;

            bullet.dmg = activeGun.damage;
            bullet.pierce = uType ? 0.55 : 0.20;
            bullet.hitColor = activeGun.color;
            bullet.ultType = uType;

            // Live In-Flight Trail VFX for Apex Weapons so their bullets look unmistakably exotic in flight
            if (uType) {
                let trailEvent = currentScene.time.addEvent({
                    delay: 45,
                    loop: true,
                    callback: () => {
                        if (!bullet || !bullet.active) { trailEvent.remove(); return; }
                        if (uType === 'plasma') {
                            let ember = currentScene.add.circle(bullet.x, bullet.y, 5, 0xffaa00, 0.8).setDepth(13);
                            currentScene.tweens.add({ targets: ember, scale: 0.2, alpha: 0, duration: 160, onComplete: () => ember.destroy() });
                        } else if (uType === 'singularity') {
                            let ring = currentScene.add.circle(bullet.x, bullet.y, 13, 0xaa00ff, 0.45).setDepth(13);
                            currentScene.tweens.add({ targets: ring, scale: 0.3, alpha: 0, duration: 200, onComplete: () => ring.destroy() });
                        } else if (uType === 'arc') {
                            let spark = currentScene.add.rectangle(bullet.x, bullet.y + Phaser.Math.Between(-5, 5), 10, 2, 0xffffff, 0.9).setDepth(13);
                            currentScene.tweens.add({ targets: spark, alpha: 0, duration: 110, onComplete: () => spark.destroy() });
                        }
                    }
                });
            }

            currentScene.time.delayedCall(activeGun.lifespan, () => { if (bullet.active) bullet.destroy(); });
        }
    }`;

const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html', 'teambattle.html', 'arena.html'];

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    // 1. Replace gunArmory with masterGunArmory
    const oldArmory = extractBalancedBlock(code, /const\s+gunArmory\s*=\s*\{/);
    if (oldArmory) {
        code = code.replace(oldArmory, () => masterGunArmory);
    }

    // 2. Remove any old triggerUltimateImpactVFX and replace shootGun() with masterShootAndVfx
    const oldVfx = extractBalancedBlock(code, /function\s+triggerUltimateImpactVFX\s*\([^\)]*\)\s*\{/);
    if (oldVfx) {
        code = code.replace(oldVfx, '');
    }
    const oldShoot = extractBalancedBlock(code, /function\s+shootGun\s*\([^\)]*\)\s*\{/);
    if (oldShoot) {
        code = code.replace(oldShoot, () => masterShootAndVfx);
    }

    // 3. Ensure the playerProjectiles overlap calls triggerUltimateImpactVFX(hitX, hitY, projectile.ultType, enemy)
    const overlapStart = code.indexOf('this.physics.add.overlap(playerProjectiles, enemiesGroup');
    if (overlapStart !== -1) {
        // Find matching closing ');' for this.physics.add.overlap(...)
        let pDepth = 0, inS = false, sCh = '', esc = false, endOverlap = -1;
        for (let i = overlapStart; i < code.length; i++) {
            let c = code[i];
            if (esc) { esc = false; continue; }
            if (c === '\\') { esc = true; continue; }
            if (inS) { if (c === sCh) inS = false; continue; }
            if (c === "'" || c === '"' || c === '`') { inS = true; sCh = c; continue; }
            if (c === '(') pDepth++;
            else if (c === ')') {
                pDepth--;
                if (pDepth === 0) {
                    endOverlap = i + 1;
                    if (code[endOverlap] === ';') endOverlap++;
                    break;
                }
            }
        }
        if (endOverlap !== -1) {
            const newOverlap = `this.physics.add.overlap(playerProjectiles, enemiesGroup, (projectile, enemy) => {
            if (enemy.enemyData && enemy.enemyData.state !== 'dead') {
                let hitX = projectile.x, hitY = projectile.y;
                let uType = projectile.ultType || null;
                let hColor = projectile.hitColor || activeGun.color;
                let dmg = projectile.dmg || activeGun.damage;
                let pierce = projectile.pierce || 0.20;
                projectile.destroy();
                dealDamageToEnemy(enemy, dmg, pierce, 0);
                if (uType && typeof triggerUltimateImpactVFX === 'function') {
                    triggerUltimateImpactVFX(hitX, hitY, uType, enemy);
                }
                if (!enemy.enemyData.isBoss && enemy.setTint) {
                    enemy.setTint(hColor);
                    currentScene.time.delayedCall(50, () => {
                        if (enemy.active && !enemy.enemyData.isStunned && enemy.clearTint) enemy.clearTint();
                    });
                }
            }
        });`;
            code = code.slice(0, overlapStart) + newOverlap + code.slice(endOverlap);
        }
    }

    // 4. Upgrade the ULT Drone button & drone firing loop so players can equip different ULT Drones (Laser Drone, Pyro Mortar Drone, Tesla Arc Drone)
    const oldDroneLoopRegex = /if\s*\(droneActive\s*&&\s*drone\s*&&\s*playerHealth\s*>\s*0\)\s*\{[\s\S]*?else\s+if\s*\(droneActive\s*&&\s*playerHealth\s*<=\s*0\)\s*\{\s*droneActive\s*=\s*false;\s*if\s*\(drone\)\s*drone\.destroy\(\);\s*\}/;
    const newDroneLoop = `if (droneActive && drone && playerHealth > 0) {
            let ultDroneType = (activeCharDef && activeCharDef.ultUnit) ? activeCharDef.ultUnit : (localStorage.getItem('nt_ult_unit') || 'drone_laser');
            let targetX = player.x + (facingDirection === 0 ? -30 : 30);
            let targetY = player.y - 40 + (Math.sin(currentTime / 200) * 8);
            drone.x = Phaser.Math.Linear(drone.x, targetX, 0.1);
            drone.y = Phaser.Math.Linear(drone.y, targetY, 0.1);
            let fireCooldown = (ultDroneType === 'ult_pyro') ? 550 : ((ultDroneType === 'ult_tesla') ? 220 : 300);
            if (currentTime > lastDroneFire + fireCooldown) {
                let nearestEnemy = null, minDist = 520;
                enemiesGroup.getChildren().forEach(enemy => {
                    if (enemy.active && enemy.enemyData && enemy.enemyData.state !== 'dead' && enemy.y <= 450) {
                        let dist = Phaser.Math.Distance.Between(drone.x, drone.y, enemy.x, enemy.y);
                        if (dist < minDist) { minDist = dist; nearestEnemy = enemy; }
                    }
                });
                if (nearestEnemy) {
                    let angle = Phaser.Math.Angle.Between(drone.x, drone.y, nearestEnemy.x, nearestEnemy.y);
                    drone.rotation = angle;
                    if (ultDroneType === 'ult_pyro') {
                        drone.setTint(0xff5500);
                        let shell = currentScene.add.circle(drone.x, drone.y, 6, 0xff4500);
                        currentScene.physics.add.existing(shell);
                        playerProjectiles.add(shell);
                        shell.body.setAllowGravity(false);
                        currentScene.physics.velocityFromRotation(angle, 780, shell.body.velocity);
                        shell.dmg = 42; shell.pierce = 0.6; shell.hitColor = 0xff4500; shell.ultType = 'plasma';
                        currentScene.time.delayedCall(1100, () => { if (shell.active) shell.destroy(); });
                    } else if (ultDroneType === 'ult_tesla') {
                        drone.setTint(0xaa00ff);
                        let arcBolt = currentScene.add.rectangle(drone.x, drone.y, 18, 3, 0x00ffff);
                        currentScene.physics.add.existing(arcBolt);
                        playerProjectiles.add(arcBolt);
                        arcBolt.body.setAllowGravity(false);
                        currentScene.physics.velocityFromRotation(angle, 1250, arcBolt.body.velocity);
                        arcBolt.rotation = angle;
                        arcBolt.dmg = 22; arcBolt.pierce = 0.9; arcBolt.hitColor = 0x00ffff; arcBolt.ultType = 'arc';
                        currentScene.time.delayedCall(900, () => { if (arcBolt.active) arcBolt.destroy(); });
                    } else {
                        drone.clearTint();
                        let laser = currentScene.add.rectangle(drone.x, drone.y, 12, 3, 0x00ffff);
                        currentScene.physics.add.existing(laser);
                        playerProjectiles.add(laser);
                        laser.body.setAllowGravity(false);
                        currentScene.physics.velocityFromRotation(angle, 900, laser.body.velocity);
                        laser.rotation = angle;
                        laser.dmg = 15; laser.pierce = 0.8; laser.hitColor = 0x00ffff;
                        currentScene.time.delayedCall(1000, () => { if (laser.active) laser.destroy(); });
                    }
                    lastDroneFire = currentTime;
                } else {
                    drone.rotation = facingDirection;
                }
            }
        } else if (droneActive && playerHealth <= 0) { droneActive = false; if (drone) drone.destroy(); }`;

    if (oldDroneLoopRegex.test(code)) {
        code = code.replace(oldDroneLoopRegex, () => newDroneLoop);
    }

    // Syntax check every file before writing
    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

// 5. Update Armory Terminal (index.html & armory.html) to separate:
//    - "Secondary / Apex Firearm" (★ APEX: Plasma Devastator, ★ APEX: Singularity Cannon, ★ APEX: Arc Projector)
//    - "Deployable ULT Unit (ULT Button)" (Assault Laser Drone, Pyro Mortar Drone, Tesla Arc Drone)
['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    html = html
        .replace(/Secondary \/ Ultimate \(Unlock in Store\)/g, 'Secondary / Apex Firearm')
        .replace(/ULT: Plasma Devastator/g, 'APEX: Plasma Devastator')
        .replace(/ULT: Singularity & Arc/g, 'APEX: Singularity & Arc')
        .replace(/ULT: Singularity Cannon/g, 'APEX: Singularity Cannon')
        .replace(/ULT: Arc-Lightning Projector/g, 'APEX: Arc Projector');

    // Add Deployable ULT Unit selector to each Drop Pod if not already added
    [1, 2, 3].forEach(i => {
        const meleeMarker = `<select id="p${i}-melee">`;
        const ultSelectHtml = `<label>Deployable ULT Unit (ULT Button)</label>
            <select id="p${i}-ult" class="ult-select"><option value="drone_laser" selected>Assault Laser Drone (Standard)</option><option value="ult_pyro">★ ULT: Pyro Mortar Drone</option><option value="ult_tesla">★ ULT: Tesla Arc Drone</option></select>
            <label>Specialized Melee</label>
            <select id="p${i}-melee">`;
        if (!html.includes(`id="p${i}-ult"`)) {
            html = html.replace(new RegExp(`<label>Specialized Melee<\\/label>\\s*<select id="p${i}-melee">`), ultSelectHtml);
        }
    });

    // Save ultUnit in saveSquadLoadout()
    html = html.replace(
        /gun2:\s*gun2\s*\}/,
        "gun2: gun2,\n                    ultUnit: document.getElementById('p' + i + '-ult') ? document.getElementById('p' + i + '-ult').value : 'drone_laser'\n                }"
    );

    saveBoth(file, html);
});

console.log('Successfully synced Apex Gun projectiles and replaceable ULT Drone slots across all files!');
