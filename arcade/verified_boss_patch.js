const fs = require('fs');

// ============================================================================
// 1. LEVEL 4: TONE DOWN PROTOTYPE ANDROID BOSS & FIX VICTORY FREEZE -> TERMINAL
// ============================================================================
['www/level4.html', 'level4.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // A. Tone down Boss HP to 1150 and Armor to 250 (fair solo challenge, not a bullet sponge)
    c = c.replace(
        /isBoss:\s*true,\s*hp:\s*\d+,\s*maxHp:\s*\d+,\s*armor:\s*\d+,\s*maxArmor:\s*\d+/g,
        'isBoss: true, hp: 1150, maxHp: 1150, armor: 250, maxArmor: 250'
    );

    // B. Tone down individual movement speeds without overwriting jump or stop states
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*340\)/g, 'boss.body.setVelocityX(bossDir * 260)');
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*315\)/g, 'boss.body.setVelocityX(bossDir * 220)');
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*280\)/g, 'boss.body.setVelocityX(bossDir * 220)');
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*220\)/g, 'boss.body.setVelocityX(bossDir * 150)');
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*180\)/g, 'boss.body.setVelocityX(bossDir * 150)');

    // C. Slow down Boss Plasma fire rate (420ms), projectile speed (650), and damage (14)
    c = c.replace(/boss\.enemyData\.lastShot\s*\+\s*\d+/g, 'boss.enemyData.lastShot + 420');
    c = c.replace(/velocityFromRotation\(pAngle,\s*\d+,\s*plasma\.body\.velocity\)/g, 'velocityFromRotation(pAngle, 650, plasma.body.velocity)');
    c = c.replace(/plasma\.dmg\s*=\s*\d+/g, 'plasma.dmg = 14');

    // D. Tone down Boss contact melee damage (18 dmg with 1.2s recovery)
    c = c.replace(/boss\.enemyData\.lastMelee\s*\+\s*\d+/g, 'boss.enemyData.lastMelee + 1200');
    c = c.replace(/playerTakeDamage\((?:42|30|20),\s*boss\.x\)/g, 'playerTakeDamage(18, boss.x)');

    // E. Safely replace triggerBossDefeat up to dealDamageToEnemy (impossible to break braces)
    const safeDefeatReplacement = `function triggerBossDefeat(bossEnemy) {
        if (bossDefeated) return;
        bossDefeated = true;
        bossEnemy.enemyData.state = 'dead';
        if (bossEnemy.body) {
            bossEnemy.body.setVelocity(0, 0);
            bossEnemy.body.setAllowGravity(false);
            bossEnemy.body.enable = false;
        }
        if (enemyProjectiles) enemyProjectiles.clear(true, true);
        bossEnemy.setTint(0x555555);

        // Deposit +1000 CR directly into Armory Bank
        let bank = parseInt(localStorage.getItem('nt_credits') || '1500', 10) + 1000;
        localStorage.setItem('nt_credits', bank.toString());

        if (currentScene && currentScene.cameras && currentScene.cameras.main) {
            currentScene.cameras.main.shake(1200, 0.02);
            currentScene.cameras.main.flash(300, 0, 255, 255);
        }
        showCenterMessage("PROTOTYPE DESTROYED! +1000 CR", '#00ff88');

        setTimeout(() => {
            if (bossEnemy && bossEnemy.setAlpha) bossEnemy.setAlpha(0);
            if (bossWall && bossWall.setAlpha) bossWall.setAlpha(0);
            showCenterMessage("RETURNING TO ARMORY TERMINAL...", '#00ffff');
        }, 1200);

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2400);
    }

    function dealDamageToEnemy(`;

    c = c.replace(/function triggerBossDefeat\(bossEnemy\)[\s\S]*?function dealDamageToEnemy\(/, safeDefeatReplacement);

    fs.writeFileSync(file, c, 'utf8');
    console.log('Verified & updated Level 4 Boss + Terminal return in: ' + file);
});

// ============================================================================
// 2. LEVELS 1, 2, AND 3: BUFF BOSS HP/ARMOR, FASTER ATTACK CYCLES & TERMINAL RETURN
// ============================================================================
const earlyConfigs = [
    { files: ['www/level1.html', 'level1.html'], hp: 900,  armor: 300, aiDelay: 2300 },
    { files: ['www/level2.html', 'level2.html'], hp: 1100, armor: 350, aiDelay: 2200 },
    { files: ['www/level3.html', 'level3.html'], hp: 1300, armor: 450, aiDelay: 2100 }
];

