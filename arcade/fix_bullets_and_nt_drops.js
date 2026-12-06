const fs = require('fs');

// ============================================================================
// 1. FIX BOSS & GRUNT BULLET TRAJECTORIES ACROSS ALL GAME MODES
//    (Add to enemyProjectiles FIRST, then strip gravity & set velocity SECOND)
// ============================================================================
const allModes = [
    'www/level4.html', 'level4.html',
    'www/battleroyale.html', 'battleroyale.html',
    'www/pvp1v1.html', 'pvp1v1.html',
    'www/level1.html', 'level1.html',
    'www/level2.html', 'level2.html',
    'www/level3.html', 'level3.html',
    'www/arena.html', 'arena.html'
];

allModes.forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // A. Fix Prototype Android Boss Plasma Shot order
    const brokenBossPlasma = /let plasma = currentScene\.add\.rectangle\([^;]+;\s*currentScene\.physics\.add\.existing\(plasma\);\s*plasma\.body\.setAllowGravity\(false\);\s*let pAngle = Phaser\.Math\.Angle\.Between\([^;]+;\s*currentScene\.physics\.velocityFromRotation\(pAngle,\s*(\d+),\s*plasma\.body\.velocity\);\s*plasma\.rotation = pAngle;\s*plasma\.dmg = (\d+);\s*enemyProjectiles\.add\(plasma\);/g;

    c = c.replace(brokenBossPlasma, (match, speed, dmg) => {
        return `let plasma = currentScene.add.rectangle(boss.x + (bossDir * 40), boss.y - 12, 22, 7, 0xff00ff);
                    currentScene.physics.add.existing(plasma);
                    enemyProjectiles.add(plasma);
                    plasma.body.setAllowGravity(false);
                    let pAngle = Phaser.Math.Angle.Between(boss.x, boss.y - 12, player.x, player.y);
                    currentScene.physics.velocityFromRotation(pAngle, ${speed}, plasma.body.velocity);
                    plasma.rotation = pAngle;
                    plasma.dmg = ${dmg};`;
    });

    // B. Fix Grunt / Rival Bot Horizontal Bullet order
    const brokenGruntBullet = /let enemyBullet = currentScene\.add\.rectangle\(([^)]+)\);\s*currentScene\.physics\.add\.existing\(enemyBullet\);\s*enemyBullet\.body\.setAllowGravity\(false\);\s*enemyBullet\.body\.setVelocityX\(([^)]+)\);\s*enemyBullet\.dmg = (\d+);\s*enemyProjectiles\.add\(enemyBullet\);/g;

    c = c.replace(brokenGruntBullet, (match, rectArgs, velArgs, dmg) => {
        return `let enemyBullet = currentScene.add.rectangle(${rectArgs});
                        currentScene.physics.add.existing(enemyBullet);
                        enemyProjectiles.add(enemyBullet);
                        enemyBullet.body.setAllowGravity(false);
                        enemyBullet.body.setVelocityX(${velArgs});
                        enemyBullet.dmg = ${dmg};`;
    });

    fs.writeFileSync(file, c, 'utf8');
    console.log('Fixed Boss & Grunt projectile trajectory order in: ' + file);
});

