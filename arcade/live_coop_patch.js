const fs = require('fs');

// ============================================================================
// 1. ADD SQUAD PARTY CODE & AUTO-MATCHMAKING BAR TO ARMORY (index.html / armory.html)
// ============================================================================
['www/index.html', 'index.html', 'www/armory.html', 'armory.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    const squadBarHtml = `    <div class="mode-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px; padding-bottom:6px; border-bottom:1px solid #1e293b;">
            <div style="font-size:11px; color:#00ff88; font-weight:bold;">● LIVE MULTIPLAYER READY (AUTO BOT-FILL IF SOLO)</div>
            <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:10px; color:#94a3b8;">SQUAD CODE (TEAM UP WITH FRIENDS):</span>
                <input id="squad-code" type="text" value="PUBLIC" maxlength="8" style="width:75px; padding:3px 6px; font-size:11px; font-weight:bold; color:#00ffff; background:#090d16; border:1px solid #00ffff; border-radius:4px; text-transform:uppercase; text-align:center;">
            </div>
        </div>
        <div style="font-size:10px; color:#94a3b8;">CAMPAIGN & SOLO AI: +25-45 CR | LIVE CO-OP & PVP WITH PLAYERS: +350-400 CR</div>`;

    c = c.replace(/<div class="mode-panel">\s*<div style="font-size:10px; color:#94a3b8;">[^<]*<\/div>/, squadBarHtml);

    // Pass squad code in URL when deploying to Team Battle, Battle Royale, or 1v1
    const updatedDeployFn = `function deployTo(targetUrl) {
            saveSquadLoadout();
            const sqEl = document.getElementById('squad-code');
            const sqCode = sqEl && sqEl.value.trim() ? sqEl.value.trim().toUpperCase() : 'PUBLIC';
            const sep = targetUrl.includes('?') ? '&' : '?';
            window.location.href = targetUrl + sep + 'squad=' + encodeURIComponent(sqCode);
        }`;

    c = c.replace(/function deployTo\(targetUrl\)\s*\{[\s\S]*?\}/, updatedDeployFn);
    fs.writeFileSync(file, c, 'utf8');
    console.log('Added Live Squad Party Code bar to: ' + file);
});

// ============================================================================
// 2. INJECT SUPABASE REALTIME CO-OP TEAMING & LIVE PVP INTO teambattle.html,
//    battleroyale.html, AND pvp1v1.html
// ============================================================================
const mpFiles = ['www/teambattle.html', 'teambattle.html', 'www/battleroyale.html', 'battleroyale.html', 'www/pvp1v1.html', 'pvp1v1.html'];

mpFiles.forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // A. Ensure Supabase JS SDK is loaded in <head>
    if (!c.includes('@supabase/supabase-js@2')) {
        c = c.replace(
            '<script src="https://cdn.jsdelivr.net/npm/phaser@3.55.2/dist/phaser.js"></script>',
            '<script src="https://cdn.jsdelivr.net/npm/phaser@3.55.2/dist/phaser.js"></script>\n    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>'
        );
    }

    // B. Track AI Ally Bots in an array inside teambattle.html so they despawn when real human teammates join
    if (file.includes('teambattle.html')) {
        c = c.replace('let alliesGroup = this.physics.add.group();', 'let alliesGroup = this.physics.add.group();\n        window.aiAllyBots = [];');
        c = c.replace('alliesGroup.add(ally);', 'alliesGroup.add(ally);\n            window.aiAllyBots.push({ sprite: ally, bar: aBar, tag: aTag });');
    }

    // C. Inject Supabase Realtime Co-Op Teammate & Live Rival Networking Engine
    const realtimeEngine = `
        // --- SUPABASE REALTIME CO-OP SQUAD & LIVE PVP ENGINE ---
        window.hasLiveHumans = false;
        const urlParams = new URLSearchParams(window.location.search);
        const mySquadCode = (urlParams.get('squad') || 'PUBLIC').toUpperCase();
        const isTeamMode = window.location.pathname.includes('teambattle');
        const modeChannelName = isTeamMode ? 'vgx_teambattle_' + mySquadCode : (window.location.pathname.includes('pvp1v1') ? 'vgx_pvp1v1' : 'vgx_dropzone');
        const myNetId = 'op_' + Math.random().toString(36).substring(2, 9);
        const joinedAtTime = Date.now();
        let netRoom = null;
        let remotePlayers = {};
        let lastNetSend = 0;

        if (window.supabase) {
            try {
                const supabaseClient = window.supabase.createClient(
                    'https://zndgwxlnwftschvwwvob.supabase.co',
                    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q'
                );

                netRoom = supabaseClient.channel(modeChannelName, { config: { broadcast: { self: false } } });

                // 1. Sync Online Players: Assign Teammates vs Opponents & Replace AI Bots
                netRoom.on('presence', { event: 'sync' }, () => {
                    const state = netRoom.presenceState();
                    const allPeers = [];
                    for (const k in state) {
                        if (state[k] && state[k][0]) allPeers.push(state[k][0]);
                    }
                    allPeers.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));

                    const myIndex = allPeers.findIndex(p => p.id === myNetId);
                    const myTeam = (isTeamMode && myIndex >= 3) ? 'bravo' : 'alpha';

                    const activePeerIds = new Set();
                    let humanAlliesCount = 0;

                    allPeers.forEach((peer, idx) => {
                        if (peer.id === myNetId) return;
                        activePeerIds.add(peer.id);
                        window.hasLiveHumans = true;

                        // First 3 players in a Squad Channel are Teammates (Team Alpha); players 4-6 are Opponents (Team Bravo)
                        const peerTeam = (isTeamMode && idx >= 3) ? 'bravo' : 'alpha';
                        const isTeammate = isTeamMode && (peerTeam === myTeam);
                        if (isTeammate) humanAlliesCount++;

                        if (!remotePlayers[peer.id]) {
                            let sKey = peer.spriteKey || 'vanguard';
                            let rp = currentScene.physics.add.sprite(peer.x || 250, peer.y || 180, sKey);
                            rp.setScale(2);
                            rp.body.setSize(18, 37); rp.body.setOffset(19, 0);
                            rp.body.setCollideWorldBounds(true);
                            currentScene.physics.add.collider(rp, platforms);

                            let tagColor = isTeammate ? '#00ffff' : '#ff3366';
                            let tagLabel = isTeammate ? '★ LIVE ALLY' : '⚔ LIVE PLAYER';
                            let rpTag = currentScene.add.text(rp.x, rp.y - 50, tagLabel, {
                                fontSize: '10px', fill: tagColor, fontStyle: 'bold', backgroundColor: '#000000'
                            }).setOrigin(0.5).setDepth(15);

                            let rpBars = currentScene.add.graphics().setDepth(14);
                            rp.isTeammate = isTeammate;
                            rp.netTag = rpTag;
                            rp.enemyData = {
                                isBoss: false, isLivePlayer: true, peerId: peer.id, spriteKey: sKey,
                                hp: 160, maxHp: 160, armor: 60, maxArmor: 60, state: 'idle',
                                canAttack: false, isStunned: true, bars: rpBars
                            };

                            if (!isTeammate) {
                                enemiesGroup.add(rp);
                            }
                            remotePlayers[peer.id] = rp;
                            showCenterMessage(isTeammate ? 'LIVE TEAMMATE JOINED SQUAD!' : 'LIVE CHALLENGER ENTERED ARENA!', tagColor);
                        }
                    });

                    // If human teammates joined 3v3 Team Battle, stand down AI Ally Bots so squad stays 3v3
                    if (isTeamMode && window.aiAllyBots) {
                        while (humanAlliesCount > 0 && window.aiAllyBots.length > (2 - humanAlliesCount) && window.aiAllyBots.length > 0) {
                            let botObj = window.aiAllyBots.pop();
                            if (botObj.bar) botObj.bar.destroy();
                            if (botObj.tag) botObj.tag.destroy();
                            if (botObj.sprite) botObj.sprite.destroy();
                        }
                    }

                    // Clean up disconnected players
                    for (const pid in remotePlayers) {
                        if (!activePeerIds.has(pid)) {
                            if (remotePlayers[pid].netTag) remotePlayers[pid].netTag.destroy();
                            if (remotePlayers[pid].enemyData && remotePlayers[pid].enemyData.bars) remotePlayers[pid].enemyData.bars.destroy();
                            remotePlayers[pid].destroy();
                            delete remotePlayers[pid];
                        }
                    }
                });

                // 2. Receive Live Movement & Animations from Teammates & Opponents
                netRoom.on('broadcast', { event: 'player_move' }, (msg) => {
                    const d = msg.payload;
                    const rp = remotePlayers[d.id];
                    if (rp && rp.active) {
                        rp.x = Phaser.Math.Linear(rp.x, d.x, 0.5);
                        rp.y = Phaser.Math.Linear(rp.y, d.y, 0.5);
                        rp.setFlipX(d.flipX);
                        if (d.anim && rp.anims) rp.anims.play(d.anim, true);
                        if (rp.netTag) rp.netTag.setPosition(rp.x, rp.y - 50);
                    }
                });

                // 3. Receive Live Gunshots from Teammates (damages enemies!) & Opponents (damages you!)
                netRoom.on('broadcast', { event: 'player_shoot' }, (msg) => {
                    const d = msg.payload;
                    const rp = remotePlayers[d.id];
                    if (!rp || !rp.active || !currentScene) return;
                    let bColor = rp.isTeammate ? 0x00ffff : 0xff3366;
                    let proj = currentScene.add.rectangle(d.x, d.y, 14, 5, bColor);
                    currentScene.physics.add.existing(proj);
                    proj.body.setAllowGravity(false);
                    currentScene.physics.velocityFromRotation(d.angle, d.speed || 1000, proj.body.velocity);
                    proj.rotation = d.angle;
                    if (rp.isTeammate) {
                        currentScene.physics.add.overlap(proj, enemiesGroup, (b, en) => {
                            if (en.enemyData && en.enemyData.state !== 'dead') {
                                b.destroy();
                                dealDamageToEnemy(en, d.dmg || 15, 0.25, 0);
                            }
                        });
                    } else {
                        proj.dmg = d.dmg || 14;
                        enemyProjectiles.add(proj);
                        proj.body.setAllowGravity(false);
                        currentScene.physics.velocityFromRotation(d.angle, d.speed || 1000, proj.body.velocity);
                    }
                    currentScene.time.delayedCall(1200, () => { if (proj.active) proj.destroy(); });
                });

                netRoom.subscribe(async (status) => {
                    if (status === 'SUBSCRIBED') {
                        await netRoom.track({
                            id: myNetId, x: player.x, y: player.y,
                            spriteKey: activeCharDef.spriteKey, squadCode: mySquadCode, joinedAt: joinedAtTime
                        });
                    }
                });

                // Broadcast our position every 65ms and hook shootGun to broadcast live shots
                currentScene.events.on('update', () => {
                    if (!netRoom || playerHealth <= 0 || isPaused) return;
                    if (currentScene.time.now > lastNetSend + 65) {
                        lastNetSend = currentScene.time.now;
                        let curAnim = (player.anims && player.anims.currentAnim) ? player.anims.currentAnim.key : (activeCharDef.spriteKey + '_unarmed_idle');
                        netRoom.send({
                            type: 'broadcast', event: 'player_move',
                            payload: { id: myNetId, x: Math.round(player.x), y: Math.round(player.y), flipX: player.flipX, anim: curAnim }
                        });
                    }
                });

                const origShootGun = shootGun;
                shootGun = function(baseAngle) {
                    origShootGun(baseAngle);
                    if (netRoom && window.hasLiveHumans) {
                        netRoom.send({
                            type: 'broadcast', event: 'player_shoot',
                            payload: { id: myNetId, x: Math.round(player.x), y: Math.round(player.y), angle: baseAngle, speed: activeGun.speed, dmg: activeGun.damage }
                        });
                    }
                };
            } catch (err) {
                console.warn('Supabase Realtime offline, running AI Bot-Fill mode:', err);
            }
        }
    `;

    if (!c.includes('SUPABASE REALTIME CO-OP SQUAD & LIVE PVP ENGINE')) {
        c = c.replace('joyStickLeft.thumb.setScrollFactor(0);', 'joyStickLeft.thumb.setScrollFactor(0);\n' + realtimeEngine);
    }

    // D. Upgrade credit payout automatically whenever window.hasLiveHumans is true!
    c = c.replace(/window\.location\.search\.includes\('live=true'\)/g, '(window.hasLiveHumans || window.location.search.includes("live=true"))');

    fs.writeFileSync(file, c, 'utf8');
    console.log('Wired Live Co-Op Teaming & Realtime PvP into: ' + file);
});
