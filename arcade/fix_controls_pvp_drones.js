const fs = require('fs');
const vm = require('vm');

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Synced & verified: ' + name);
}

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

// Read exact button coordinates from level1.html so Level 3 & all modes match Level 1 pixel-for-pixel
const lvl1Path = fs.existsSync('www/level1.html') ? 'www/level1.html' : 'level1.html';
const lvl1Code = fs.existsSync(lvl1Path) ? fs.readFileSync(lvl1Path, 'utf8') : '';

function getBtnCoords(code, varName, defX, defY, defR) {
    const re = new RegExp('(?:const|let|var)\\s+' + varName + '\\s*=\\s*(?:this|currentScene)\\.add\\.circle\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)');
    const m = re.exec(code);
    if (m) return { x: parseInt(m[1], 10), y: parseInt(m[2], 10), r: parseInt(m[3], 10) };
    return { x: defX, y: defY, r: defR };
}

const layout = {
    fire:   getBtnCoords(lvl1Code, 'btnFire',       650, 340, 40),
    jump:   getBtnCoords(lvl1Code, 'btnJump',       740, 340, 40),
    swap:   getBtnCoords(lvl1Code, 'btnSwap',       560, 280, 25),
    dash:   getBtnCoords(lvl1Code, 'btnDefend',     560, 340, 25),
    melee:  getBtnCoords(lvl1Code, 'btnMelee',      620, 270, 25),
    toss:   getBtnCoords(lvl1Code, 'btnToss',       680, 200, 25),
    heavy:  getBtnCoords(lvl1Code, 'btnHeavy',      620, 190, 25),
    ult:    getBtnCoords(lvl1Code, 'specialButton', 750, 200, 30)
};
console.log('  Standardized Control Coordinates from Level 1:', JSON.stringify(layout));

// Clean gunArmory without "APEX:" prefix so HUD names match "Secondary Firearm" options cleanly
const cleanGunArmory = `const gunArmory = {
        'Pistol':                  { name: 'Service Pistol',          damage: 15,  fireRate: 300,  speed: 900,  count: 1, color: 0xcccccc, lifespan: 1000 },
        'Shotgun':                 { name: 'Pump Shotgun',            damage: 10,  fireRate: 800,  speed: 850,  count: 5, color: 0xffaa00, lifespan: 450 },
        'Rifle':                   { name: 'Assault Rifle',           damage: 8,   fireRate: 100,  speed: 1200, count: 1, color: 0x00ff00, lifespan: 800 },
        'Sniper':                  { name: 'Heavy Sniper',            damage: 60,  fireRate: 1200, speed: 2000, count: 1, color: 0xff00ff, lifespan: 1500 },
        'GrenadeL':                { name: 'Grenade Tube',            damage: 45,  fireRate: 800,  speed: 500,  count: 1, color: 0xff5500, lifespan: 1200 },
        'Rocket':                  { name: 'RPG Launcher',            damage: 90,  fireRate: 1000, speed: 900,  count: 1, color: 0xff0000, lifespan: 2000 },
        'Plasma_Devastator':       { name: 'Plasma Devastator',       damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, ultType: 'plasma', aoeRadius: 160 },
        'Plasma Devastator':       { name: 'Plasma Devastator',       damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, ultType: 'plasma', aoeRadius: 160 },
        'PlasmaDevastator':        { name: 'Plasma Devastator',       damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, ultType: 'plasma', aoeRadius: 160 },
        'plasma_devastator':       { name: 'Plasma Devastator',       damage: 150, fireRate: 650,  speed: 1050, count: 1, color: 0xff4500, lifespan: 1400, ultType: 'plasma', aoeRadius: 160 },
        'Singularity_Cannon':      { name: 'Singularity Cannon',      damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, ultType: 'singularity', aoeRadius: 210 },
        'Singularity Cannon':      { name: 'Singularity Cannon',      damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, ultType: 'singularity', aoeRadius: 210 },
        'SingularityCannon':       { name: 'Singularity Cannon',      damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, ultType: 'singularity', aoeRadius: 210 },
        'singularity_cannon':      { name: 'Singularity Cannon',      damage: 185, fireRate: 950,  speed: 750,  count: 1, color: 0xaa00ff, lifespan: 1600, ultType: 'singularity', aoeRadius: 210 },
        'Arc_Lightning_Projector': { name: 'Arc-Lightning Projector', damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  ultType: 'arc', aoeRadius: 150 },
        'Arc-Lightning Projector': { name: 'Arc-Lightning Projector', damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  ultType: 'arc', aoeRadius: 150 },
        'ArcLightningProjector':   { name: 'Arc-Lightning Projector', damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  ultType: 'arc', aoeRadius: 150 },
        'arc_lightning_projector': { name: 'Arc-Lightning Projector', damage: 55,  fireRate: 170,  speed: 1550, count: 2, color: 0x00ffff, lifespan: 850,  ultType: 'arc', aoeRadius: 150 }
    };`;