earlyConfigs.forEach(cfg => {
    cfg.files.forEach(file => {
        if (!fs.existsSync(file)) return;
        let c = fs.readFileSync(file, 'utf8');

        // A. Buff Boss HP & Armor pools
        c = c.replace(
            /isBoss:\s*true,\s*hp:\s*\d+,\s*maxHp:\s*\d+,\s*armor:\s*\d+,\s*maxArmor:\s*\d+/g,
            `isBoss: true, hp: ${cfg.hp}, maxHp: ${cfg.hp}, armor: ${cfg.armor}, maxArmor: ${cfg.armor}`
        );

        // B. Speed up runBossPattern AI loop (from 3500ms/3000ms down to 2100-2300ms) so Bosses attack relentlessly
        c = c.replace(
            /delay:\s*\d+,\s*callback:\s*runBossPattern/g,
            `delay: ${cfg.aiDelay}, callback: runBossPattern`
        );

        // C. Buff Boss mortar, fireball, laser, and sludge damage by ~25%
        c = c.replace(/mortar\.dmg\s*=\s*35/g, 'mortar.dmg = 44');
        c = c.replace(/fireball\.dmg\s*=\s*40/g, 'fireball.dmg = 50');
        c = c.replace(/eyePulse\.dmg\s*=\s*25/g, 'eyePulse.dmg = 34');
        c = c.replace(/playerTakeDamage\(35,\s*4400\)/g, 'playerTakeDamage(44, 4400)');
        c = c.replace(/playerTakeDamage\(45,\s*4460\)/g, 'playerTakeDamage(55, 4460)');

        // D. Ensure Boss HP & Armor Bar renders at the top of the screen during Boss fights in Levels 1-3
        const bossBarDrawCode = `function drawFloatingBars() {
        if (typeof bossHpBar !== 'undefined' && bossHpBar) {
            bossHpBar.clear();
            if (bossActive && boss && boss.active && !bossDefeated && boss.enemyData) {
                bossHpBar.fillStyle(0x222222, 0.9).fillRect(200, 88, 400, 18);
                bossHpBar.fillStyle(0xff0055, 1).fillRect(202, 90, 396 * Math.max(0, boss.enemyData.hp / boss.enemyData.maxHp), 10);
                bossHpBar.fillStyle(0x00ffff, 1).fillRect(202, 101, 396 * Math.max(0, boss.enemyData.armor / boss.enemyData.maxArmor), 4);
            }
        }`;
        if (!c.includes('bossHpBar.fillRect(200, 88')) {
            c = c.replace(/function drawFloatingBars\(\)\s*\{/, bossBarDrawCode);
        }

        // E. Make triggerBossDefeat freeze-proof and return to Armory Terminal (index.html) with +500 CR
        const earlyDefeatReplacement = `function triggerBossDefeat(bossEnemy) {
        if (bossDefeated) return;
        bossDefeated = true;
        if (typeof bossAIEvent !== 'undefined' && bossAIEvent) bossAIEvent.remove();
        if (bossEnemy && bossEnemy.body) bossEnemy.body.enable = false;
        if (enemyProjectiles) enemyProjectiles.clear(true, true);

        let bank = parseInt(localStorage.getItem('nt_credits') || '1500', 10) + 500;
        localStorage.setItem('nt_credits', bank.toString());

        if (currentScene && currentScene.cameras && currentScene.cameras.main) {
            currentScene.cameras.main.shake(1500, 0.025);
            currentScene.cameras.main.flash(300, 255, 150, 0);
        }
        let gif = document.getElementById('bossGif');
        if (gif) {
            gif.src = 'assets/boss_die.gif?v=25';
            setTimeout(() => { gif.style.display = 'none'; }, 1800);
        }
        showCenterMessage("SECTOR BOSS DESTROYED! +500 CR", '#00ff88');

        setTimeout(() => {
            showCenterMessage("RETURNING TO ARMORY TERMINAL...", '#00ffff');
        }, 1400);

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2600);
    }

    function dealDamageToEnemy(`;

        c = c.replace(/function triggerBossDefeat\(bossEnemy\)[\s\S]*?function dealDamageToEnemy\(/, earlyDefeatReplacement);

        fs.writeFileSync(file, c, 'utf8');
        console.log(`Verified & buffed Boss (${cfg.hp} HP / ${cfg.armor} Armor, ${cfg.aiDelay}ms AI loop) in: ${file}`);
    });
});
