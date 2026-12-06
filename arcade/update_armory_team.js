const fs = require('fs');

// ============================================================================
// 1. WRITE COMPACT LANDSCAPE ARMORY TERMINAL (www/index.html & www/armory.html)
//    WITH PROMINENT "3V3 TEAM BATTLE (CO-OP)" BUTTON & SQUAD CODE BAR
// ============================================================================
const armoryHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Needful Thingz - Vanguard Armory Terminal</title>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0; padding: 6px 10px;
            background: radial-gradient(circle at center, #111927 0%, #06090e 100%);
            color: #e0f2fe; font-family: 'Segoe UI', Tahoma, sans-serif;
            min-height: 100vh; display: flex; flex-direction: column; align-items: center; overflow-y: auto;
        }
        .top-header {
            display: flex; align-items: center; justify-content: space-between;
            width: 100%; max-width: 780px; margin-bottom: 4px; gap: 6px;
        }
        h1 {
            margin: 0; font-size: 16px; letter-spacing: 1px;
            color: #00ffff; text-shadow: 0 0 8px rgba(0,255,255,0.5); text-transform: uppercase;
        }
        .credit-badge {
            font-size: 11px; color: #ffaa00; font-weight: bold;
            background: rgba(15, 23, 42, 0.95); border: 1px solid #ffaa00;
            padding: 3px 8px; border-radius: 5px;
        }
        .shop-btn {
            background: linear-gradient(135deg, #10b981, #059669); color: #fff;
            border: 1px solid #34d399; border-radius: 5px; padding: 4px 8px;
            font-size: 10px; font-weight: bold; cursor: pointer; text-transform: uppercase;
        }
        .mode-panel {
            width: 100%; max-width: 780px; margin-bottom: 6px;
            background: rgba(15, 23, 42, 0.95); border: 1px solid #00ffff;
            border-radius: 7px; padding: 6px 8px; text-align: center;
        }
        .squad-bar {
            display: flex; justify-content: space-between; align-items: center;
            flex-wrap: wrap; gap: 4px; margin-bottom: 5px; padding-bottom: 4px; border-bottom: 1px solid #1e293b;
        }
        .mode-grid {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px;
        }
        .deploy-btn {
            padding: 7px 4px; font-size: 10px; font-weight: bold; text-transform: uppercase;
            border: none; border-radius: 5px; cursor: pointer; color: #fff;
        }
        .btn-team {
            background: linear-gradient(135deg, #9333ea, #6b21a8);
            border: 2px solid #00ffff; box-shadow: 0 0 10px rgba(147,51,234,0.6);
        }
        .btn-pvp { background: linear-gradient(135deg, #d97706, #b45309); border: 1px solid #fbbf24; }
        .btn-horde { background: linear-gradient(135deg, #dc2626, #991b1b); border: 1px solid #f87171; }
        .btn-campaign { background: linear-gradient(135deg, #0284c7, #0369a1); border: 1px solid #38bdf8; }
        .pods-container {
            display: flex; gap: 6px; width: 100%; max-width: 780px; justify-content: center; flex-wrap: wrap;
        }
        .drop-pod {
            background: rgba(15, 23, 42, 0.9); border: 1px solid #334155;
            border-radius: 6px; padding: 5px 7px; flex: 1; min-width: 200px;
        }
        .pod-header {
            font-weight: bold; font-size: 11px; padding: 2px; margin-bottom: 3px;
            text-align: center; border-radius: 3px;
        }
        .pod-1 { background: #004466; color: #00ffff; }
        .pod-2 { background: #554400; color: #ffff00; }
        .pod-3 { background: #3b0764; color: #e879f9; }
        label { display: block; font-size: 9px; color: #94a3b8; margin-top: 2px; text-transform: uppercase; }
        select {
            width: 100%; padding: 2px 4px; margin-top: 1px; border-radius: 3px;
            background: #090d16; color: #fff; border: 1px solid #334155; font-size: 10px;
        }
        #store-modal {
            display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.88); z-index: 200; align-items: center; justify-content: center;
        }
        .store-box {
            background: #0f172a; border: 2px solid #00ffff; border-radius: 10px;
            padding: 12px; width: 92%; max-width: 680px; max-height: 92vh; overflow-y: auto; text-align: center;
        }
        .store-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
        .store-item { background: #1e293b; border: 1px solid #475569; border-radius: 6px; padding: 8px; }
        .store-item h4 { margin: 0 0 4px 0; font-size: 11px; color: #00ffff; }
        .store-item p { margin: 0 0 6px 0; font-size: 10px; color: #cbd5e1; }
        .buy-btn {
            background: #eab308; color: #000; font-weight: bold; border: none;
            padding: 5px 8px; border-radius: 4px; font-size: 10px; cursor: pointer; width: 100%;
        }
    </style>
</head>
<body>
    <div class="top-header">
        <h1>VANGUARD ARMORY TERMINAL</h1>
        <div class="credit-badge" id="status-bar">CREDITS: 100 CR</div>
        <button class="shop-btn" onclick="openStoreModal()">+ BUY CREDITS / VIP WEAPONS</button>
    </div>

    <!-- DEPLOYMENT MODES PLACED AT TOP SO 3V3 TEAM BATTLE IS IMMEDIATELY VISIBLE -->
    <div class="mode-panel">
        <div class="squad-bar">
            <div style="font-size:10px; color:#00ff88; font-weight:bold;">● MULTIPLAYER & CO-OP READY (SOLO AI: +25-45 CR | LIVE PLAYERS: +350-400 CR)</div>
            <div style="display:flex; align-items:center; gap:5px;">
                <span style="font-size:10px; color:#00ffff; font-weight:bold;">SQUAD CODE:</span>
                <input id="squad-code" type="text" value="PUBLIC" maxlength="8" style="width:70px; padding:2px 5px; font-size:10px; font-weight:bold; color:#00ffff; background:#090d16; border:1px solid #00ffff; border-radius:4px; text-transform:uppercase; text-align:center;">
            </div>
        </div>
        <div class="mode-grid">
            <button class="deploy-btn btn-team" onclick="deployTo('teambattle.html')">★ 3V3 TEAM BATTLE (CO-OP)</button>
            <button class="deploy-btn btn-pvp" onclick="deployTo('battleroyale.html')">BATTLE ROYALE (DROP ZONE)</button>
            <button class="deploy-btn btn-pvp" onclick="deployTo('pvp1v1.html')">1V1 PROVING GROUNDS</button>
            <button class="deploy-btn btn-horde" onclick="deployTo('arena.html?mode=endless')">ENDLESS HORDE</button>
            <button class="deploy-btn btn-campaign" onclick="deployTo('level1.html')">STAGE 1: OUTSKIRTS</button>
            <button class="deploy-btn btn-campaign" onclick="deployTo('level2.html')">STAGE 2: CONVOY</button>
            <button class="deploy-btn btn-campaign" onclick="deployTo('level3.html')">STAGE 3: FOUNDRY</button>
            <button class="deploy-btn btn-campaign" onclick="deployTo('level4.html')">STAGE 4: CITADEL</button>
        </div>
    </div>

    <div class="pods-container">
        <div class="drop-pod">
            <div class="pod-header pod-1">DROP POD 1 (POINT)</div>
            <label>Operator Class</label>
            <select id="p1-class"><option value="Vanguard" selected>Vanguard (Assault)</option><option value="Recon">Recon (Scout)</option><option value="Heavy">Heavy (Demolition)</option></select>
            <label>Primary Firearm</label>
            <select id="p1-primary"><option value="Rifle" selected>Assault Rifle</option><option value="Shotgun">Pump Shotgun</option><option value="Pistol">Service Pistol</option></select>
            <label>Secondary / Ultimate (Unlock in Vault)</label>
            <select id="p1-secondary" class="sec-select"><option value="Shotgun" selected>Pump Shotgun</option></select>
            <label>Specialized Melee</label>
            <select id="p1-melee"><option value="Knife" selected>Combat Knife</option><option value="Sword">Broadsword</option><option value="Whip">Energy Whip</option></select>
        </div>

        <div class="drop-pod">
            <div class="pod-header pod-2">DROP POD 2 (SUPPORT)</div>
            <label>Operator Class</label>
            <select id="p2-class"><option value="Recon" selected>Recon (Scout)</option><option value="Vanguard">Vanguard (Assault)</option><option value="Heavy">Heavy (Demolition)</option></select>
            <label>Primary Firearm</label>
            <select id="p2-primary"><option value="Rifle" selected>Assault Rifle</option><option value="Shotgun">Pump Shotgun</option><option value="Pistol">Service Pistol</option></select>
            <label>Secondary / Ultimate (Unlock in Vault)</label>
            <select id="p2-secondary" class="sec-select"><option value="Pistol" selected>Service Pistol</option></select>
            <label>Specialized Melee</label>
            <select id="p2-melee"><option value="Knife" selected>Combat Knife</option><option value="Sword">Broadsword</option><option value="Whip">Energy Whip</option></select>
        </div>

        <div class="drop-pod">
            <div class="pod-header pod-3">DROP POD 3 (ANCHOR)</div>
            <label>Operator Class</label>
            <select id="p3-class"><option value="Heavy" selected>Heavy (Demolition)</option><option value="Vanguard">Vanguard (Assault)</option><option value="Recon">Recon (Scout)</option></select>
            <label>Primary Firearm</label>
            <select id="p3-primary"><option value="Shotgun" selected>Pump Shotgun</option><option value="Rifle">Assault Rifle</option><option value="Pistol">Service Pistol</option></select>
            <label>Secondary / Ultimate (Unlock in Vault)</label>
            <select id="p3-secondary" class="sec-select"><option value="Rifle" selected>Assault Rifle</option></select>
            <label>Specialized Melee</label>
            <select id="p3-melee"><option value="Sword" selected>Broadsword</option><option value="Knife">Combat Knife</option><option value="Whip">Energy Whip</option></select>
        </div>
    </div>

    <div id="store-modal">
        <div class="store-box">
            <h3 style="margin:0; color:#00ffff;">NEEDFUL THINGZ ARMORY VAULT & CREDIT STORE</h3>
            <p style="font-size:10px; color:#94a3b8; margin:4px 0;">Unlock Permanent Ultimate Weapons for your Loadout or purchase Credit Packs</p>
            <div class="store-grid">
                <div class="store-item">
                    <h4>Heavy Sniper / RPG</h4>
                    <p>Permanent Loadout Unlock</p>
                    <button class="buy-btn" onclick="unlockGear('Heavy_Pack', 5000)">UNLOCK: 5,000 CR</button>
                </div>
                <div class="store-item">
                    <h4>ULT: Plasma Devastator</h4>
                    <p>Permanent Loadout Unlock</p>
                    <button class="buy-btn" onclick="unlockGear('Plasma_Devastator', 15000)">UNLOCK: 15,000 CR</button>
                </div>
                <div class="store-item">
                    <h4>ULT: Singularity & Arc</h4>
                    <p>VIP Apex Arsenal Unlock</p>
                    <button class="buy-btn" onclick="unlockGear('Apex_Pack', 25000)">UNLOCK: 25,000 CR</button>
                </div>
                <div class="store-item" style="border-color:#10b981;">
                    <h4 style="color:#34d399;">Mercenary Pack</h4>
                    <p>+5,000 Armory Credits</p>
                    <button class="buy-btn" style="background:#10b981;color:#fff;" onclick="buyCreditPack(5000, '$1.99')">BUY ($1.99)</button>
                </div>
                <div class="store-item" style="border-color:#10b981;">
                    <h4 style="color:#34d399;">Vanguard Pack</h4>
                    <p>+15,000 Armory Credits</p>
                    <button class="buy-btn" style="background:#10b981;color:#fff;" onclick="buyCreditPack(15000, '$4.99')">BUY ($4.99)</button>
                </div>
                <div class="store-item" style="border-color:#f59e0b;">
                    <h4 style="color:#fbbf24;">Warlord VIP Crate</h4>
                    <p>+30,000 CR + All Ultimates</p>
                    <button class="buy-btn" onclick="buyCreditPack(30000, '$9.99', true)">BUY VIP ($9.99)</button>
                </div>
            </div>
            <button class="deploy-btn btn-horde" style="margin-top:10px; padding:6px 24px;" onclick="closeStoreModal()">CLOSE VAULT</button>
        </div>
    </div>

    <script>
        const colorMap = { "Vanguard": 0x00aaff, "Recon": 0xaaaa00, "Heavy": 0xaa00ff };
        const spriteMap = { "Vanguard": "vanguard", "Recon": "recon", "Heavy": "heavy" };

        if (!localStorage.getItem('nt_economy_v2')) {
            localStorage.setItem('nt_credits', '100');
            localStorage.setItem('nt_economy_v2', 'true');
        }

        function refreshArmoryUI() {
            let cr = parseInt(localStorage.getItem('nt_credits') || '100', 10);
            document.getElementById('status-bar').textContent = 'CREDITS: ' + cr + ' CR';
            let unlocked = JSON.parse(localStorage.getItem('nt_unlocked_gear') || '[]');
            document.querySelectorAll('.sec-select').forEach(sel => {
                let curVal = sel.value;
                sel.innerHTML = '<option value="Shotgun">Pump Shotgun (Standard)</option><option value="Pistol">Service Pistol (Standard)</option><option value="Rifle">Assault Rifle (Standard)</option>';
                if (unlocked.includes('Heavy_Pack')) {
                    sel.innerHTML += '<option value="Sniper">Heavy Sniper (Unlocked)</option><option value="Rocket">RPG Launcher (Unlocked)</option>';
                } else {
                    sel.innerHTML += '<option value="locked" disabled>🔒 Sniper / RPG (5,000 CR in Vault)</option>';
                }
                if (unlocked.includes('Plasma_Devastator')) {
                    sel.innerHTML += '<option value="Plasma_Devastator">★ ULT: Plasma Devastator</option>';
                } else {
                    sel.innerHTML += '<option value="locked" disabled>🔒 ULT: Plasma Devastator (15,000 CR)</option>';
                }
                if (unlocked.includes('Apex_Pack')) {
                    sel.innerHTML += '<option value="Singularity_Cannon">★ ULT: Singularity Cannon</option><option value="Arc_Lightning_Projector">★ ULT: Arc-Lightning Projector</option>';
                } else {
                    sel.innerHTML += '<option value="locked" disabled>🔒 ULT: Singularity & Arc (25,000 CR / VIP)</option>';
                }
                if (curVal && curVal !== 'locked') sel.value = curVal;
            });
        }
        refreshArmoryUI();

        function openStoreModal() { document.getElementById('store-modal').style.display = 'flex'; }
        function closeStoreModal() { document.getElementById('store-modal').style.display = 'none'; }

        function unlockGear(itemKey, cost) {
            let cr = parseInt(localStorage.getItem('nt_credits') || '100', 10);
            let unlocked = JSON.parse(localStorage.getItem('nt_unlocked_gear') || '[]');
            if (unlocked.includes(itemKey)) { alert('Already unlocked in your Armory!'); return; }
            if (cr < cost) {
                alert('INSUFFICIENT CREDITS! You need ' + cost + ' CR (Current: ' + cr + ' CR). Win Live Multiplayer matches or purchase a Credit Pack!');
                return;
            }
            cr -= cost;
            unlocked.push(itemKey);
            localStorage.setItem('nt_credits', cr.toString());
            localStorage.setItem('nt_unlocked_gear', JSON.stringify(unlocked));
            refreshArmoryUI();
            alert('ARSENAL UNLOCKED! Equip it now in your Drop Pod Secondary slot.');
        }

        function buyCreditPack(amount, priceLabel, unlockAll) {
            alert('Needful Thingz Store Billing (' + priceLabel + '): Connect Google Play Billing SKU for production release.');
        }

        function saveSquadLoadout() {
            const roster = [1, 2, 3].map(i => {
                const cls = document.getElementById('p' + i + '-class').value;
                const sec = document.getElementById('p' + i + '-secondary').value;
                return {
                    name: cls,
                    spriteKey: spriteMap[cls] || 'vanguard',
                    color: colorMap[cls] || 0x00aaff,
                    melee: document.getElementById('p' + i + '-melee').value,
                    gun1: document.getElementById('p' + i + '-primary').value,
                    gun2: (sec === 'locked' || !sec) ? 'Shotgun' : sec
                };
            });
            localStorage.setItem('nt_roster', JSON.stringify(roster));
        }

        function deployTo(targetUrl) {
            saveSquadLoadout();
            const sqEl = document.getElementById('squad-code');
            const sqCode = sqEl && sqEl.value.trim() ? sqEl.value.trim().toUpperCase() : 'PUBLIC';
            const sep = targetUrl.includes('?') ? '&' : '?';
            window.location.href = targetUrl + sep + 'squad=' + encodeURIComponent(sqCode);
        }
    </script>
</body>
</html>`;

['www/index.html', 'index.html', 'www/armory.html', 'armory.html'].forEach(f => {
    fs.writeFileSync(f, armoryHtml, 'utf8');
});
console.log('1. Wrote compact Armory Terminal with ★ 3V3 TEAM BATTLE (CO-OP) at the top!');

// ============================================================================
// 2. ALSO UPDATE armoryTerminal.js IF PRESENT SO PHASER TERMINAL HAS 3V3 BUTTON
// ============================================================================
['www/armoryTerminal.js', 'armoryTerminal.js'].forEach(f => {
    if (!fs.existsSync(f)) return;
    let c = fs.readFileSync(f, 'utf8');
    if (!c.includes('teambattle.html')) {
        c = c.replace(
            "window.location.href = 'battleroyale.html';",
            "window.location.href = 'battleroyale.html';\n        });\n        const teamBtn = this.createInteractiveButton(this.cameras.main.centerX, 620, '[ 3V3 TEAM BATTLE (CO-OP) ]', 'Team up with Live Players or AI Squadmates', '#00ffff');\n        teamBtn.btn.on('pointerdown', () => { window.location.href = 'teambattle.html';"
        );
        fs.writeFileSync(f, c, 'utf8');
        console.log('Updated Phaser armoryTerminal.js with 3v3 Team Battle button: ' + f);
    }
});
