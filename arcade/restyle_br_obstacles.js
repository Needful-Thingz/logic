const fs = require('fs');
const vm = require('vm');

['www/battleroyale.html', 'battleroyale.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let code = fs.readFileSync(file, 'utf8');

    // 1. Preload floor_lvl4.png / floor_lvl2.png as optional steel bulkhead textures (falls back cleanly to floorTile)
    if (!code.includes("'tech_panel'")) {
        code = code.replace(
            /this\.load\.image\('floorTile',\s*'[^']+'\);/,
            "$&\n        this.load.image('tech_panel', 'assets/floor_lvl4.png');\n        this.load.image('slag_panel', 'assets/floor_lvl3_ok.png');"
        );
    }

    // 2. Replace the floating island + obstacle + hazard builders with weathered industrial textures & steel framing
    const oldObstacleSectionRegex = /\/\/ 1\. SPREAD-OUT MULTI-TIER FLOATING ISLANDS[\s\S]*?currentScene\.physics\.add\.collider\(player,\s*brObstaclesGroup\);/;

    const styledObstacleSection = `// 1. SPREAD-OUT MULTI-TIER FLOATING ISLANDS WITH STEEL UNDER-GIRDERS
        const panelTex = (currentScene.textures.exists('tech_panel') && currentScene.textures.get('tech_panel').key !== '__MISSING') ? 'tech_panel' : 'floorTile';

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
            // Structural steel under-girder & end caps so islands look like anchored Outpost catwalks
            let girder = currentScene.add.rectangle(isl.x, isl.y + 16, isl.w - 12, 8, 0x1b2026, 0.92).setDepth(8);
            girder.setStrokeStyle(1, 0x3b444e, 0.8);
            let leftCap = currentScene.add.rectangle(isl.x - isl.w / 2 + 4, isl.y + 4, 8, 34, 0x262d35).setDepth(10);
            let rightCap = currentScene.add.rectangle(isl.x + isl.w / 2 - 4, isl.y + 4, 8, 34, 0x262d35).setDepth(10);

            let p = currentScene.add.tileSprite(isl.x, isl.y, isl.w, 32, 'floorTile').setDepth(9);
            platforms.add(p);
        });

        // 2. STORYLINE-MATCHED OBSTACLES: Armored Cargo Bulkheads, Pneumatic Floor Vents & Containment Trenches
        function addBlastBarricade(bx, by, bh) {
            // Solid physics collider
            let wall = currentScene.add.rectangle(bx, by, 30, bh, 0x1b2026, 0).setDepth(11);
            currentScene.physics.add.existing(wall, true);
            brObstaclesGroup.add(wall);

            // Textured steel deck core using existing floor/lab tile artwork
            let coreTile = currentScene.add.tileSprite(bx, by, 26, bh - 4, panelTex).setDepth(11);
            coreTile.setTint(0x9aa6b2);

            // Heavy riveted gunmetal framing & horizontal blast ribs
            let frame = currentScene.add.rectangle(bx, by, 30, bh, 0x000000, 0).setDepth(12);
            frame.setStrokeStyle(2, 0x2c343d, 1);
            let topCap = currentScene.add.rectangle(bx, by - bh / 2 + 3, 32, 6, 0x38414c).setDepth(12);
            let botCap = currentScene.add.rectangle(bx, by + bh / 2 - 3, 32, 6, 0x38414c).setDepth(12);
            let midRib = currentScene.add.rectangle(bx, by, 28, 4, 0x232931).setDepth(12);
            // Subtle muted amber stencil mark (easy on the eyes)
            let mark = currentScene.add.rectangle(bx, by - 8, 12, 3, 0xb87324, 0.85).setDepth(12);
        }

        function addKineticJumpPad(jx, jy) {
            // Recessed dark steel pneumatic floor grate
            let housing = currentScene.add.rectangle(jx, jy + 1, 50, 10, 0x1d232a).setDepth(11);
            housing.setStrokeStyle(2, 0x45505c, 1);
            currentScene.physics.add.existing(housing, true);
            brJumpPadsGroup.add(housing);

            // Grate slats & soft teal vent core
            let ventCore = currentScene.add.rectangle(jx, jy, 38, 4, 0x3a7d8c, 0.85).setDepth(12);
            [-12, 0, 12].forEach(ox => {
                currentScene.add.rectangle(jx + ox, jy, 2, 8, 0x15191f).setDepth(12);
            });

            // Subtle rising steam/ion wisps so the vent reads naturally in the environment
            currentScene.time.addEvent({
                delay: 520,
                loop: true,
                callback: () => {
                    if (!housing || !housing.active) return;
                    let wx = jx + Phaser.Math.Between(-14, 14);
                    let wisp = currentScene.add.circle(wx, jy - 4, Phaser.Math.Between(2, 3), 0x88bac4, 0.45).setDepth(12);
                    currentScene.tweens.add({
                        targets: wisp,
                        y: jy - 26,
                        alpha: 0,
                        scale: 1.5,
                        duration: 550,
                        onComplete: () => wisp.destroy()
                    });
                }
            });
        }

        function addHazardTrench(startX, endX) {
            let w = endX - startX;
            let cx = startX + w / 2;
            let zone = currentScene.add.rectangle(cx, 380, w, 20, 0x000000, 0);
            currentScene.physics.add.existing(zone, true);
            brHazardsGroup.add(zone);

            // Riveted steel retaining bulkheads framing both ends of the trench
            [startX - 5, endX + 5].forEach(wx => {
                let bulkhead = currentScene.add.rectangle(wx, 378, 12, 34, 0x242b33).setDepth(11);
                bulkhead.setStrokeStyle(2, 0x434e59, 1);
            });

            let g = currentScene.add.graphics().setDepth(9);
            brHazardLayers.push({ g: g, startX: startX, width: w });

            // Occasional subtle molten embers rising from the slag trench
            currentScene.time.addEvent({
                delay: 480,
                loop: true,
                callback: () => {
                    let ex = Phaser.Math.Between(startX + 12, endX - 12);
                    let ember = currentScene.add.circle(ex, 374, 2, 0xd96b27, 0.75).setDepth(10);
                    currentScene.tweens.add({
                        targets: ember,
                        y: 348,
                        x: ex + Phaser.Math.Between(-10, 10),
                        alpha: 0,
                        duration: 650,
                        onComplete: () => ember.destroy()
                    });
                }
            });
        }

        // Place Armored Bulkheads across ground sectors and wide floating islands
        [
            { x: 620,  y: 348, h: 52 },
            { x: 1380, y: 253, h: 48 },
            { x: 1620, y: 348, h: 52 },
            { x: 2380, y: 233, h: 48 },
            { x: 2680, y: 348, h: 52 },
            { x: 3440, y: 248, h: 48 },
            { x: 3740, y: 348, h: 52 },
            { x: 4520, y: 243, h: 48 },
            { x: 4820, y: 348, h: 52 }
        ].forEach(b => addBlastBarricade(b.x, b.y, b.h));

        // Place Recessed Pneumatic Floor Vents to launch players & AI onto high floating islands
        [720, 1720, 2780, 3840, 4920].forEach(jx => addKineticJumpPad(jx, 370));

        // Place Riveted Molten Slag Containment Trenches in low valleys
        addHazardTrench(1050, 1230);
        addHazardTrench(2080, 2260);
        addHazardTrench(3120, 3300);
        addHazardTrench(4180, 4360);

        currentScene.physics.add.collider(player, brObstaclesGroup);`;

    if (oldObstacleSectionRegex.test(code)) {
        code = code.replace(oldObstacleSectionRegex, () => styledObstacleSection);
        console.log('  Replaced obstacle builders in: ' + file);
    }

    // 3. Restyle the trench wave colors from bright neon cyan to deep molten slag tones matching the Outpost/Foundry palette
    const oldTrenchRenderRegex = /\/\/ Render glowing Bio-Plasma hazard trenches[\s\S]*?g\.lineTo\(layer\.startX \+ layer\.width, 400\)\.closePath\(\)\.fillPath\(\);\s*\}\);/;
    const warmSlagRender = `// Render low-glare industrial molten slag inside containment trenches
                brHazardLayers.forEach(layer => {
                    let g = layer.g;
                    g.clear();
                    g.fillStyle(0x260c05, 0.96).fillRect(layer.startX, 372, layer.width, 28);
                    g.fillStyle(0x7a2810, 0.90).beginPath().moveTo(layer.startX, 400);
                    for (let x = layer.startX; x <= layer.startX + layer.width; x += 8) {
                        let wy = 371 + Math.sin((x * 0.05) + (now * 0.003)) * 2.5;
                        g.lineTo(x, wy);
                    }
                    g.lineTo(layer.startX + layer.width, 400).closePath().fillPath();
                    g.lineStyle(1.5, 0xc45824, 0.85).beginPath();
                    for (let x = layer.startX; x <= layer.startX + layer.width; x += 8) {
                        let wy = 371 + Math.sin((x * 0.05) + (now * 0.003)) * 2.5;
                        if (x === layer.startX) g.moveTo(x, wy); else g.lineTo(x, wy);
                    }
                    g.strokePath();
                });`;

    if (oldTrenchRenderRegex.test(code)) {
        code = code.replace(oldTrenchRenderRegex, () => warmSlagRender);
    }

    // Also update hazard damage callout text from "PLASMA VAT!" to "SLAG BURN!"
    code = code.replace(/'PLASMA VAT!'/g, "'SLAG BURN!'");

    // Verify JS syntax
    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    fs.writeFileSync(file, code, 'utf8');
    console.log('  Verified & saved: ' + file);
});
