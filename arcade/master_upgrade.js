const fs = require('fs');

// ============================================================================
// 1. CREATE LANDSCAPE-READY www/debrief.html (FIXES WEBPAGE NOT FOUND ON WIN/LOSE)
// ============================================================================
const debriefHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Needful Thingz - Mission Debrief</title>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0; padding: 16px;
            background: radial-gradient(circle at center, #0f172a 0%, #020617 100%);
            color: #e2e8f0; font-family: 'Segoe UI', Tahoma, sans-serif;
            min-height: 100vh; display: flex; flex-direction: column;
            align-items: center; justify-content: center; overflow-y: auto;
        }
        .card {
            background: rgba(15, 23, 42, 0.95); border: 2px solid #00ffff;
            border-radius: 12px; padding: 18px 24px; max-width: 620px; width: 100%;
            text-align: center; box-shadow: 0 0 25px rgba(0, 255, 255, 0.25);
        }
        h1 { margin: 0 0 8px 0; font-size: 28px; letter-spacing: 2px; text-transform: uppercase; }
        .win { color: #00ff88; text-shadow: 0 0 12px rgba(0,255,136,0.5); }
        .lose { color: #ff3355; text-shadow: 0 0 12px rgba(255,51,85,0.5); }
        .stats { font-size: 16px; color: #38bdf8; margin: 10px 0; font-weight: bold; }
        .promo {
            background: rgba(2, 132, 199, 0.15); border: 1px solid #0284c7;
            border-radius: 8px; padding: 10px; margin: 12px 0; font-size: 12px; color: #bae6fd;
        }
        .btn-row { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 14px; }
        .btn {
            padding: 12px 20px; font-size: 14px; font-weight: bold; text-transform: uppercase;
            border: none; border-radius: 8px; cursor: pointer; text-decoration: none;
            color: #000; background: #00ffff; box-shadow: 0 0 12px rgba(0,255,255,0.4);
        }
        .btn-secondary { background: #f59e0b; color: #000; }
    </style>
</head>
<body>
    <div class="card">
        <h1 id="title-text" class="win">SECTOR CLEARED</h1>
        <div class="stats" id="score-text">SCORE: 0 | REWARD: +500 CR</div>
        <div class="promo">
            <strong>KILL THE CLIPBOARD — RESOLVE BY NEEDFUL THINGZ</strong><br>
            Streamline operations with the Resolve platform while your Vanguard squad reloads.
        </div>
        <div class="btn-row">
            <a href="index.html" class="btn">RETURN TO ARMORY TERMINAL</a>
            <a href="pvp1v1.html" class="btn btn-secondary">1V1 PROVING GROUNDS</a>
        </div>
    </div>
    <script>
        const params = new URLSearchParams(window.location.search);
        const status = params.get('status') || 'win';
        const score = params.get('score') || '1000';
        const mode = params.get('mode') || 'campaign';
        const titleEl = document.getElementById('title-text');
        const scoreEl = document.getElementById('score-text');

        let curCredits = parseInt(localStorage.getItem('nt_credits') || '1500', 10);
        if (status === 'win') {
            let reward = mode === 'battleroyale' ? 1000 : (mode === 'pvp1v1' ? 750 : 500);
            curCredits += reward;
            localStorage.setItem('nt_credits', curCredits.toString());
            titleEl.textContent = mode === 'battleroyale' ? 'VICTORY ROYALE!' : (mode === 'pvp1v1' ? '1V1 PROVING GROUNDS VICTORY!' : 'SECTOR CLEARED!');
            titleEl.className = 'win';
            scoreEl.textContent = 'SCORE: ' + score + ' |EARNED: +' + reward + ' CR | BANK: ' + curCredits + ' CR';
        } else {
            titleEl.textContent = 'SQUAD ELIMINATED';
            titleEl.className = 'lose';
            scoreEl.textContent = 'SCORE: ' + score + ' | BANK: ' + curCredits + ' CR';
        }
    </script>
</body>
</html>`;

fs.writeFileSync('www/debrief.html', debriefHtml, 'utf8');
fs.writeFileSync('debrief.html', debriefHtml, 'utf8');
console.log('1. Created www/debrief.html (fixes Webpage Not Found after Boss/BR victory)');

// ============================================================================
// 2. UPDATE ARMORY TERMINAL WITH 1V1 PROVING GROUNDS & LIVE CREDIT COUNTER
// ============================================================================
['www/armory.html', 'armory.html', 'www/index.html', 'index.html'].forEach(p => {
    if (!fs.existsSync(p)) return;
    let c = fs.readFileSync(p, 'utf8');
    if (c.includes('VANGUARD ARMORY TERMINAL')) {
        if (!c.includes('pvp1v1.html')) {
            c = c.replace(
                `<button class="deploy-btn btn-pvp" onclick="deployTo('battleroyale.html')">PVP SANDBOX (DROP ZONE)</button>`,
                `<button class="deploy-btn btn-pvp" onclick="deployTo('pvp1v1.html')">1V1 PROVING GROUNDS (3-CHAR PVP)</button>\n            <button class="deploy-btn btn-pvp" onclick="deployTo('battleroyale.html')">BATTLE ROYALE (DROP ZONE)</button>`
            );
        }
        // Sync saved credits display on load
        if (!c.includes("localStorage.getItem('nt_credits')")) {
            c = c.replace(
                "function saveSquadLoadout() {",
                "const savedCr = localStorage.getItem('nt_credits') || '1500'; document.getElementById('status-bar').textContent = 'OPERATOR READY | CREDITS: ' + savedCr + ' CR | CONFIGURE 3-CHARACTER SQUAD LOADOUT';\n        function saveSquadLoadout() {"
            );
        }
        fs.writeFileSync(p, c, 'utf8');
    }
});
console.log('2. Updated Armory Terminal with 1v1 Proving Grounds & credit bank');

// ============================================================================
// 3. UPGRADE ALL LEVELS + ARENA + BATTLEROYALE:
//    - Remove arrow buttons (btn-left, btn-right, btn-jump) & restore Virtual Joystick + Round JUMP button
//    - Inject Pause Menu with [ RESUME ] and [ ABORT TO ARMORY ]
//    - Buff Level 4 Boss HP/Armor/Speed/FireRate
// ============================================================================
const gameFiles = ['www/level1.html', 'www/level2.html', 'www/level3.html', 'www/level4.html', 'www/battleroyale.html', 'www/arena.html'];

const universalHelperPatch = `
    // --- UNIVERSAL PAUSE MENU + VIRTUAL JOYSTICK + ROUND JUMP PATCH ---
    window.addEventListener('DOMContentLoaded', () => {
        ['btn-left', 'btn-right', 'btn-jump', 'touch-controls'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
        document.querySelectorAll('.touch-btn').forEach(el => { el.style.display = 'none'; });
    });
`;

gameFiles.forEach(filePath => {
    if (!fs.existsSync(filePath)) return;
    let c = fs.readFileSync(filePath, 'utf8');

    // A. Hide HTML arrow buttons via CSS so only the Virtual Joystick & Phaser buttons show
    if (!c.includes('.touch-btn { display: none !important; }')) {
        c = c.replace('</style>', '    .touch-btn, #btn-left, #btn-right, #btn-jump, #touch-controls { display: none !important; pointer-events: none !important; }\n</style>');
    }

    // B. Ensure rexvirtualjoystickplugin script is loaded in <head>
    if (!c.includes('rexvirtualjoystickplugin.min.js')) {
        c = c.replace(
            '<script src="https://cdn.jsdelivr.net/npm/phaser@3.55.2/dist/phaser.js"></script>',
            '<script src="https://cdn.jsdelivr.net/npm/phaser@3.55.2/dist/phaser.js"></script>\n    <script src="https://cdn.jsdelivr.net/npm/phaser3-rex-plugins@1.1.39/dist/rexvirtualjoystickplugin.min.js"></script>'
        );
    }

    // C. Ensure preload loads rexvirtualjoystickplugin
    if (!c.includes("this.load.plugin('rexvirtualjoystickplugin'")) {
        c = c.replace(
            'function preload() {',
            "function preload() {\n        this.load.plugin('rexvirtualjoystickplugin', 'https://cdn.jsdelivr.net/npm/phaser3-rex-plugins@1.1.39/dist/rexvirtualjoystickplugin.min.js', true);"
        );
    }

    // D. Inject Virtual Left Joystick + Round Cyan JUMP button + Pause & Abort to Armory Overlay inside create()
    const hudOverlayInjection = `
        // --- RESTORED LEFT VIRTUAL JOYSTICK + ROUND JUMP BUTTON + PAUSE/ABORT SUBMENU ---
        if (!joyStickLeft && this.plugins.get('rexvirtualjoystickplugin')) {
            joyStickLeft = this.plugins.get('rexvirtualjoystickplugin').add(this, {
                x: 120, y: 300, radius: 75,
                base: this.add.circle(0, 0, 64, 0x888888).setAlpha(0.35).setScrollFactor(0).setDepth(90),
                thumb: this.add.circle(0, 0, 32, 0x00ffff).setAlpha(0.65).setScrollFactor(0).setDepth(91),
                dir: '8dir', forceMin: 4
            });
        } else if (joyStickLeft) {
            joyStickLeft.radius = 75;
            joyStickLeft.forceMin = 4;
        }

        // Continuous joystick reader so thumb drift never drops movement
        const syncJoystickDirs = () => {
            if (!joyStickLeft) return;
            if (joyStickLeft.force >= 4) {
                const cosA = Math.cos(joyStickLeft.rotation);
                if (typeof isMovingLeft !== 'undefined') isMovingLeft = (cosA <= -0.22);
                if (typeof isMovingRight !== 'undefined') isMovingRight = (cosA >= 0.22);
                joyStickLeft.left = (cosA <= -0.22);
                joyStickLeft.right = (cosA >= 0.22);
            } else {
                if (typeof isMovingLeft !== 'undefined') isMovingLeft = false;
                if (typeof isMovingRight !== 'undefined') isMovingRight = false;
            }
        };
        this.events.on('update', syncJoystickDirs);

        // Round Cyan JUMP Button on Right Side (740, 340)
        const phaserBtnJump = this.add.circle(740, 340, 40, 0x00ffff).setAlpha(0.65).setInteractive().setScrollFactor(0).setDepth(90);
        const phaserTxtJump = this.add.text(740, 340, 'JUMP', { fontSize: '16px', fill: '#000', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(91);
        phaserBtnJump.on('pointerdown', () => {
            if (typeof isPaused !== 'undefined' && isPaused) return;
            if (typeof isSpawning !== 'undefined' && isSpawning) return;
            if (typeof isAttacking !== 'undefined' && isAttacking) { isAttacking = false; }
            if (typeof isBlocking !== 'undefined' && isBlocking) { isBlocking = false; if (player) player.clearTint(); }
            if (jumps < 3 && player && player.body) {
                player.body.setVelocityY(-450);
                jumps++;
                if (actionText) actionText.setText('Jump: ' + jumps + '/3');
            }
        });

        // Universal Pause Button & Submenu (Resume / Abort to Armory)
        let menuPaused = false;
        let pOverlay = null, pTitle = null, pResumeBtn = null, pResumeTxt = null, pAbortBtn = null, pAbortTxt = null;
        const topPauseBtn = this.add.circle(760, 36, 22, 0x1e293b).setStrokeStyle(2, 0x00ffff).setAlpha(0.9).setInteractive().setScrollFactor(0).setDepth(120);
        const topPauseTxt = this.add.text(760, 36, '||', { fontSize: '16px', fill: '#00ffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(121);

        const togglePauseSubmenu = () => {
            menuPaused = !menuPaused;
            if (typeof isPaused !== 'undefined') isPaused = menuPaused;
            if (menuPaused) {
                this.physics.pause();
                this.anims.pauseAll();
                topPauseTxt.setText('►');
                pOverlay = this.add.rectangle(400, 200, 800, 400, 0x000000, 0.82).setScrollFactor(0).setDepth(110).setInteractive();
                pTitle = this.add.text(400, 110, 'MISSION PAUSED', { fontSize: '34px', fill: '#00ffff', fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(111);
                
                pResumeBtn = this.add.rectangle(400, 195, 280, 48, 0x00aa66).setStrokeStyle(2, 0x00ffaa).setScrollFactor(0).setDepth(111).setInteractive();
                pResumeTxt = this.add.text(400, 195, 'RESUME MISSION', { fontSize: '18px', fill: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(112);
                pResumeBtn.on('pointerdown', togglePauseSubmenu);

                pAbortBtn = this.add.rectangle(400, 265, 280, 48, 0xcc2233).setStrokeStyle(2, 0xff6677).setScrollFactor(0).setDepth(111).setInteractive();
                pAbortTxt = this.add.text(400, 265, 'ABORT TO ARMORY', { fontSize: '18px', fill: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(112);
                pAbortBtn.on('pointerdown', () => { window.location.href = 'index.html'; });
            } else {
                this.physics.resume();
                this.anims.resumeAll();
                topPauseTxt.setText('||');
                [pOverlay, pTitle, pResumeBtn, pResumeTxt, pAbortBtn, pAbortTxt].forEach(el => { if (el) el.destroy(); });
            }
        };
        topPauseBtn.on('pointerdown', togglePauseSubmenu);

        // Keep SWAP at (760, 265) between ULT (750, 200) & JUMP (740, 340), and DEF at (680, 270) under TOSS (680, 200)
        if (typeof btnSwap !== 'undefined' && btnSwap) { btnSwap.setPosition(760, 265); }
        if (typeof btnDefend !== 'undefined' && btnDefend) { btnDefend.setPosition(680, 270); }
        applyCharacterLoadout();
    `;

    if (!c.includes('togglePauseSubmenu')) {
        c = c.replace('applyCharacterLoadout();', hudOverlayInjection);
    }

    // E. Update SWAP text & circle coordinates to (760, 265) so it doesn't overlap JUMP at (740, 340)
    c = c.replace(/this\.add\.circle\(\s*\d+,\s*\d+,\s*25,\s*0x8800ff\)/g, 'this.add.circle(760, 265, 25, 0x8800ff)');
    c = c.replace(/this\.add\.text\(\s*\d+,\s*\d+,\s*'SWAP'/g, "this.add.text(760, 265, 'SWAP'");
    c = c.replace(/this\.add\.circle\(\s*\d+,\s*\d+,\s*25,\s*0x888888\)/g, 'this.add.circle(680, 270, 25, 0x888888)');
    c = c.replace(/this\.add\.text\(\s*\d+,\s*\d+,\s*'DEF'/g, "this.add.text(680, 270, 'DEF'");

    // F. Buff Level 4 Boss inside level4.html so he is a true endgame challenge
    if (filePath.includes('level4.html')) {
        c = c.replace(/hp:\s*1500,\s*maxHp:\s*1500,\s*armor:\s*500,\s*maxArmor:\s*500/g, 'hp: 2600, maxHp: 2600, armor: 900, maxArmor: 900');
        c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*280\)/g, 'boss.body.setVelocityX(bossDir * 315)');
        c = c.replace(/boss\.enemyData\.lastShot\s*\+\s*300/g, 'boss.enemyData.lastShot + 210');
        c = c.replace(/plasma\.dmg\s*=\s*20/g, 'plasma.dmg = 28');
        c = c.replace(/playerTakeDamage\(30,\s*boss\.x\)/g, 'playerTakeDamage(42, boss.x)');
        console.log('3. Buffed Level 4 Prototype Android Boss (2600 HP, 900 Armor, faster plasma & chase)');
    }

    fs.writeFileSync(filePath, c, 'utf8');
    const rootCopy = filePath.replace(/^www[\/\\]/, '');
    fs.writeFileSync(rootCopy, c, 'utf8');
    console.log('Upgraded Controls + Pause/Abort Menu in: ' + filePath);
});

// ============================================================================
// 4. CREATE 1P VS 1P 3-CHARACTER SQUAD MATCH MODE (www/pvp1v1.html)
//    - Uses your 3 customized Drop Pod characters & loadout from the Armory
//    - Pits your 3-Operator Squad against a Rival 3-Operator Squad in 1v1 combat
// ============================================================================
if (fs.existsSync('www/level1.html')) {
    let pvp = fs.readFileSync('www/level1.html', 'utf8');
    pvp = pvp.replace('<title>Needful Thingz - Level 1: Scorched Outskirts</title>', '<title>Needful Thingz - 1v1 Proving Grounds (3-Char Squad PvP)</title>');
    pvp = pvp.replace(/#121a12/g, '#140c1c');
    pvp = pvp.replace("uiElements.push(this.add.text(400, 20, 'Ready'", "uiElements.push(this.add.text(400, 20, '1V1 PROVING GROUNDS: 3-STOCK SQUAD DUEL'");
    pvp = pvp.replace('WARNING: GOLIATH MECH', 'RIVAL OPERATOR DEPLOYED!');
    pvp = pvp.replace('SECTOR CLEARED! +500 CR', '1V1 PROVING GROUNDS VICTORY! +750 CR');
    pvp = pvp.replace(/target_level=level2\.html/g, 'mode=pvp1v1');
    pvp = pvp.replace(/armory\.html\?match_id=\$\{currentMatchId\}&mode=pvp1v1/g, 'debrief.html?status=win&mode=pvp1v1&score=${score}');

    // Inject 1v1 Rival 3-Character Fighter right into the arena near spawn so it's a true 1P vs 1P 3-stock duel
    const rivalFighterCode = `
        // --- 1V1 RIVAL 3-CHARACTER SQUAD DUELIST ---
        const rivalRoster = [
            { name: 'RIVAL VANGUARD', tint: 0xff3366, hp: 280, armor: 120, speed: 220, fireDelay: 420, projColor: 0x00ffff, dmg: 18 },
            { name: 'RIVAL RECON',    tint: 0xffaa00, hp: 240, armor: 100, speed: 265, fireDelay: 320, projColor: 0xff00ff, dmg: 16 },
            { name: 'RIVAL HEAVY',    tint: 0xaa00ff, hp: 360, armor: 180, speed: 190, fireDelay: 520, projColor: 0x39ff14, dmg: 26 }
        ];
        let rivalIndex = 0;
        // Clear standard grunts for pure 1v1 Proving Grounds duel
        enemiesGroup.clear(true, true);

        const spawnRivalOperative = (idx) => {
            const rDef = rivalRoster[idx];
            const rival = this.physics.add.sprite(player.x + 380, 180, 'grunt').setScale(2.1).setTint(rDef.tint);
            rival.body.setCollideWorldBounds(true);
            let rHitbox = this.add.rectangle(-100, -100, 34, 34, 0xffffff).setAlpha(0);
            this.physics.add.existing(rHitbox);
            rHitbox.body.setAllowGravity(false);
            let rBars = this.add.graphics().setDepth(15);
            rival.enemyData = {
                isBoss: false, isRival: true, hp: rDef.hp, maxHp: rDef.hp,
                armor: rDef.armor, maxArmor: rDef.armor, state: 'chase',
                canAttack: true, isStunned: false, hitbox: rHitbox, bars: rBars, hasJumped: false
            };
            enemiesGroup.add(rival);
            showCenterMessage(rDef.name + ' ENTERS THE ARENA! (' + (3 - idx) + ' RIVAL LIVES)', '#ff3366');

            // Rival 1v1 AI loop: dashes, jumps platforms, strafes, and fires
            this.time.addEvent({
                delay: rDef.fireDelay, loop: true,
                callback: () => {
                    if (!rival.active || rival.enemyData.state === 'dead' || (typeof isPaused !== 'undefined' && isPaused)) return;
                    let dir = (player.x > rival.x) ? 1 : -1;
                    rival.setFlipX(dir === -1);
                    if (rival.body.blocked.down && Math.random() < 0.35) {
                        rival.body.setVelocityY(-430);
                    }
                    rival.body.setVelocityX(dir * rDef.speed);
                    let angle = Phaser.Math.Angle.Between(rival.x, rival.y, player.x, player.y);
                    let shot = this.add.rectangle(rival.x + dir * 24, rival.y - 6, 16, 6, rDef.projColor);
                    this.physics.add.existing(shot);
                    shot.body.setAllowGravity(false);
                    this.physics.velocityFromRotation(angle, 720, shot.body.velocity);
                    shot.rotation = angle;
                    shot.dmg = rDef.dmg;
                    enemyProjectiles.add(shot);
                    this.time.delayedCall(1500, () => { if (shot.active) shot.destroy(); });
                }
            });

            // When Rival Operative falls, deploy next Rival character or trigger 1v1 Victory!
            const origCheck = this.time.addEvent({
                delay: 200, loop: true,
                callback: () => {
                    if (rival.enemyData.hp <= 0 && !rival.enemyData.handledElim) {
                        rival.enemyData.handledElim = true;
                        origCheck.remove();
                        rivalIndex++;
                        if (rivalIndex < rivalRoster.length) {
                            this.time.delayedCall(1200, () => spawnRivalOperative(rivalIndex));
                        } else {
                            showCenterMessage('RIVAL SQUAD WIPED! 1V1 VICTORY! +750 CR', '#00ff88');
                            this.time.delayedCall(2500, () => {
                                window.location.href = 'debrief.html?status=win&mode=pvp1v1&score=' + (score + 3000);
                            });
                        }
                    }
                }
            });
        };
        spawnRivalOperative(0);
    `;

    pvp = pvp.replace('applyCharacterLoadout();', 'applyCharacterLoadout();\n' + rivalFighterCode);
    fs.writeFileSync('www/pvp1v1.html', pvp, 'utf8');
    fs.writeFileSync('pvp1v1.html', pvp, 'utf8');
    console.log('4. Created www/pvp1v1.html (1v1 3-Character Squad Proving Grounds Mode)');
}