// Flashy ULT Drone VFX & Combat Logic:
// - Pyro Mortar Drone: lobs glowing pulsing explosive mortar shells with fiery trail that detonate on impact in a multi-ring blast + 140px AoE splash
// - Tesla Arc Drone: fires multi-segment jagged electric lightning bolts straight from the drone + chains lightning arcs to up to 3 nearby enemies
// - Assault Laser Drone: fires twin high-speed cyan precision lasers
const flashyDroneBlock = `if (droneActive && drone && playerHealth > 0) {
            let ultDroneType = (activeCharDef && activeCharDef.ultUnit) ? activeCharDef.ultUnit : (localStorage.getItem('nt_ult_unit') || 'drone_laser');
            let targetX = player.x + (facingDirection === 0 ? -32 : 32);
            let targetY = player.y - 44 + (Math.sin(currentTime / 180) * 8);
            drone.x = Phaser.Math.Linear(drone.x, targetX, 0.12);
            drone.y = Phaser.Math.Linear(drone.y, targetY, 0.12);

            // Ambient Drone Aura Particles so each ULT Drone looks visibly distinct in flight
            if (!drone.lastAura || currentTime > drone.lastAura + 140) {
                drone.lastAura = currentTime;
                if (ultDroneType === 'ult_pyro') {
                    drone.setTint(0xff6600);
                    let spark = currentScene.add.circle(drone.x + Phaser.Math.Between(-8, 8), drone.y + 6, 3, 0xffaa00, 0.85).setDepth(14);
                    currentScene.tweens.add({ targets: spark, y: spark.y + 14, alpha: 0, scale: 0.2, duration: 220, onComplete: () => spark.destroy() });
                } else if (ultDroneType === 'ult_tesla') {
                    drone.setTint(0xbb44ff);
                    let arcG = currentScene.add.graphics().setDepth(16);
                    arcG.lineStyle(2, 0x00ffff, 0.9);
                    arcG.beginPath();
                    let a1 = Phaser.Math.FloatBetween(0, Math.PI * 2);
                    arcG.moveTo(drone.x + Math.cos(a1) * 14, drone.y + Math.sin(a1) * 14);
                    arcG.lineTo(drone.x + Phaser.Math.Between(-6, 6), drone.y + Phaser.Math.Between(-6, 6));
                    arcG.lineTo(drone.x - Math.cos(a1) * 14, drone.y - Math.sin(a1) * 14);
                    arcG.strokePath();
                    currentScene.tweens.add({ targets: arcG, alpha: 0, duration: 110, onComplete: () => arcG.destroy() });
                } else {
                    drone.setTint(0x00ffff);
                }
            }

            let fireCooldown = (ultDroneType === 'ult_pyro') ? 650 : ((ultDroneType === 'ult_tesla') ? 320 : 280);
            if (currentTime > lastDroneFire + fireCooldown) {
                let nearestEnemy = null, minDist = 540;
                enemiesGroup.getChildren().forEach(enemy => {
                    if (enemy && enemy.active && enemy.enemyData && enemy.enemyData.state !== 'dead' && enemy.y <= 450) {
                        let dist = Phaser.Math.Distance.Between(drone.x, drone.y, enemy.x, enemy.y);
                        if (dist < minDist) { minDist = dist; nearestEnemy = enemy; }
                    }
                });
                if (nearestEnemy) {
                    let angle = Phaser.Math.Angle.Between(drone.x, drone.y, nearestEnemy.x, nearestEnemy.y);
                    drone.rotation = angle;

                    if (ultDroneType === 'ult_pyro') {
                        // PYRO MORTAR DRONE: Lobs a glowing explosive mortar warhead with fire trail that detonates on impact!
                        let muzzle = currentScene.add.circle(drone.x, drone.y, 12, 0xffaa00, 0.9).setDepth(18);
                        currentScene.tweens.add({ targets: muzzle, scale: 2, alpha: 0, duration: 150, onComplete: () => muzzle.destroy() });

                        let shell = currentScene.add.circle(drone.x, drone.y, 8, 0xff3300).setDepth(17);
                        shell.setStrokeStyle(3, 0xffee00, 1);
                        currentScene.physics.add.existing(shell);
                        if (typeof playerProjectiles !== 'undefined' && playerProjectiles) playerProjectiles.add(shell);
                        shell.body.setAllowGravity(false);
                        currentScene.physics.velocityFromRotation(angle, 720, shell.body.velocity);
                        shell.dmg = 55;
                        shell.pierce = 0.65;
                        shell.hitColor = 0xff4500;
                        shell.ultType = 'plasma';
                        shell.isMortarDroneShell = true;

                        let trailEvt = currentScene.time.addEvent({
                            delay: 35,
                            loop: true,
                            callback: () => {
                                if (!shell || !shell.active) { trailEvt.remove(); return; }
                                let fireP = currentScene.add.circle(shell.x + Phaser.Math.Between(-3, 3), shell.y + Phaser.Math.Between(-3, 3), 6, 0xff6600, 0.85).setDepth(16);
                                let smokeP = currentScene.add.circle(shell.x, shell.y, 8, 0x333333, 0.45).setDepth(15);
                                currentScene.tweens.add({ targets: fireP, scale: 0.2, alpha: 0, duration: 180, onComplete: () => fireP.destroy() });
                                currentScene.tweens.add({ targets: smokeP, scale: 1.6, alpha: 0, duration: 260, onComplete: () => smokeP.destroy() });
                            }
                        });
                        currentScene.time.delayedCall(1200, () => { if (shell && shell.active) shell.destroy(); });

                    } else if (ultDroneType === 'ult_tesla') {
                        // TESLA ARC DRONE: Fires an instant jagged multi-segment lightning bolt + chains electricity to nearby enemies!
                        let hitTargets = [nearestEnemy];
                        enemiesGroup.getChildren().forEach(en => {
                            if (hitTargets.length >= 4) return;
                            if (en && en.active && en !== nearestEnemy && en.enemyData && en.enemyData.state !== 'dead') {
                                if (Phaser.Math.Distance.Between(nearestEnemy.x, nearestEnemy.y, en.x, en.y) <= 195) {
                                    hitTargets.push(en);
                                }
                            }
                        });

                        let prevX = drone.x, prevY = drone.y;
                        hitTargets.forEach((tgt, idx) => {
                            let boltGfx = currentScene.add.graphics().setDepth(24);
                            // Outer electric blue-violet glow + inner pure white-cyan core
                            let segs = 6;
                            let pts = [{ x: prevX, y: prevY }];
                            for (let s = 1; s < segs; s++) {
                                let t = s / segs;
                                pts.push({
                                    x: prevX + (tgt.x - prevX) * t + Phaser.Math.Between(-16, 16),
                                    y: prevY + (tgt.y - prevY) * t + Phaser.Math.Between(-18, 18)
                                });
                            }
                            pts.push({ x: tgt.x, y: tgt.y });

                            boltGfx.lineStyle(6, 0x8800ff, 0.65);
                            boltGfx.beginPath();
                            pts.forEach((pt, pi) => { if (pi === 0) boltGfx.moveTo(pt.x, pt.y); else boltGfx.lineTo(pt.x, pt.y); });
                            boltGfx.strokePath();

                            boltGfx.lineStyle(2.5, 0x00ffff, 1);
                            boltGfx.beginPath();
                            pts.forEach((pt, pi) => { if (pi === 0) boltGfx.moveTo(pt.x, pt.y); else boltGfx.lineTo(pt.x, pt.y); });
                            boltGfx.strokePath();

                            let shockOrb = currentScene.add.circle(tgt.x, tgt.y, 16, 0x00ffff, 0.85).setDepth(25);
                            currentScene.tweens.add({ targets: shockOrb, scale: 2.2, alpha: 0, duration: 190, onComplete: () => shockOrb.destroy() });
                            currentScene.tweens.add({ targets: boltGfx, alpha: 0, duration: 190, onComplete: () => boltGfx.destroy() });

                            dealDamageToEnemy(tgt, idx === 0 ? 32 : 20, 0.9, 0.45);
                            if (!tgt.enemyData.isBoss && tgt.setTint) {
                                tgt.setTint(0x00ffff);
                                currentScene.time.delayedCall(120, () => { if (tgt.active && !tgt.enemyData.isStunned && tgt.clearTint) tgt.clearTint(); });
                            }
                            prevX = tgt.x;
                            prevY = tgt.y;
                        });

                    } else {
                        // ASSAULT LASER DRONE: Twin high-speed cyan precision laser bolts
                        [-5, 5].forEach(offset => {
                            let lx = drone.x + Math.cos(angle + Math.PI / 2) * offset;
                            let ly = drone.y + Math.sin(angle + Math.PI / 2) * offset;
                            let laser = currentScene.add.rectangle(lx, ly, 16, 3, 0x00ffff).setDepth(16);
                            laser.setStrokeStyle(1, 0xffffff, 1);
                            currentScene.physics.add.existing(laser);
                            if (typeof playerProjectiles !== 'undefined' && playerProjectiles) playerProjectiles.add(laser);
                            laser.body.setAllowGravity(false);
                            currentScene.physics.velocityFromRotation(angle, 1050, laser.body.velocity);
                            laser.rotation = angle;
                            laser.dmg = 12; laser.pierce = 0.8; laser.hitColor = 0x00ffff;
                            currentScene.time.delayedCall(900, () => { if (laser.active) laser.destroy(); });
                        });
                    }
                    lastDroneFire = currentTime;
                } else {
                    drone.rotation = facingDirection;
                }
            }
        } else if (droneActive && playerHealth <= 0) { droneActive = false; if (drone) drone.destroy(); }`;

