const fs = require('fs');

['www/level4.html', 'level4.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    c = c.replace(/hp:\s*\d+,\s*maxHp:\s*\d+,\s*armor:\s*\d+,\s*maxArmor:\s*\d+,\s*state:\s*'sleep'/g,
        "hp: 1350, maxHp: 1350, armor: 300, maxArmor: 300, state: 'sleep'");
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*315\)/g, 'boss.body.setVelocityX(bossDir * 235)');
    c = c.replace(/boss\.body\.setVelocityX\(bossDir\s*\*\s*220\)/g, 'boss.body.setVelocityX(bossDir * 165)');
    c = c.replace(/boss\.enemyData\.lastShot\s*\+\s*210/g, 'boss.enemyData.lastShot + 380');
    c = c.replace(/plasma\.dmg\s*=\s*28/g, 'plasma.dmg = 15');
    c = c.replace(/boss\.enemyData\.lastMelee\s*\+\s*850/g, 'boss.enemyData.lastMelee + 1150');
    c = c.replace(/playerTakeDamage\(42,\s*boss\.x\)/g, 'playerTakeDamage(20, boss.x)');

    const oldDefeatRegex = /function triggerBossDefeat\(bossEnemy\)\s*\{[\s\S]*?window\.location\.(?:href|replace)\([^)]+\);\s*\}\s*(?:\);\s*)?\}/;
    const newDefeatFn = `function triggerBossDefeat(bossEnemy) {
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

        let bank = parseInt(localStorage.getItem('nt_credits') || '1500', 10) + 1000;
        localStorage.setItem('nt_credits', bank.toString());

        currentScene.cameras.main.shake(1500, 0.025);
        currentScene.cameras.main.flash(300, 0, 255, 255);
        showCenterMessage("PROTOTYPE DESTROYED! +1000 CR", '#00ff88');

        for (let i = 0; i < 12; i++) {
            setTimeout(() => {
                if (!currentScene || !bossEnemy) return;
                let exX = bossEnemy.x + Phaser.Math.Between(-50, 50);
                let exY = bossEnemy.y + Phaser.Math.Between(-60, 60);
                let blast = currentScene.add.circle(exX, exY, Phaser.Math.Between(35, 70), (i % 2 === 0) ? 0x00ffff : 0xffaa00, 0.9).setDepth(25);
                currentScene.tweens.add({ targets: blast, scale: 1.8, alpha: 0, duration: 350, onComplete: () => blast.destroy() });
            }, i * 140);
        }

        setTimeout(() => {
            if (bossEnemy) bossEnemy.setAlpha(0);
            if (bossWall) bossWall.setAlpha(0);
            showCenterMessage("RETURNING TO ARMORY TERMINAL...", '#00ffff');
        }, 1800);

        setTimeout(() => {
            window.location.replace('index.html');
        }, 3000);
    }`;

    c = c.replace(/function triggerBossDefeat\(bossEnemy\)\s*\{[\s\S]*?\n    \}/, newDefeatFn);
    fs.writeFileSync(file, c, 'utf8');
    console.log('Rebalanced Level 4 Boss & fixed victory redirect in: ' + file);
});

const stageBossBuffs = [
    { files: ['www/level1.html', 'level1.html'], hp: 850,  armor: 250 },
    { files: ['www/level2.html', 'level2.html'], hp: 1050, armor: 300 },
    { files: ['www/level3.html', 'level3.html'], hp: 1250, armor: 350 }
];

stageBossBuffs.forEach(cfg => {
    cfg.files.forEach(file => {
        if (!fs.existsSync(file)) return;
        let c = fs.readFileSync(file, 'utf8');
        c = c.replace(/isBoss:\s*true,\s*hp:\s*\d+,\s*maxHp:\s*\d+,\s*armor:\s*\d+,\s*maxArmor:\s*\d+/g,
            `isBoss: true, hp: ${cfg.hp}, maxHp: ${cfg.hp}, armor: ${cfg.armor}, maxArmor: ${cfg.armor}`);
        c = c.replace(/bossHp\s*=\s*\d+/g, `bossHp = ${cfg.hp}`);
        c = c.replace(/bossMaxHp\s*=\s*\d+/g, `bossMaxHp = ${cfg.hp}`);
        c = c.replace(/boss\.enemyData\.lastShot\s*\+\s*(\d+)/g, (m, p1) => {
            let faster = Math.max(260, Math.round(parseInt(p1, 10) * 0.72));
            return `boss.enemyData.lastShot + ${faster}`;
        });
        c = c.replace(/enemyBullet\.dmg\s*=\s*10/g, 'enemyBullet.dmg = 16');
        c = c.replace(/plasma\.dmg\s*=\s*(\d+)/g, 'plasma.dmg = 22');
        c = c.replace(/window\.location\.href\s*=\s*`armory\.html[^`]*`/g,
            "localStorage.setItem('nt_credits', (parseInt(localStorage.getItem('nt_credits') || '1500', 10) + 500).toString()); window.location.replace('index.html')");
        c = c.replace(/window\.location\.href\s*=\s*['"]debrief\.html\?status=win[^'"]*['"]/g,
            "localStorage.setItem('nt_credits', (parseInt(localStorage.getItem('nt_credits') || '1500', 10) + 500).toString()); window.location.replace('index.html')");
        fs.writeFileSync(file, c, 'utf8');
        console.log(`Buffed Boss (${cfg.hp} HP / ${cfg.armor} Armor) in: ${file}`);
    });
});
