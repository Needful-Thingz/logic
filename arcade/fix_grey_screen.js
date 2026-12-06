const fs = require('fs');
const vm = require('vm');

const SUPABASE_URL = 'https://zndgwxlnwftschvwwvob.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q';

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Verified & saved: ' + name + ' (' + content.length + ' bytes)');
}

const terminalHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vanguard X - Armory Terminal</title>
    <style>
        * { box-sizing: border-box; }
        html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            min-height: 100vh;
            background-color: #0b0f17;
            color: #e0fbfc;
            font-family: monospace;
            overflow-y: auto;
        }
        .shell {
            max-width: 920px;
            margin: 0 auto;
            padding: 10px 12px 24px 12px;
        }
        .panel {
            background: #101824;
            border: 1px solid #00aaff;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 10px;
        }
        .header-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        h1 {
            margin: 0;
            font-size: 17px;
            color: #00ffff;
            letter-spacing: 1px;
            cursor: pointer;
        }
        .badge {
            display: inline-block;
            margin-top: 3px;
            padding: 2px 6px;
            font-size: 10px;
            border-radius: 3px;
            background: #002b36;
            color: #00ffff;
            border: 1px solid #00ffff;
        }
        .op-box {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;
            background: #08121c;
            border: 1px solid #00aaff;
            border-radius: 5px;
            padding: 5px 8px;
        }
        .op-box input {
            width: 130px;
            padding: 5px 7px;
            background: #050a10;
            color: #00ffcc;
            border: 1px solid #00aaff;
            border-radius: 3px;
            font-family: monospace;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .btn {
            padding: 6px 10px;
            border-radius: 4px;
            font-family: monospace;
            font-size: 11px;
            font-weight: bold;
            cursor: pointer;
            border: none;
            text-decoration: none;
            display: inline-block;
        }
        .btn-cyan { background: #00ffff; color: #051018; }
        .btn-amber { background: #2b1e00; color: #ffaa00; border: 1px solid #ffaa00; }
        .credits {
            font-size: 15px;
            font-weight: bold;
            color: #ffaa00;
            background: #1b1405;
            border: 1px solid #ffaa00;
            padding: 5px 10px;
            border-radius: 4px;
        }
        .pods-wrap {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 10px;
        }
        .pod {
            flex: 1 1 260px;
            background: #111926;
            border: 1px solid #1e3a4c;
            border-radius: 6px;
            padding: 10px;
        }
        .pod h3 {
            margin: 0 0 6px 0;
            font-size: 13px;
            color: #00ffcc;
            border-bottom: 1px solid #1e3a4c;
            padding-bottom: 4px;
        }
        .pod label {
            display: block;
            font-size: 11px;
            color: #88c0d0;
            margin: 6px 0 2px 0;
        }
        .pod select {
            width: 100%;
            padding: 6px;
            background: #080d14;
            color: #ffffff;
            border: 1px solid #2b4c63;
            border-radius: 4px;
            font-family: monospace;
            font-size: 12px;
        }
        .sec-title {
            font-size: 13px;
            font-weight: bold;
            color: #ffaa00;
            margin: 0 0 8px 0;
        }
        .deploy-wrap {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .btn-mode {
            flex: 1 1 165px;
            padding: 10px 8px;
            background: #003b54;
            color: #00ffff;
            border: 1px solid #00ffff;
            border-radius: 5px;
            font-family: monospace;
            font-size: 12px;
            font-weight: bold;
            cursor: pointer;
            text-align: center;
        }
        .btn-mode.pvp { background: #38103a; color: #ff88ff; border-color: #ff44ff; }
        .btn-mode.br  { background: #472700; color: #ffcc00; border-color: #ffaa00; }
        .vault-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 7px 10px;
            margin-bottom: 6px;
            background: #09111a;
            border: 1px solid #1c3344;
            border-radius: 4px;
        }
    </style>
</head>
<body>
    <div class="shell">
        <div class="panel header-row">
            <div>
                <h1 id="terminal-title">VANGUARD ARMORY TERMINAL</h1>
                <div id="economy-badge" class="badge">PUBLIC AUDIT MODE (TAP TITLE 5X FOR FOUNDER)</div>
            </div>

            <div class="op-box">
                <span style="font-size:11px;">OP: <strong id="vx-active-callsign" style="color:#00ffcc;">VANGUARD_OP</strong></span>
                <input id="vx-inline-name-input" type="text" maxlength="18" placeholder="ENTER USERNAME">
                <button id="vx-inline-name-save" type="button" class="btn btn-cyan">SAVE</button>
                <a href="login.html" class="btn btn-amber">ACCOUNT</a>
            </div>

            <div id="credit-balance" class="credits">100 CR</div>
        </div>

        <div class="pods-wrap">
            <div class="pod">
                <h3>DROP POD 1 (LEAD)</h3>
                <label>Operator Class</label>
                <select id="p1-class" class="pod-sel">
                    <option value="Vanguard" selected>Vanguard (Balanced)</option>
                    <option value="Recon">Recon (Marksman)</option>
                    <option value="Heavy">Heavy (Demolitions)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p1-primary" class="pod-sel">
                    <option value="Rifle" selected>Assault Rifle</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p1-secondary" class="pod-sel gear-sel">
                    <option value="Shotgun" selected>Pump Shotgun</option>
                    <option value="Sniper">Heavy Sniper</option>
                    <option value="Rocket">RPG Launcher</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p1-ult" class="pod-sel gear-sel ult-select">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p1-melee" class="pod-sel">
                    <option value="Whip" selected>Energy Whip</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Sword">Broadsword</option>
                    <option value="Knife">Combat Knife</option>
                </select>
            </div>

            <div class="pod">
                <h3>DROP POD 2 (SUPPORT)</h3>
                <label>Operator Class</label>
                <select id="p2-class" class="pod-sel">
                    <option value="Recon" selected>Recon (Marksman)</option>
                    <option value="Vanguard">Vanguard (Balanced)</option>
                    <option value="Heavy">Heavy (Demolitions)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p2-primary" class="pod-sel">
                    <option value="Rifle" selected>Assault Rifle</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p2-secondary" class="pod-sel gear-sel">
                    <option value="Sniper" selected>Heavy Sniper</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Rocket">RPG Launcher</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p2-ult" class="pod-sel gear-sel ult-select">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p2-melee" class="pod-sel">
                    <option value="Knife" selected>Combat Knife</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Whip">Energy Whip</option>
                    <option value="Sword">Broadsword</option>
                </select>
            </div>

            <div class="pod">
                <h3>DROP POD 3 (ANCHOR)</h3>
                <label>Operator Class</label>
                <select id="p3-class" class="pod-sel">
                    <option value="Heavy" selected>Heavy (Demolitions)</option>
                    <option value="Vanguard">Vanguard (Balanced)</option>
                    <option value="Recon">Recon (Marksman)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p3-primary" class="pod-sel">
                    <option value="Shotgun" selected>Pump Shotgun</option>
                    <option value="Rifle">Assault Rifle</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p3-secondary" class="pod-sel gear-sel">
                    <option value="Rocket" selected>RPG Launcher</option>
                    <option value="Sniper">Heavy Sniper</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p3-ult" class="pod-sel gear-sel ult-select">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p3-melee" class="pod-sel">
                    <option value="Sword" selected>Broadsword</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Whip">Energy Whip</option>
                    <option value="Knife">Combat Knife</option>
                </select>
            </div>
        </div>

        <div class="panel">
            <div class="sec-title">COMBAT DEPLOYMENT SECTORS</div>
            <div class="deploy-wrap">
                <button type="button" class="btn-mode" data-target="level1.html">STAGE 1: OUTPOST</button>
                <button type="button" class="btn-mode" data-target="level2.html">STAGE 2: REFINERY</button>
                <button type="button" class="btn-mode" data-target="level3.html">STAGE 3: FOUNDRY</button>
                <button type="button" class="btn-mode" data-target="level4.html">STAGE 4: CITADEL</button>
                <button type="button" class="btn-mode br" data-target="battleroyale.html">BATTLE ROYALE</button>
                <button type="button" class="btn-mode pvp" data-target="teambattle.html">3V3 TEAM BATTLE</button>
                <button type="button" class="btn-mode pvp" data-target="pvp1v1.html">1V1 PROVING GROUNDS</button>
                <button type="button" class="btn-mode" data-target="arena.html">ENDLESS HORDE</button>
            </div>
        </div>

        <div class="panel">
            <div class="sec-title">ARMORY VAULT (APEX FIREARMS &amp; ULT DRONES)</div>
            <div id="vault-items"></div>
        </div>
    </div>

    <script>
        const SB_URL = '${SUPABASE_URL}';
        const SB_KEY = '${SUPABASE_ANON}';

        const GEAR_CATALOG = [
            { key: 'Plasma_Devastator',       name: 'APEX: Plasma Devastator',       cost: 2500, dbCol: 'unlock_plasma_devastator', kind: 'APEX Firearm' },
            { key: 'Arc_Lightning_Projector', name: 'APEX: Arc-Lightning Projector', cost: 3000, dbCol: 'unlock_arc_lightning',     kind: 'APEX Firearm' },
            { key: 'Singularity_Cannon',      name: 'APEX: Singularity Cannon',      cost: 4000, dbCol: 'unlock_singularity_cannon', kind: 'APEX Firearm' },
            { key: 'ult_pyro',                name: 'ULT: Pyro Mortar Drone',        cost: 3500, dbCol: 'unlock_ult_pyro',          kind: 'ULT Drone' },
            { key: 'ult_tesla',               name: 'ULT: Tesla Arc Drone',          cost: 4500, dbCol: 'unlock_ult_tesla',         kind: 'ULT Drone' }
        ];

        const spriteMap = { Vanguard: 'vanguard', Recon: 'recon', Heavy: 'heavy' };
        const colorMap  = { Vanguard: 0x00aaff,   Recon: 0xaaaa00, Heavy: 0xaa00ff };

        function isFounderMode() {
            return localStorage.getItem('nt_economy_mode') === 'founder';
        }

        function getUnlockedItems() {
            if (isFounderMode()) return GEAR_CATALOG.map(g => g.key);
            try {
                const arr = JSON.parse(localStorage.getItem('nt_unlocked_items') || '[]');
                return Array.isArray(arr) ? arr : [];
            } catch (e) { return []; }
        }

        function isItemUnlocked(key) {
            const item = GEAR_CATALOG.find(g => g.key === key);
            if (!item) return true;
            if (isFounderMode()) return true;
            return getUnlockedItems().includes(item.key);
        }

        function saveSquadLoadout() {
            const defaultSecs = { Vanguard: 'Shotgun', Recon: 'Sniper', Heavy: 'Rocket' };
            const roster = [1, 2, 3].map(i => {
                const cls = document.getElementById('p' + i + '-class').value;
                const gun1 = document.getElementById('p' + i + '-primary').value;
                let gun2 = document.getElementById('p' + i + '-secondary').value;
                if (!isItemUnlocked(gun2)) gun2 = defaultSecs[cls] || 'Shotgun';
                if (gun2 === gun1) gun2 = (gun1 === 'Shotgun') ? (cls === 'Heavy' ? 'Rocket' : 'Rifle') : 'Shotgun';
                let ultUnit = document.getElementById('p' + i + '-ult').value;
                if (!isItemUnlocked(ultUnit)) ultUnit = 'drone_laser';
                const melee = document.getElementById('p' + i + '-melee').value;
                return {
                    name: cls,
                    spriteKey: spriteMap[cls] || 'vanguard',
                    color: colorMap[cls] || 0x00aaff,
                    melee: melee,
                    gun1: gun1,
                    gun2: gun2,
                    ultUnit: ultUnit
                };
            });
            localStorage.setItem('nt_roster', JSON.stringify(roster));
            localStorage.setItem('nt_ult_unit', roster[0].ultUnit);
        }

        function syncPlayerRowToSupabase(patchObj) {
            try {
                const rawSession = localStorage.getItem('sb-zndgwxlnwftschvwwvob-auth-token');
                if (!rawSession || typeof window.fetch !== 'function') return;
                const parsed = JSON.parse(rawSession);
                const token = parsed && parsed.access_token;
                const userId = parsed && parsed.user && parsed.user.id;
                if (!token || !userId) return;

                window.fetch(SB_URL + '/rest/v1/players?id=eq.' + encodeURIComponent(userId), {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SB_KEY,
                        'Authorization': 'Bearer ' + token,
                        'Prefer': 'return=minimal'
                    },
                    body: JSON.stringify(Object.assign({ updated_at: new Date().toISOString() }, patchObj))
                }).catch(() => {});
            } catch (e) {}
        }

        function purchaseVaultItem(key) {
            const item = GEAR_CATALOG.find(g => g.key === key);
            if (!item || isItemUnlocked(key)) return;
            let credits = parseInt(localStorage.getItem('nt_credits') || '100', 10);
            if (credits < item.cost) {
                alert('INSUFFICIENT CREDITS: ' + item.name + ' costs ' + item.cost.toLocaleString() + ' CR (Balance: ' + credits.toLocaleString() + ' CR).');
                return;
            }
            credits -= item.cost;
            localStorage.setItem('nt_credits', String(credits));
            const unlocked = getUnlockedItems();
            if (!unlocked.includes(key)) unlocked.push(key);
            localStorage.setItem('nt_unlocked_items', JSON.stringify(unlocked));

            const dbPatch = { credits: credits };
            dbPatch[item.dbCol] = true;
            syncPlayerRowToSupabase(dbPatch);

            refreshArmoryUI();
            alert('UNLOCKED: ' + item.name + ' is now ready in your Drop Pods!');
        }

        function refreshArmoryUI() {
            if (!isFounderMode()) {
                localStorage.setItem('nt_economy_mode', 'public');
                if (!localStorage.getItem('nt_credits') || parseInt(localStorage.getItem('nt_credits'), 10) >= 90000) {
                    localStorage.setItem('nt_credits', '100');
                }
            }
            const credits = parseInt(localStorage.getItem('nt_credits') || '100', 10);
            document.getElementById('credit-balance').textContent = credits.toLocaleString() + ' CR';

            const badge = document.getElementById('economy-badge');
            if (isFounderMode()) {
                badge.textContent = 'FOUNDER KEY ACTIVE (TAP TITLE 5X FOR PUBLIC)';
                badge.style.color = '#ffaa00';
                badge.style.borderColor = '#ffaa00';
            } else {
                badge.textContent = 'PUBLIC AUDIT MODE (TAP TITLE 5X FOR FOUNDER)';
                badge.style.color = '#00ffff';
                badge.style.borderColor = '#00ffff';
            }

            [1, 2, 3].forEach(i => {
                ['secondary', 'ult'].forEach(slot => {
                    const sel = document.getElementById('p' + i + '-' + slot);
                    if (!sel) return;
                    Array.from(sel.options).forEach(opt => {
                        const item = GEAR_CATALOG.find(g => g.key === opt.value);
                        if (!item) return;
                        const ok = isItemUnlocked(item.key);
                        opt.disabled = !ok;
                        opt.textContent = ok ? item.name : '[LOCKED - ' + item.cost.toLocaleString() + ' CR] ' + item.name;
                    });
                    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) {
                        const fallback = Array.from(sel.options).find(o => !o.disabled);
                        if (fallback) sel.value = fallback.value;
                    }
                });
            });

            const vaultEl = document.getElementById('vault-items');
            vaultEl.innerHTML = '';
            GEAR_CATALOG.forEach(item => {
                const ok = isItemUnlocked(item.key);
                const row = document.createElement('div');
                row.className = 'vault-row';

                const info = document.createElement('div');
                info.innerHTML = '<strong style="color:#fff;font-size:12px;">' + item.name + '</strong>' +
                    '<div style="color:#88c0d0;font-size:10px;">' + item.kind + '</div>';

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn';
                btn.textContent = ok ? 'UNLOCKED' : 'BUY (' + item.cost.toLocaleString() + ' CR)';
                btn.style.background = ok ? '#003322' : '#2a1515';
                btn.style.color = ok ? '#00ff88' : '#ff6666';
                btn.style.border = ok ? '1px solid #00ff88' : '1px solid #ff4444';
                if (ok) {
                    btn.disabled = true;
                } else {
                    btn.addEventListener('click', () => purchaseVaultItem(item.key));
                }

                row.appendChild(info);
                row.appendChild(btn);
                vaultEl.appendChild(row);
            });

            saveSquadLoadout();
        }

        function cleanCallsign(raw) {
            return (raw || '').trim().replace(/[^a-zA-Z0-9_\\- ]/g, '').slice(0, 18);
        }

        function saveOperatorName(newName) {
            localStorage.setItem('nt_username', newName);
            document.getElementById('vx-active-callsign').textContent = newName.toUpperCase();
            const inp = document.getElementById('vx-inline-name-input');
            const btn = document.getElementById('vx-inline-name-save');
            if (inp) inp.value = newName.toUpperCase();
            if (btn) {
                btn.textContent = 'SAVED!';
                btn.style.background = '#00ff88';
                setTimeout(() => { btn.textContent = 'SAVE'; btn.style.background = '#00ffff'; }, 1200);
            }
            syncPlayerRowToSupabase({ username: newName });
        }

        // Bind all UI controls cleanly after DOM is ready
        const savedName = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();
        document.getElementById('vx-active-callsign').textContent = savedName;
        document.getElementById('vx-inline-name-input').value = savedName;

        document.getElementById('vx-inline-name-save').addEventListener('click', () => {
            const cleaned = cleanCallsign(document.getElementById('vx-inline-name-input').value);
            if (cleaned) saveOperatorName(cleaned);
        });

        document.querySelectorAll('.pod-sel').forEach(sel => {
            sel.addEventListener('change', () => {
                const item = GEAR_CATALOG.find(g => g.key === sel.value);
                if (item && !isItemUnlocked(item.key)) {
                    const fallback = Array.from(sel.options).find(o => !GEAR_CATALOG.some(g => g.key === o.value && !isItemUnlocked(g.value)));
                    if (fallback) sel.value = fallback.value;
                    alert(item.name + ' is LOCKED! Earn ' + item.cost.toLocaleString() + ' CR in combat to unlock it.');
                }
                saveSquadLoadout();
            });
        });

        document.querySelectorAll('.btn-mode').forEach(btn => {
            btn.addEventListener('click', () => {
                saveSquadLoadout();
                const target = btn.getAttribute('data-target');
                if (target) window.location.href = target;
            });
        });

        let taps = 0, tapTimer = null;
        document.getElementById('terminal-title').addEventListener('click', () => {
            taps++;
            clearTimeout(tapTimer);
            tapTimer = setTimeout(() => { taps = 0; }, 1800);
            if (taps >= 5) {
                taps = 0;
                if (isFounderMode()) {
                    localStorage.setItem('nt_economy_mode', 'public');
                    localStorage.setItem('nt_credits', '100');
                    localStorage.setItem('nt_unlocked_items', '[]');
                    alert('PUBLIC AUDIT MODE: Reset to 100 CR with APEX & ULT gear locked.');
                } else {
                    localStorage.setItem('nt_economy_mode', 'founder');
                    localStorage.setItem('nt_credits', '99999');
                    alert('FOUNDER KEY ACTIVATED: 99,999 CR + All APEX & ULT gear unlocked!');
                }
                refreshArmoryUI();
            }
        });

        refreshArmoryUI();
    <\/script>
</body>
</html>`;

// Verify JS syntax cleanly with Node VM before writing
const scriptMatch = terminalHtml.match(/<script>([\s\S]*?)<\/script>/);
new vm.Script(scriptMatch[1], { filename: 'terminalHtml#inline' });

saveBoth('index.html', terminalHtml);
saveBoth('armory.html', terminalHtml);