// Standard HTML DOM Pause Modal (RESUME + ABORT TO ARMORY) for Level 3 and any level missing it
const pauseModalHtml = `
<button id="pauseBtn" onclick="togglePause(true)" style="position:fixed;top:10px;right:14px;z-index:9999;background:rgba(0,20,30,0.88);color:#00ffff;border:2px solid #00ffff;padding:6px 12px;font-weight:bold;font-family:monospace;font-size:13px;border-radius:4px;cursor:pointer;">|| PAUSE</button>
<div id="pauseModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:10000;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:monospace;">
    <div style="border:2px solid #00ffff;background:#0a121a;padding:22px 32px;text-align:center;border-radius:6px;box-shadow:0 0 20px rgba(0,255,255,0.35);">
        <h2 style="color:#00ffff;margin-top:0;letter-spacing:2px;">MISSION PAUSED</h2>
        <button onclick="togglePause(false)" style="display:block;width:220px;margin:12px auto;padding:11px;background:#004455;color:#00ffff;border:1px solid #00ffff;font-family:monospace;font-size:14px;font-weight:bold;cursor:pointer;">RESUME MISSION</button>
        <button onclick="window.location.href='armory.html'" style="display:block;width:220px;margin:12px auto;padding:11px;background:#441111;color:#ff5555;border:1px solid #ff5555;font-family:monospace;font-size:14px;font-weight:bold;cursor:pointer;">ABORT TO ARMORY</button>
    </div>
</div>
<script>
    function togglePause(pauseState) {
        const modal = document.getElementById('pauseModal');
        if (modal) modal.style.display = pauseState ? 'flex' : 'none';
        if (typeof currentScene !== 'undefined' && currentScene) {
            if (currentScene.physics) {
                if (pauseState) currentScene.physics.pause();
                else currentScene.physics.resume();
            }
            if (currentScene.time) {
                currentScene.time.paused = pauseState;
            }
        }
    }
<\/script>
`;

const allGameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html', 'teambattle.html', 'arena.html'];

allGameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    // 1. Clean gunArmory names (remove "APEX:" prefix)
    const oldArmory = extractBalancedBlock(code, /const\s+gunArmory\s*=\s*\{/);
    if (oldArmory) {
        code = code.replace(oldArmory, () => cleanGunArmory);
    }

    // 2. Ensure playerProjectiles & vfx_flare exist in EVERY mode (prevents PvP freeze on first shot!)
    if (!/\bplayerProjectiles\b/.test(code)) {
        code = code.replace(/let\s+enemiesGroup\s*,\s*enemyProjectiles\s*;/, 'let enemiesGroup, enemyProjectiles, playerProjectiles;');
    }
    if (!/playerProjectiles\s*=\s*this\.physics\.add\.group\(\)/.test(code)) {
        code = code.replace(/enemyProjectiles\s*=\s*this\.physics\.add\.group\(\)\s*;/, 'enemyProjectiles = this.physics.add.group();\n        playerProjectiles = this.physics.add.group();');
    }
    if (!code.includes("generateTexture('vfx_flare'")) {
        code = code.replace(
            /dGraphics\.generateTexture\('drone_tex',\s*24,\s*24\);/,
            "dGraphics.generateTexture('drone_tex', 24, 24);\n        let vfxGfx = this.make.graphics({x: 0, y: 0, add: false}); vfxGfx.fillStyle(0xffffff, 1); vfxGfx.fillCircle(4, 4, 4); vfxGfx.generateTexture('vfx_flare', 8, 8);"
        );
    }
    // Guard playerProjectiles.add(...) against any undefined reference
    code = code.replace(/\bplayerProjectiles\.add\(/g, 'if (typeof playerProjectiles !== "undefined" && playerProjectiles) playerProjectiles.add(');

    // Ensure playerProjectiles overlap with enemiesGroup is registered in create() if missing
    if (!code.includes('this.physics.add.overlap(playerProjectiles, enemiesGroup')) {
        const overlapCode = `
        this.physics.add.overlap(playerProjectiles, enemiesGroup, (projectile, enemy) => {
            if (enemy && enemy.active && enemy.enemyData && enemy.enemyData.state !== 'dead') {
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
        code = code.replace(/this\.physics\.add\.overlap\(grenadesGroup,\s*enemiesGroup/, overlapCode + '\n        this.physics.add.overlap(grenadesGroup, enemiesGroup');
    }

    // 3. Enforce identical 8-button positions across Level 3 and all modes
    const btnConfigs = [
        { name: 'btnFire',       text: 'FIRE', cfg: layout.fire },
        { name: 'btnJump',       text: 'JUMP', cfg: layout.jump },
        { name: 'btnSwap',       text: 'SWAP', cfg: layout.swap },
        { name: 'btnDefend',     text: 'DASH', cfg: layout.dash },
        { name: 'btnMelee',      text: 'HIT',  cfg: layout.melee },
        { name: 'btnToss',       text: 'TOSS', cfg: layout.toss },
        { name: 'btnHeavy',      text: 'HVY',  cfg: layout.heavy },
        { name: 'specialButton', text: 'ULT',  cfg: layout.ult }
    ];

    btnConfigs.forEach(b => {
        const circleRe = new RegExp('((?:const|let|var)\\s+' + b.name + '\\s*=\\s*(?:this|currentScene)\\.add\\.circle\\()\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+');
        code = code.replace(circleRe, `$1${b.cfg.x}, ${b.cfg.y}, ${b.cfg.r}`);

        const textRe = new RegExp('((?:this|currentScene)\\.add\\.text\\()\\s*\\d+\\s*,\\s*\\d+(\\s*,\\s*[\'"]' + b.text + '[\'"])');
        code = code.replace(textRe, `$1${b.cfg.x}, ${b.cfg.y}$2`);
    });

    // Align specialGraphics ULT charge ring arc to layout.ult
    code = code.replace(
        /specialGraphics\.arc\(\s*\d+\s*,\s*\d+\s*,\s*\d+/g,
        `specialGraphics.arc(${layout.ult.x}, ${layout.ult.y}, ${layout.ult.r + 6}`
    );

    // 4. Replace instant-redirect || ARMORY button in Level 3 with the standard Pause Modal (RESUME + ABORT TO ARMORY)
    if (file === 'level3.html') {
        code = code.replace(/const\s+btnPause\s*=\s*this\.add\.text\([\s\S]*?btnPause\.on\('pointerdown'[\s\S]*?\}\);\s*/g, '');
        if (!code.includes('id="pauseModal"')) {
            code = code.replace(/<body>/, '<body>\n' + pauseModalHtml);
        }
    }

    // 5. Inject Flashy ULT Drone logic (Explosive Mortar Drone + Chain-Lightning Tesla Arc Drone + Twin Laser Drone)
    const oldDroneRegex = /if\s*\(droneActive\s*&&\s*drone\s*&&\s*playerHealth\s*>\s*0\)\s*\{[\s\S]*?else\s+if\s*\(droneActive\s*&&\s*playerHealth\s*<=\s*0\)\s*\{\s*droneActive\s*=\s*false;\s*if\s*\(drone\)\s*drone\.destroy\(\);\s*\}/;
    if (oldDroneRegex.test(code)) {
        code = code.replace(oldDroneRegex, () => flashyDroneBlock);
    }

    // Verify JS syntax across every inline script
    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

// 6. Clean up Terminal labels in index.html, armory.html, and armoryTerminal.js:
//    - Label secondary gun slot simply as "Secondary Firearm" (no Ultimate / ULT / Apex)
//    - Remove "APEX:" and "ULT:" prefixes from secondary weapon options
//    - Label drone slot as "Ultimate Weapon (ULT)" with "ULT:" drone options
['index.html', 'armory.html', 'armoryTerminal.js'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');

    content = content
        .replace(/Secondary \/ Apex Firearm/g, 'Secondary Firearm')
        .replace(/Secondary \/ Ultimate \(Unlock in Store\)/g, 'Secondary Firearm')
        .replace(/Secondary \/ Ultimate/g, 'Secondary Firearm')
        .replace(/★\s*APEX:\s*/g, '')
        .replace(/APEX:\s*/g, '')
        .replace(/ULT:\s*Plasma Devastator/g, 'Plasma Devastator')
        .replace(/ULT:\s*Singularity & Arc/g, 'Singularity & Arc')
        .replace(/ULT:\s*Singularity Cannon/g, 'Singularity Cannon')
        .replace(/ULT:\s*Arc-Lightning Projector/g, 'Arc-Lightning Projector')
        .replace(/ULT:\s*Arc Projector/g, 'Arc-Lightning Projector')
        .replace(/Deployable ULT Unit \(ULT Button\)/g, 'Ultimate Weapon (ULT)')
        .replace(/Deployable ULT Unit/g, 'Ultimate Weapon (ULT)')
        .replace(/Assault Laser Drone \(Standard\)/g, 'ULT: Assault Laser Drone')
        .replace(/★\s*ULT:\s*Pyro Mortar Drone/g, 'ULT: Pyro Mortar Drone')
        .replace(/★\s*ULT:\s*Tesla Arc Drone/g, 'ULT: Tesla Arc Drone');

    // Also attach onchange listener on .ult-select dropdowns so selecting an Ultimate Weapon Drone saves immediately
    if (content.includes('class="ult-select"') && !content.includes('localStorage.setItem(\'nt_ult_unit\'')) {
        content = content.replace(
            /<\/body>/i,
            `<script>
                document.querySelectorAll('.ult-select').forEach(sel => {
                    sel.addEventListener('change', () => {
                        localStorage.setItem('nt_ult_unit', sel.value);
                        if (typeof saveSquadLoadout === 'function') saveSquadLoadout();
                    });
                });
            <\/script>\n</body>`
        );
    }

    saveBoth(file, content);
});

console.log('All game modes and Terminal labels updated and verified!');