// ============================================================================
// 2. UPGRADE BATTLE ROYALE SUPPLY DROPS TO NEEDFUL THINGZ "NT" FIGURES
// ============================================================================
['www/battleroyale.html', 'battleroyale.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // Generate 4 color-coded Needful Thingz "NT" Supply Bot Figure textures in create()
    const ntFigureGenerator = `
        dGraphics.generateTexture('drone_tex', 24, 24);

        // --- NEEDFUL THINGZ "NT" SUPPLY FIGURE GENERATOR ---
        const ntDropPalette = [
            { key: 'nt_fig_weapon', main: 0xffaa00, glow: 0xffff00 },
            { key: 'nt_fig_health', main: 0x00ff66, glow: 0xffffff },
            { key: 'nt_fig_speed',  main: 0x00ffff, glow: 0xffffff },
            { key: 'nt_fig_ammo',   main: 0xdd00ff, glow: 0x00ffff }
        ];
        ntDropPalette.forEach(p => {
            if (this.textures.exists(p.key)) return;
            let fg = this.make.graphics({ x: 0, y: 0, add: false });
            // Antenna & glowing beacon tip
            fg.fillStyle(p.glow, 1); fg.fillCircle(18, 3, 2.5);
            fg.fillStyle(0x94a3b8, 1); fg.fillRect(17, 4, 2, 4);
            // Robot Helmet & Glowing Visor
            fg.fillStyle(0x1e293b, 1); fg.fillRoundedRect(9, 7, 18, 10, 3);
            fg.lineStyle(1.5, p.main, 1); fg.strokeRoundedRect(9, 7, 18, 10, 3);
            fg.fillStyle(p.main, 1); fg.fillRect(12, 10, 12, 4);
            // Armored Shoulder Pads & Chest Torso
            fg.fillStyle(p.main, 1); fg.fillRoundedRect(2, 18, 5, 13, 2);
            fg.fillStyle(p.main, 1); fg.fillRoundedRect(29, 18, 5, 13, 2);
            fg.fillStyle(0x0f172a, 1); fg.fillRoundedRect(6, 17, 24, 18, 3);
            fg.lineStyle(2, p.main, 1); fg.strokeRoundedRect(6, 17, 24, 18, 3);
            // Crisp "NT" Initials Emblazoned Across the Chest Plate
            fg.fillStyle(0xffffff, 1);
            // Letter 'N'
            fg.fillRect(9, 21, 2, 10);
            fg.fillRect(11, 23, 2, 2);
            fg.fillRect(13, 25, 2, 2);
            fg.fillRect(15, 21, 2, 10);
            // Letter 'T'
            fg.fillRect(19, 21, 8, 2);
            fg.fillRect(22, 21, 2, 10);
            // Mech Legs & Hover Boots
            fg.fillStyle(0x334155, 1); fg.fillRect(10, 35, 6, 7);
            fg.fillStyle(0x334155, 1); fg.fillRect(20, 35, 6, 7);
            fg.fillStyle(p.glow, 1); fg.fillRect(9, 41, 8, 3);
            fg.fillStyle(p.glow, 1); fg.fillRect(19, 41, 8, 3);
            fg.generateTexture(p.key, 36, 44);
        });`;

    if (!c.includes('nt_fig_weapon')) {
        c = c.replace("dGraphics.generateTexture('drone_tex', 24, 24);", ntFigureGenerator);
    }

    // Replace rectangle crate in spawnSupplyDrop with the "NT" Supply Figure Sprite
    const oldDropBlock = /const dropTypes = \[[\s\S]*?supplyGroup\.add\(crate\);/;
    const newDropBlock = `const dropTypes = [
            { type: 'weapon', tex: 'nt_fig_weapon', color: 0xffaa00, border: 0xffff00, label: '★ NT ULT WEAPON' },
            { type: 'health', tex: 'nt_fig_health', color: 0x00ff66, border: 0xffffff, label: '✚ NT +50 HP MEDKIT' },
            { type: 'speed',  tex: 'nt_fig_speed',  color: 0x00ffff, border: 0xffffff, label: '⚡ NT SPEED BOOST' },
            { type: 'ammo',   tex: 'nt_fig_ammo',   color: 0xdd00ff, border: 0x00ffff, label: '💣 NT +NADES & SHIELD' }
        ];
        const chosen = dropTypes[(seedIdx + Math.floor(Math.random() * 4)) % dropTypes.length];

        let crate = currentScene.physics.add.sprite(spot.x, spot.y - 34, chosen.tex).setDepth(12);
        crate.body.setBounce(0.3);
        crate.body.setCollideWorldBounds(true);
        supplyGroup.add(crate);`;

    c = c.replace(oldDropBlock, newDropBlock);
    c = c.replace('tag.setPosition(crate.x, crate.y - 22);', 'tag.setPosition(crate.x, crate.y - 28);');

    fs.writeFileSync(file, c, 'utf8');
    console.log('Upgraded Supply Drops to Needful Thingz "NT" Figures in: ' + file);
});
