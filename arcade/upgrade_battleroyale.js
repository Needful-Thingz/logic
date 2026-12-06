const fs = require('fs');
const vm = require('vm');

// Use the proven working level1.html engine as our clean foundation so all 8 DASH controls, Apex guns & ULT drones work identically
const lvl1Path = fs.existsSync('www/level1.html') ? 'www/level1.html' : 'level1.html';
if (!fs.existsSync(lvl1Path)) {
    console.error('Could not find level1.html!');
    process.exit(1);
}

let brCode = fs.readFileSync(lvl1Path, 'utf8');

// 1. Update Title, Map Width (5600px spread-out arena), and HUD Header
brCode = brCode
    .replace(/<title>.*?<\/title>/, '<title>Vanguard X - The Drop Zone (Battle Royale)</title>')
    .replace(/const\s+WORLD_WIDTH\s*=\s*\d+\s*;/, 'const WORLD_WIDTH = 5600;')
    .replace(/uiElements\.push\(this\.add\.text\(400,\s*20,\s*'Ready'/g, "uiElements.push(this.add.text(400, 20, 'DROP ZONE: BATTLE ROYALE'")
    .replace(/SECTOR CLEARED! \+500 CR/g, 'VICTORY ROYALE! +1000 CR')
    .replace(/credits:\s*currentBalance\s*\+\s*500/g, 'credits: currentBalance + 1000');

// 2. Ensure Level 4 Prototype Android Boss spritesheets are preloaded in preload()
const bossPreload = `
        this.load.spritesheet('boss_idle', 'assets/boss_idle_lvl4.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('boss_run', 'assets/boss_run_lvl4.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('boss_run_shot', 'assets/boss_run-shoot_lvl4.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('boss_jump', 'assets/boss_jump_lvl4.png', { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet('boss_hurt', 'assets/boss_hurt_lvl4.png', { frameWidth: 80, frameHeight: 80 });
`;
if (!brCode.includes("'boss_idle'")) {
    brCode = brCode.replace(
        /this\.load\.spritesheet\('grunt'[^\n]+\n/,
        "$&\n" + bossPreload
    );
}

// 3. Inject Expanded Floating Islands, Tactical Obstacles, Jump Pads, Hazard Trenches,
//    Level 4 Prototype Android Boss, and Universal NT Supply Pods (Lootable by Player, Grunts, Rivals & Android Boss!)
const battleRoyaleInjection = `
        // ============================================================================
        // BATTLE ROYALE: SPREAD-OUT 5600PX FLOATING ISLANDS, OBSTACLES & UNIVERSAL PODS
        // ============================================================================
        let brEnded = false;
        let brAndroidBoss = null;
        let brAndroidSpawned = false;
        let brPodsGroup = currentScene.physics.add.group();
        let brObstaclesGroup = currentScene.physics.add.staticGroup();
        let brJumpPadsGroup = currentScene.physics.add.staticGroup();
        let brHazardsGroup = currentScene.physics.add.staticGroup();
        let brHazardLayers = [];

        // Remove default linear campaign boss & wall so Battle Royale is 100% open-world free roam
        if (typeof bossAIEvent !== 'undefined' && bossAIEvent) bossAIEvent.remove();
        if (typeof bossWall !== 'undefined' && bossWall) {
            if (bossWall.body) bossWall.body.checkCollision.none = true;
            bossWall.setAlpha(0);
            bossWall.setPosition(-3000, -3000);
        }
        enemiesGroup.getChildren().slice().forEach(e => {
            if (e && e.enemyData) {
                if (e.enemyData.bars) e.enemyData.bars.destroy();
                if (e.enemyData.hitbox) e.enemyData.hitbox.destroy();
            }
            if (e) e.destroy();
        });
        enemiesGroup.clear(true, true);

        // Build fallback textures in case any boss sprite is missing
        if (!currentScene.textures.exists('boss_idle')) {
            let bG = currentScene.make.graphics({ x: 0, y: 0, add: false });
            bG.fillStyle(0x9900ff, 1); bG.fillRect(10, 10, 60, 65);
            bG.generateTexture('boss_idle', 80, 80);
            bG.generateTexture('boss_run', 80, 80);
            bG.generateTexture('boss_run_shot', 80, 80);
            bG.generateTexture('boss_jump', 80, 80);
            bG.generateTexture('boss_hurt', 80, 80);
        }

        // Register Level 4 Android Boss animations safely
        const brBossAnims = [
            { key: 'br_boss_idle', tex: 'boss_idle', end: 3, rate: 8, rep: -1 },
            { key: 'br_boss_run', tex: 'boss_run', end: 9, rate: 15, rep: -1 },
            { key: 'br_boss_run_shot', tex: 'boss_run_shot', end: 9, rate: 15, rep: -1 },
            { key: 'br_boss_jump', tex: 'boss_jump', end: 5, rate: 10, rep: -1 },
            { key: 'br_boss_hurt', tex: 'boss_hurt', end: 1, rate: 8, rep: 0 }
        ];
        brBossAnims.forEach(a => {
            if (!currentScene.anims.exists(a.key) && currentScene.textures.exists(a.tex)) {
                let maxF = Math.max(0, currentScene.textures.get(a.tex).frameTotal - 2);
                currentScene.anims.create({
                    key: a.key,
                    frames: currentScene.anims.generateFrameNumbers(a.tex, { start: 0, end: Math.min(a.end, maxF) }),
                    frameRate: a.rate,
                    repeat: a.rep
                });
            }
        });

        // 1. SPREAD-OUT MULTI-TIER FLOATING ISLANDS (Across 5,600px Map)
        const floatingIslands = [
            { x: 420,  y: 285, w: 260 },
            { x: 860,  y: 210, w: 240 },
            { x: 1380, y: 295, w: 280 },
            { x: 1860, y: 185, w: 260 },
            { x: 2380, y: 275, w: 300 },
            { x: 2920, y: 195, w: 260 },
            { x: 3440, y: 290, w: 280 },
            { x: 3980, y: 205, w: 260 },
            { x: 4520, y: 285, w: 300 },
            { x: 5080, y: 215, w: 280 }
        ];
        floatingIslands.forEach(isl => {
            let p = currentScene.add.tileSprite(isl.x, isl.y, isl.w, 28, 'floorTile');
            platforms.add(p);
        });

        // 2. TACTICAL OBSTACLES: Steel Blast Barricades, Kinetic Jump Pads & Bio-Hazard Trenches
        function addBlastBarricade(bx, by, bh) {
            let wall = currentScene.add.rectangle(bx, by, 26, bh, 0x2b3642).setDepth(11);
            wall.setStrokeStyle(2, 0x00ffff, 0.85);
            currentScene.physics.add.existing(wall, true);
            brObstaclesGroup.add(wall);

            // Diagonal hazard caution stripes on barricade
            let stripe = currentScene.add.rectangle(bx, by, 10, bh - 8, 0xffaa00, 0.75).setDepth(12);
        }

        function addKineticJumpPad(jx, jy) {
            let pad = currentScene.add.rectangle(jx, jy, 46, 12, 0x00ffff).setDepth(12);
            pad.setStrokeStyle(2, 0xffffff, 1);
            currentScene.physics.add.existing(pad, true);
            brJumpPadsGroup.add(pad);
            currentScene.tweens.add({ targets: pad, alpha: 0.45, yoyo: true, repeat: -1, duration: 450 });
        }

        function addHazardTrench(startX, endX) {
            let w = endX - startX;
            let cx = startX + w / 2;
            let zone = currentScene.add.rectangle(cx, 378, w, 22, 0x00ffcc, 0);
            currentScene.physics.add.existing(zone, true);
            brHazardsGroup.add(zone);
            let g = currentScene.add.graphics().setDepth(9);
            brHazardLayers.push({ g: g, startX: startX, width: w });
        }

        // Place Blast Barricades across ground sectors and wide floating islands for tactical cover
        [
            { x: 620,  y: 348, h: 52 },
            { x: 1380, y: 256, h: 48 },
            { x: 1620, y: 348, h: 52 },
            { x: 2380, y: 236, h: 48 },
            { x: 2680, y: 348, h: 52 },
            { x: 3440, y: 251, h: 48 },
            { x: 3740, y: 348, h: 52 },
            { x: 4520, y: 246, h: 48 },
            { x: 4820, y: 348, h: 52 }
        ].forEach(b => addBlastBarricade(b.x, b.y, b.h));

        // Place Kinetic Jump Pads to launch players & AI onto high floating islands
        [720, 1720, 2780, 3840, 4920].forEach(jx => addKineticJumpPad(jx, 368));

        // Place Bio-Plasma Hazard Trenches in low valleys
        addHazardTrench(1050, 1230);
        addHazardTrench(2080, 2260);
        addHazardTrench(3120, 3300);
        addHazardTrench(4180, 4360);

        // Colliders for Barricades (solid cover that also blocks bullets!) & Jump Pads
        currentScene.physics.add.collider(player, brObstaclesGroup);
        currentScene.physics.add.collider(enemiesGroup, brObstaclesGroup);
        currentScene.physics.add.collider(grenadesGroup, brObstaclesGroup);
        currentScene.physics.add.collider(brPodsGroup, [platforms, brObstaclesGroup]);

        if (typeof playerProjectiles !== 'undefined' && playerProjectiles) {
            currentScene.physics.add.collider(playerProjectiles, brObstaclesGroup, (proj) => {
                let spark = currentScene.add.circle(proj.x, proj.y, 8, 0x00ffff, 0.85).setDepth(20);
                currentScene.tweens.add({ targets: spark, scale: 1.8, alpha: 0, duration: 150, onComplete: () => spark.destroy() });
                proj.destroy();
            });
        }
        currentScene.physics.add.collider(enemyProjectiles, brObstaclesGroup, (proj) => {
            let spark = currentScene.add.circle(proj.x, proj.y, 8, 0xffaa00, 0.85).setDepth(20);
            currentScene.tweens.add({ targets: spark, scale: 1.8, alpha: 0, duration: 150, onComplete: () => spark.destroy() });
            proj.destroy();
        });

        currentScene.physics.add.overlap(player, brJumpPadsGroup, () => {
            if (player.body.velocity.y >= -100) {
                player.body.setVelocityY(-640);
                jumps = 1;
                if (typeof actionText !== 'undefined' && actionText) actionText.setText('KINETIC BOOST!');
            }
        });

        currentScene.physics.add.overlap(enemiesGroup, brJumpPadsGroup, (en) => {
            if (en && en.active && en.body && en.body.velocity.y >= -100) {
                en.body.setVelocityY(-610);
            }
        });

        currentScene.physics.add.overlap(player, brHazardsGroup, () => {
            if (playerHealth > 0 && !isInvincible) {
                if (typeof spawnDamageText === 'function') spawnDamageText(player.x, player.y - 25, 'PLASMA VAT!', true, true);
                playerTakeDamage(28, player.x);
                player.body.setVelocityY(-440);
                isInvincible = true;
                currentScene.time.delayedCall(650, () => { isInvincible = false; });
            }
        });

        // 3. REALISTIC METALLIC "NT" SUPPLY PODS (Lootable by Player, Grunts, Rivals & Android Boss!)
        function spawnNtSupplyPod(dropX, dropY) {
            const podTypes = [
                { type: 'apex',   led: 0xffaa00, ultKey: 'Plasma_Devastator',       label: 'PLASMA DEVASTATOR' },
                { type: 'apex',   led: 0xaa00ff, ultKey: 'Singularity_Cannon',      label: 'SINGULARITY CANNON' },
                { type: 'apex',   led: 0x00ffff, ultKey: 'Arc_Lightning_Projector', label: 'ARC-LIGHTNING PROJECTOR' },
                { type: 'health', led: 0x00ff44, label: 'MEDKIT +40 HP' },
                { type: 'armor',  led: 0x00bbff, label: 'KEVLAR PLATING' },
                { type: 'speed',  led: 0xffee00, label: 'OVERDRIVE SPEED' }
            ];
            let spec = podTypes[Phaser.Math.Between(0, podTypes.length - 1)];

            // Multi-layered metallic military drop capsule with stenciled "NT" (no floating header text)
            let pod = currentScene.add.container(dropX, dropY).setDepth(13);
            let outerHull = currentScene.add.rectangle(0, 0, 32, 36, 0x1e242b);
            outerHull.setStrokeStyle(2, 0x6b7785, 1);
            let topCap = currentScene.add.rectangle(0, -14, 28, 6, 0x3b444f);
            let botCap = currentScene.add.rectangle(0, 14, 28, 6, 0x3b444f);
            let ledStrip = currentScene.add.rectangle(0, -6, 22, 4, spec.led);
            let ntStencil = currentScene.add.text(0, 5, 'NT', {
                fontSize: '11px', fill: '#cfd8dc', fontFamily: 'monospace', fontStyle: 'bold'
            }).setOrigin(0.5);

            pod.add([outerHull, topCap, botCap, ledStrip, ntStencil]);
            currentScene.physics.add.existing(pod);
            pod.body.setSize(32, 36);
            pod.body.setOffset(-16, -18);
            pod.body.setBounce(0.25);
            pod.body.setCollideWorldBounds(true);
            pod.podSpec = spec;
            brPodsGroup.add(pod);

            // Subtle LED pulse
            currentScene.tweens.add({ targets: ledStrip, alpha: 0.35, yoyo: true, repeat: -1, duration: 500 });
        }

        // Apply NT Supply Pod buff to the PLAYER
        currentScene.physics.add.overlap(player, brPodsGroup, (p, pod) => {
            if (!pod || !pod.active || !pod.podSpec) return;
            let spec = pod.podSpec;
            let px = pod.x, py = pod.y;
            pod.destroy();

            let ring = currentScene.add.circle(px, py, 24, spec.led, 0.75).setDepth(22);
            currentScene.tweens.add({ targets: ring, scale: 2.2, alpha: 0, duration: 280, onComplete: () => ring.destroy() });

            if (spec.type === 'apex') {
                activeCharDef.gun2 = spec.ultKey;
                usingPrimaryGun = false;
                activeGun = gunArmory[spec.ultKey] || activeGun;
                gunText.setText('Gun: ' + activeGun.name);
                if (typeof showCenterMessage === 'function') showCenterMessage('SCAVENGED: ' + spec.label, '#00ffff');
            } else if (spec.type === 'health') {
                playerHealth = Math.min(typeof maxPlayerHealth !== 'undefined' ? maxPlayerHealth : 100, playerHealth + 40);
                if (typeof showCenterMessage === 'function') showCenterMessage('NT MEDKIT: +40 HP', '#00ff44');
            } else if (spec.type === 'armor') {
                playerHealth = Math.min((typeof maxPlayerHealth !== 'undefined' ? maxPlayerHealth : 100) + 35, playerHealth + 35);
                if (typeof showCenterMessage === 'function') showCenterMessage('NT ARMOR REINFORCED!', '#00bbff');
            } else if (spec.type === 'speed') {
                player.brSpeedBoost = true;
                player.setTint(0xffee00);
                if (typeof showCenterMessage === 'function') showCenterMessage('NT OVERDRIVE SPEED!', '#ffee00');
                currentScene.time.delayedCall(6000, () => {
                    player.brSpeedBoost = false;
                    if (player && player.active) player.clearTint();
                });
            }
        });

        // Apply NT Supply Pod buff to ENEMY GRUNTS, RIVALS & THE LEVEL 4 ANDROID BOSS!
        currentScene.physics.add.overlap(enemiesGroup, brPodsGroup, (enemy, pod) => {
            if (!enemy || !enemy.active || !enemy.enemyData || enemy.enemyData.state === 'dead') return;
            if (!pod || !pod.active || !pod.podSpec) return;
            let spec = pod.podSpec;
            let px = pod.x, py = pod.y;
            pod.destroy();

            let isBoss = !!enemy.enemyData.isBoss;
            let unitLabel = isBoss ? 'PROTOTYPE ANDROID' : 'RIVAL COMBATANT';

            let ring = currentScene.add.circle(px, py, 28, spec.led, 0.85).setDepth(22);
            currentScene.tweens.add({ targets: ring, scale: 2.5, alpha: 0, duration: 320, onComplete: () => ring.destroy() });

            if (spec.type === 'apex') {
                enemy.enemyData.apexWeapon = spec.ultKey;
                enemy.enemyData.apexColor = spec.led;
                if (enemy.setTint) enemy.setTint(spec.led);
                if (typeof showCenterMessage === 'function') {
                    showCenterMessage(unitLabel + ' GRABBED ' + spec.label + '!', '#ff5500');
                }
            } else if (spec.type === 'health') {
                let heal = isBoss ? 250 : 40;
                enemy.enemyData.hp = Math.min(enemy.enemyData.maxHp, enemy.enemyData.hp + heal);
                if (typeof spawnDamageText === 'function') spawnDamageText(enemy.x, enemy.y - 35, '+' + heal + ' HP', false, false);
            } else if (spec.type === 'armor') {
                let arm = isBoss ? 150 : 30;
                enemy.enemyData.armor = Math.min(enemy.enemyData.maxArmor, enemy.enemyData.armor + arm);
                if (typeof spawnDamageText === 'function') spawnDamageText(enemy.x, enemy.y - 35, '+' + arm + ' ARMOR', false, false);
            } else if (spec.type === 'speed') {
                enemy.enemyData.speedMult = 1.5;
                if (enemy.setTint) enemy.setTint(0xffee00);
                currentScene.time.delayedCall(6000, () => {
                    if (enemy && enemy.active && enemy.enemyData) {
                        enemy.enemyData.speedMult = 1.0;
                        if (enemy.clearTint) enemy.clearTint();
                    }
                });
            }
        });

        // Initial spread-out Supply Pods across the 5,600px map + air-drop timer every 9 seconds
        [520, 1280, 2020, 2840, 3620, 4420, 5150].forEach(sx => spawnNtSupplyPod(sx, 70));
        currentScene.time.addEvent({
            delay: 9000,
            loop: true,
            callback: () => {
                if (brEnded || brPodsGroup.countActive(true) >= 9) return;
                let dropX = Phaser.Math.Between(250, 5350);
                spawnNtSupplyPod(dropX, 40);
            }
        });

        // 4. SPAWN SPREAD-OUT RIVAL COMBATANTS (Natural Sprite Colors, No Artificial Tints)
        [680, 1340, 1920, 2450, 3020, 3560, 4120, 4680, 5240].forEach(rx => {
            spawnEnemyAt(rx, 140);
            let list = enemiesGroup.getChildren();
            let rival = list[list.length - 1];
            if (rival && rival.enemyData) {
                rival.enemyData.hp = 85;
                rival.enemyData.maxHp = 85;
                rival.enemyData.armor = 30;
                rival.enemyData.maxArmor = 30;
                rival.enemyData.speedMult = 1.0;
                rival.clearTint();
            }
        });

        // 5. AIR-DROP THE LEVEL 4 PROTOTYPE ANDROID BOSS INTO THE BATTLE ROYALE ARENA
        function spawnBrAndroidBoss() {
            if (brAndroidSpawned || brEnded) return;
            brAndroidSpawned = true;
            let dropX = Phaser.Math.Clamp(player.x + 420, 600, 5000);
            brAndroidBoss = currentScene.physics.add.sprite(dropX, 60, 'boss_idle');
            brAndroidBoss.setScale(2.1);
            brAndroidBoss.body.setSize(30, 65);
            brAndroidBoss.body.setOffset(25, 15);
            brAndroidBoss.body.setCollideWorldBounds(true);
            brAndroidBoss.enemyData = {
                isBoss: true,
                hp: 1400,
                maxHp: 1400,
                armor: 450,
                maxArmor: 450,
                state: 'chase',
                isStunned: false,
                actionTimer: 0,
                lastShot: 0,
                lastMelee: 0,
                speedMult: 1.0,
                apexWeapon: null
            };
            enemiesGroup.add(brAndroidBoss);
            if (currentScene.anims.exists('br_boss_run')) brAndroidBoss.anims.play('br_boss_run', true);
            if (typeof showCenterMessage === 'function') {
                showCenterMessage('WARNING: PROTOTYPE ANDROID DROPPED IN!', '#ff00ff');
            }
        }

        currentScene.time.delayedCall(6000, spawnBrAndroidBoss);

        // 6. BATTLE ROYALE LIVE AI, POD-RACING, ANDROID BOSS LOOP & VICTORY CHECKER
        let brStatusBanner = currentScene.add.text(400, 90, 'HOSTILES REMAINING: 10', {
            fontSize: '15px', fill: '#00ffff', fontStyle: 'bold', backgroundColor: '#000000'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(30);

        currentScene.time.addEvent({
            delay: 40,
            loop: true,
            callback: () => {
                if (brEnded) return;
                let now = currentScene.time.now;

                // Speed boost upkeep for player
                if (player && player.brSpeedBoost && player.body) {
                    if (joyStickLeft.left) player.body.setVelocityX(-390);
                    else if (joyStickLeft.right) player.body.setVelocityX(390);
                }

                // Render glowing Bio-Plasma hazard trenches
                brHazardLayers.forEach(layer => {
                    let g = layer.g;
                    g.clear();
                    g.fillStyle(0x002233, 0.95).fillRect(layer.startX, 368, layer.width, 32);
                    g.fillStyle(0x00ffcc, 0.85).beginPath().moveTo(layer.startX, 400);
                    for (let x = layer.startX; x <= layer.startX + layer.width; x += 8) {
                        let wy = 366 + Math.sin((x * 0.06) + (now * 0.004)) * 3;
                        g.lineTo(x, wy);
                    }
                    g.lineTo(layer.startX + layer.width, 400).closePath().fillPath();
                });

                // Make Enemy Grunts race toward nearby NT Supply Pods & fire Apex projectiles if armed!
                let aliveEnemies = 0;
                enemiesGroup.getChildren().forEach(en => {
                    if (!en || !en.active || !en.enemyData || en.enemyData.state === 'dead') return;
                    aliveEnemies++;

                    if (!en.enemyData.isBoss) {
                        // Check if an unclaimed NT Supply Pod is within 240px — race to grab it!
                        let closestPod = null, bestPodDist = 240;
                        brPodsGroup.getChildren().forEach(pod => {
                            if (pod && pod.active) {
                                let d = Phaser.Math.Distance.Between(en.x, en.y, pod.x, pod.y);
                                if (d < bestPodDist) { bestPodDist = d; closestPod = pod; }
                            }
                        });
                        if (closestPod && !en.enemyData.isStunned) {
                            let pDir = (closestPod.x > en.x) ? 1 : -1;
                            en.body.setVelocityX(145 * (en.enemyData.speedMult || 1.0) * pDir);
                            en.setFlipX(pDir === -1);
                            if ((en.body.blocked.left || en.body.blocked.right || closestPod.y < en.y - 35) && en.body.touching.down) {
                                en.body.setVelocityY(-430);
                            }
                        }

                        // If this Rival grabbed an Apex Weapon pod, fire Apex blasts at the player!
                        if (en.enemyData.apexWeapon && playerHealth > 0) {
                            en.enemyData.lastApexShot = en.enemyData.lastApexShot || 0;
                            let dPlayer = Phaser.Math.Distance.Between(en.x, en.y, player.x, player.y);
                            if (dPlayer < 450 && now > en.enemyData.lastApexShot + 1100) {
                                en.enemyData.lastApexShot = now;
                                let dir = (player.x > en.x) ? 1 : -1;
                                let col = en.enemyData.apexColor || 0xff4500;
                                let bolt = (en.enemyData.apexWeapon === 'Singularity_Cannon')
                                    ? currentScene.add.circle(en.x + dir * 24, en.y, 10, 0x15002b).setStrokeStyle(3, 0xaa00ff, 1)
                                    : currentScene.add.rectangle(en.x + dir * 24, en.y, 20, 6, col);
                                currentScene.physics.add.existing(bolt);
                                enemyProjectiles.add(bolt);
                                bolt.body.setAllowGravity(false);
                                bolt.body.setVelocityX(dir * 620);
                                bolt.dmg = 22;
                                currentScene.time.delayedCall(1800, () => { if (bolt.active) bolt.destroy(); });
                            }
                        }
                    }
                });

                // Update Level 4 Prototype Android Boss AI (Chase, Jump, Run-Shoot, Pod-Racing & Apex Fire)
                if (brAndroidBoss && brAndroidBoss.active && brAndroidBoss.enemyData && brAndroidBoss.enemyData.state !== 'dead') {
                    let bData = brAndroidBoss.enemyData;
                    let targetX = player.x;

                    // If an NT Supply Pod is within 280px of the Android Boss, he prioritizes grabbing it!
                    let bossTargetPod = null, bestBossPodDist = 280;
                    brPodsGroup.getChildren().forEach(pod => {
                        if (pod && pod.active) {
                            let d = Phaser.Math.Distance.Between(brAndroidBoss.x, brAndroidBoss.y, pod.x, pod.y);
                            if (d < bestBossPodDist) { bestBossPodDist = d; bossTargetPod = pod; }
                        }
                    });
                    if (bossTargetPod) targetX = bossTargetPod.x;

                    let distToTarget = Math.abs(brAndroidBoss.x - targetX);
                    let bossDir = (targetX > brAndroidBoss.x) ? 1 : -1;
                    let spdMult = bData.speedMult || 1.0;

                    if (bData.state !== 'jump') brAndroidBoss.setFlipX(bossDir === -1);

                    if (bData.state === 'jump') {
                        if (brAndroidBoss.body.blocked.down && brAndroidBoss.body.velocity.y >= 0) {
                            bData.state = 'chase';
                            brAndroidBoss.body.setVelocityX(0);
                            bData.actionTimer = now + 200;
                        }
                    }

                    if (now > bData.actionTimer && bData.state !== 'jump' && brAndroidBoss.body.blocked.down) {
                        let r = Math.random();
                        if (!bossTargetPod && distToTarget < 190 && r < 0.5) {
                            bData.state = 'jump';
                            brAndroidBoss.body.setVelocityY(-540);
                            brAndroidBoss.body.setVelocityX(bossDir * -380 * spdMult);
                            if (currentScene.anims.exists('br_boss_jump')) brAndroidBoss.anims.play('br_boss_jump', true);
                            bData.actionTimer = now + 2600;
                        } else if (distToTarget > 260 || r < 0.45) {
                            bData.state = 'run_gun';
                            if (currentScene.anims.exists('br_boss_run_shot')) brAndroidBoss.anims.play('br_boss_run_shot', true);
                            bData.actionTimer = now + 1800;
                        } else {
                            bData.state = 'chase';
                            if (currentScene.anims.exists('br_boss_run')) brAndroidBoss.anims.play('br_boss_run', true);
                            bData.actionTimer = now + 1400;
                        }
                    }

                    // Jump over Steel Blast Barricades if blocked while chasing
                    if ((brAndroidBoss.body.blocked.left || brAndroidBoss.body.blocked.right) && brAndroidBoss.body.blocked.down) {
                        brAndroidBoss.body.setVelocityY(-520);
                    }

                    if (bData.state === 'chase') {
                        brAndroidBoss.body.setVelocityX(bossDir * 265 * spdMult);
                    } else if (bData.state === 'run_gun') {
                        brAndroidBoss.body.setVelocityX(bossDir * 175 * spdMult);
                        if (now > bData.lastShot + 340 && playerHealth > 0) {
                            bData.lastShot = now;
                            let pDir = (player.x > brAndroidBoss.x) ? 1 : -1;
                            let proj;
                            if (bData.apexWeapon === 'Singularity_Cannon') {
                                proj = currentScene.add.circle(brAndroidBoss.x + pDir * 40, brAndroidBoss.y - 15, 11, 0x15002b).setStrokeStyle(3, 0xaa00ff, 1);
                            } else if (bData.apexWeapon === 'Plasma_Devastator') {
                                proj = currentScene.add.rectangle(brAndroidBoss.x + pDir * 40, brAndroidBoss.y - 15, 24, 8, 0xff4500).setStrokeStyle(2, 0xffdd00, 1);
                            } else if (bData.apexWeapon === 'Arc_Lightning_Projector') {
                                proj = currentScene.add.rectangle(brAndroidBoss.x + pDir * 40, brAndroidBoss.y - 15, 26, 4, 0x00ffff).setStrokeStyle(1, 0xffffff, 1);
                            } else {
                                proj = currentScene.add.rectangle(brAndroidBoss.x + pDir * 40, brAndroidBoss.y - 15, 20, 6, 0xff00ff);
                            }
                            currentScene.physics.add.existing(proj);
                            enemyProjectiles.add(proj);
                            proj.body.setAllowGravity(false);
                            proj.body.setVelocityX(pDir * 780);
                            proj.dmg = bData.apexWeapon ? 28 : 20;
                            currentScene.time.delayedCall(2000, () => { if (proj.active) proj.destroy(); });
                        }
                    }

                    // Contact damage from Prototype Android Boss
                    if (Phaser.Geom.Intersects.RectangleToRectangle(brAndroidBoss.getBounds(), player.getBounds()) && playerHealth > 0) {
                        if (now > bData.lastMelee + 1000) {
                            playerTakeDamage(28, brAndroidBoss.x);
                            bData.lastMelee = now;
                        }
                    }
                }

                brStatusBanner.setText('HOSTILES REMAINING: ' + aliveEnemies);

                if (brAndroidSpawned && aliveEnemies === 0 && !brEnded && playerHealth > 0) {
                    brEnded = true;
                    if (typeof showCenterMessage === 'function') showCenterMessage('VICTORY ROYALE! +1000 CR', '#00ffff');
                    currentScene.time.delayedCall(2800, () => {
                        window.location.href = 'debrief.html?status=win&mode=battleroyale&score=' + score;
                    });
                }
            }
        });

        applyCharacterLoadout();
`;

brCode = brCode.replace(/applyCharacterLoadout\(\);/, battleRoyaleInjection);

// Verify JS syntax before saving
const scripts = [...brCode.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
scripts.forEach((m, idx) => {
    new vm.Script(m[1], { filename: 'battleroyale.html#script' + idx });
});
console.log('  JS Syntax verified 100% clean for battleroyale.html!');

if (!fs.existsSync('www')) fs.mkdirSync('www');
fs.writeFileSync('www/battleroyale.html', brCode, 'utf8');
fs.writeFileSync('battleroyale.html', brCode, 'utf8');
console.log('  Saved upgraded www/battleroyale.html and battleroyale.html!');
