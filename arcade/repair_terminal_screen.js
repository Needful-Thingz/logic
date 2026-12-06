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

function validateHtmlScripts(html, label) {
    if (!html || !/<html/i.test(html) || !/<\/body>/i.test(html) || !/<\/html>/i.test(html)) {
        return false;
    }
    try {
        const scripts = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
        if (scripts.length === 0) return false;
        scripts.forEach((m, idx) => {
            new vm.Script(m[1], { filename: label + '#script' + idx });
        });
        return true;
    } catch (e) {
        console.warn('  Syntax check failed on ' + label + ':', e.message);
        return false;
    }
}

// Complete, self-contained, syntax-verified Vanguard Armory Terminal HTML
const cleanArmoryTerminalHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vanguard X - Armory Terminal</title>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2" defer><\/script>
    <style>
        * { box-sizing: border-box; }
        html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            min-height: 100vh;
            background-color: #0b0f17 !important;
            color: #e0fbfc;
            font-family: 'Courier New', Courier, monospace;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
        }
        .terminal-shell {
            max-width: 960px;
            margin: 0 auto;
            padding: 10px 14px 26px 14px;
        }
        .top-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            background: #101824;
            border: 1.5px solid #00ffff;
            border-radius: 6px;
            padding: 8px 12px;
            margin-bottom: 10px;
        }
        .title-group h1 {
            margin: 0;
            font-size: 18px;
            color: #00ffff;
            letter-spacing: 1.5px;
            cursor: pointer;
            user-select: none;
        }
        .audit-badge {
            display: inline-block;
            margin-top: 3px;
            padding: 2px 7px;
            font-size: 10px;
            border-radius: 3px;
            background: #002b36;
            color: #00ffff;
            border: 1px solid #00ffff;
        }
        .callsign-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;
            background: #08121c;
            border: 1px solid #00aaff;
            border-radius: 5px;
            padding: 5px 8px;
        }
        .callsign-bar input {
            width: 135px;
            padding: 5px 7px;
            background: #050a10;
            color: #00ffcc;
            border: 1px solid #00aaff;
            border-radius: 3px;
            font-family: monospace;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
            outline: none;
        }
        .btn-sm {
            padding: 5px 9px;
            border-radius: 3px;
            font-family: monospace;
            font-size: 11px;
            font-weight: bold;
            cursor: pointer;
            border: none;
            text-decoration: none;
        }
        .btn-save { background: #00ffff; color: #051018; }
        .btn-acct { background: #2b1e00; color: #ffaa00; border: 1px solid #ffaa00; }
        .credits-pill {
            font-size: 15px;
            font-weight: bold;
            color: #ffaa00;
            background: #1b1405;
            border: 1px solid #ffaa00;
            padding: 5px 10px;
            border-radius: 4px;
            white-space: nowrap;
        }
        .pods-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 12px;
        }
        @media (max-width: 680px) {
            .pods-grid { grid-template-columns: 1fr; }
        }
        .pod-card {
            background: #111926;
            border: 1px solid #1e3a4c;
            border-radius: 6px;
            padding: 10px;
        }
        .pod-card h3 {
            margin: 0 0 8px 0;
            font-size: 13px;
            color: #00ffcc;
            border-bottom: 1px solid #1e3a4c;
            padding-bottom: 4px;
        }
        .pod-card label {
            display: block;
            font-size: 11px;
            color: #88c0d0;
            margin: 6px 0 2px 0;
        }
        .pod-card select {
            width: 100%;
            padding: 6px;
            background: #080d14;
            color: #ffffff;
            border: 1px solid #2b4c63;
            border-radius: 4px;
            font-family: monospace;
            font-size: 12px;
        }
        .section-box {
            background: #101824;
            border: 1px solid #1e3a4c;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 12px;
        }
        .section-title {
            font-size: 13px;
            font-weight: bold;
            color: #ffaa00;
            margin: 0 0 8px 0;
            letter-spacing: 1px;
        }
        .deploy-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
            gap: 8px;
        }
        .btn-deploy {
            padding: 10px 8px;
            background: linear-gradient(180deg, #005577 0%, #00334d 100%);
            color: #00ffff;
            border: 1px solid #00ffff;
            border-radius: 5px;
            font-family: monospace;
            font-size: 12px;
            font-weight: bold;
            cursor: pointer;
            text-align: center;
        }
        .btn-deploy.pvp {
            background: linear-gradient(180deg, #4a154b 0%, #2a0a2b 100%);
            color: #ff88ff;
            border-color: #ff44ff;
        }
        .btn-deploy.br {
            background: linear-gradient(180deg, #5a3200 0%, #331b00 100%);
            color: #ffcc00;
            border-color: #ffaa00;
        }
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
    <div class="terminal-shell">
        <div class="top-bar">
            <div class="title-group">
                <h1 id="terminal-title">VANGUARD ARMORY TERMINAL</h1>
                <div id="economy-badge" class="audit-badge">PUBLIC AUDIT MODE (TAP TITLE 5X FOR FOUNDER)</div>
            </div>

            <div class="callsign-bar">
                <span style="font-size:11px;">OP: <strong id="vx-active-callsign" style="color:#00ffcc;">VANGUARD_OP</strong></span>
                <input id="vx-inline-name-input" type="text" maxlength="18" placeholder="ENTER USERNAME">
                <button id="vx-inline-name-save" type="button" class="btn-sm btn-save">SAVE</button>
                <a href="login.html" class="btn-sm btn-acct">ACCOUNT</a>
            </div>

            <div id="credit-balance" class="credits-pill">100 CR</div>
        </div>

        <div class="pods-grid">
            <div class="pod-card">
                <h3>DROP POD 1 (LEAD)</h3>
                <label>Operator Class</label>
                <select id="p1-class" onchange="saveSquadLoadout()">
                    <option value="Vanguard" selected>Vanguard (Balanced)</option>
                    <option value="Recon">Recon (Marksman)</option>
                    <option value="Heavy">Heavy (Demolitions)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p1-primary" onchange="saveSquadLoadout()">
                    <option value="Rifle" selected>Assault Rifle</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p1-secondary" onchange="handleGearSelect(this)">
                    <option value="Shotgun" selected>Pump Shotgun</option>
                    <option value="Sniper">Heavy Sniper</option>
                    <option value="Rocket">RPG Launcher</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p1-ult" class="ult-select" onchange="handleGearSelect(this)">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p1-melee" onchange="saveSquadLoadout()">
                    <option value="Whip" selected>Energy Whip</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Sword">Broadsword</option>
                    <option value="Knife">Combat Knife</option>
                </select>
            </div>

            <div class="pod-card">
                <h3>DROP POD 2 (SUPPORT)</h3>
                <label>Operator Class</label>
                <select id="p2-class" onchange="saveSquadLoadout()">
                    <option value="Recon" selected>Recon (Marksman)</option>
                    <option value="Vanguard">Vanguard (Balanced)</option>
                    <option value="Heavy">Heavy (Demolitions)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p2-primary" onchange="saveSquadLoadout()">
                    <option value="Rifle" selected>Assault Rifle</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p2-secondary" onchange="handleGearSelect(this)">
                    <option value="Sniper" selected>Heavy Sniper</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Rocket">RPG Launcher</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p2-ult" class="ult-select" onchange="handleGearSelect(this)">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p2-melee" onchange="saveSquadLoadout()">
                    <option value="Knife" selected>Combat Knife</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Whip">Energy Whip</option>
                    <option value="Sword">Broadsword</option>
                </select>
            </div>

            <div class="pod-card">
                <h3>DROP POD 3 (ANCHOR)</h3>
                <label>Operator Class</label>
                <select id="p3-class" onchange="saveSquadLoadout()">
                    <option value="Heavy" selected>Heavy (Demolitions)</option>
                    <option value="Vanguard">Vanguard (Balanced)</option>
                    <option value="Recon">Recon (Marksman)</option>
                </select>
                <label>Primary Firearm</label>
                <select id="p3-primary" onchange="saveSquadLoadout()">
                    <option value="Shotgun" selected>Pump Shotgun</option>
                    <option value="Rifle">Assault Rifle</option>
                    <option value="Pistol">Service Pistol</option>
                </select>
                <label>Secondary / Apex Firearm</label>
                <select id="p3-secondary" onchange="handleGearSelect(this)">
                    <option value="Rocket" selected>RPG Launcher</option>
                    <option value="Sniper">Heavy Sniper</option>
                    <option value="Shotgun">Pump Shotgun</option>
                    <option value="Plasma_Devastator">APEX: Plasma Devastator</option>
                    <option value="Arc_Lightning_Projector">APEX: Arc-Lightning Projector</option>
                    <option value="Singularity_Cannon">APEX: Singularity Cannon</option>
                </select>
                <label>Ultimate Weapon (ULT)</label>
                <select id="p3-ult" class="ult-select" onchange="handleGearSelect(this)">
                    <option value="drone_laser" selected>ULT: Assault Laser Drone</option>
                    <option value="ult_pyro">ULT: Pyro Mortar Drone</option>
                    <option value="ult_tesla">ULT: Tesla Arc Drone</option>
                </select>
                <label>Specialized Melee</label>
                <select id="p3-melee" onchange="saveSquadLoadout()">
                    <option value="Sword" selected>Broadsword</option>
                    <option value="Katana">Cyber Katana</option>
                    <option value="Whip">Energy Whip</option>
                    <option value="Knife">Combat Knife</option>
                </select>
            </div>
        </div>

        <div class="section-box">
            <div class="section-title">COMBAT DEPLOYMENT SECTORS</div>
            <div class="deploy-grid">
                <button type="button" class="btn-deploy" onclick="deployTo('level1.html')">STAGE 1: OUTPOST</button>
                <button type="button" class="btn-deploy" onclick="deployTo('level2.html')">STAGE 2: REFINERY</button>
                <button type="button" class="btn-deploy" onclick="deployTo('level3.html')">STAGE 3: FOUNDRY</button>
                <button type="button" class="btn-deploy" onclick="deployTo('level4.html')">STAGE 4: CITADEL</button>
                <button type="button" class="btn-deploy br" onclick="deployTo('battleroyale.html')">BATTLE ROYALE</button>
                <button type="button" class="btn-deploy pvp" onclick="deployTo('teambattle.html')">3V3 TEAM BATTLE</button>
                <button type="button" class="btn-deploy pvp" onclick="deployTo('pvp1v1.html')">1V1 PROVING GROUNDS</button>
                <button type="button" class="btn-deploy" onclick="deployTo('arena.html')">ENDLESS HORDE</button>
            </div>
        </div>

        <div class="section-box">
            <div class="section-title">ARMORY VAULT (APEX FIREARMS &amp; ULT DRONES)</div>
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

        function handleGearSelect(sel) {
            const item = GEAR_CATALOG.find(g => g.key === sel.value);
            if (item && !isItemUnlocked(item.key)) {
                const firstOk = Array.from(sel.options).find(o => !GEAR_CATALOG.some(g => g.key === o.value && !isItemUnlocked(g.value)));
                if (firstOk) sel.value = firstOk.value;
                alert(item.name + ' is LOCKED! Earn ' + item.cost.toLocaleString() + ' CR and unlock it in the Armory Vault below.');
            }
            if (sel.classList.contains('ult-select')) {
                localStorage.setItem('nt_ult_unit', sel.value);
            }
            saveSquadLoadout();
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

        function deployTo(targetUrl) {
            saveSquadLoadout();
            window.location.href = targetUrl;
        }

        async function purchaseVaultItem(key) {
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

            try {
                if (window.supabase && typeof window.supabase.createClient === 'function') {
                    const sb = window.supabase.createClient(SB_URL, SB_KEY);
                    const { data: { session } } = await sb.auth.getSession();
                    if (session && session.user) {
                        await sb.from('players').update({
                            credits: credits,
                            [item.dbCol]: true,
                            updated_at: new Date().toISOString()
                        }).eq('id', session.user.id);
                    }
                }
            } catch (e) {}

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
            vaultEl.innerHTML = GEAR_CATALOG.map(item => {
                const ok = isItemUnlocked(item.key);
                const btnStyle = ok
                    ? 'background:#003322;color:#00ff88;border:1px solid #00ff88;'
                    : 'background:#2a1515;color:#ff6666;border:1px solid #ff4444;';
                const btnText = ok ? 'UNLOCKED' : 'BUY (' + item.cost.toLocaleString() + ' CR)';
                return '<div class="vault-row">' +
                    '<div><strong style="color:#fff;font-size:12px;">' + item.name + '</strong>' +
                    '<div style="color:#88c0d0;font-size:10px;">' + item.kind + '</div></div>' +
                    '<button type="button" class="btn-sm" style="' + btnStyle + '" ' + (ok ? 'disabled' : 'onclick="purchaseVaultItem(\'' + item.key + '\')"') + '>' + btnText + '</button>' +
                '</div>';
            }).join('');

            saveSquadLoadout();
        }

        // Operator Callsign / Username Save & Display
        function cleanCallsign(raw) {
            return (raw || '').trim().replace(/[^a-zA-Z0-9_\\- ]/g, '').slice(0, 18);
        }

        async function saveOperatorName(newName) {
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
            try {
                if (window.supabase && typeof window.supabase.createClient === 'function') {
                    const sb = window.supabase.createClient(SB_URL, SB_KEY);
                    const { data: { session } } = await sb.auth.getSession();
                    if (session && session.user) {
                        await sb.from('players').upsert({
                            id: session.user.id,
                            username: newName,
                            updated_at: new Date().toISOString()
                        });
                    }
                }
            } catch (e) {}
        }

        (function initTerminal() {
            const savedName = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();
            document.getElementById('vx-active-callsign').textContent = savedName;
            document.getElementById('vx-inline-name-input').value = savedName;

            document.getElementById('vx-inline-name-save').addEventListener('click', () => {
                const cleaned = cleanCallsign(document.getElementById('vx-inline-name-input').value);
                if (cleaned) saveOperatorName(cleaned);
            });

            // 5-Tap Title Switch between Public Audit Mode (100 CR) and Founder Master Key (99,999 CR)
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
        })();
    <\/script>
</body>
</html>`;

// Validate and write clean, self-contained Terminal to both index.html and armory.html
if (!validateHtmlScripts(cleanArmoryTerminalHtml, 'cleanArmoryTerminalHtml')) {
    console.error('CRITICAL: cleanArmoryTerminalHtml failed syntax check!');
    process.exit(1);
}
saveBoth('index.html', cleanArmoryTerminalHtml);
saveBoth('armory.html', cleanArmoryTerminalHtml);

// Also verify all 8 gameplay files + login.html + debrief.html compile cleanly
const otherFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'teambattle.html', 'pvp1v1.html', 'arena.html', 'login.html', 'debrief.html'];
otherFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : (fs.existsSync(file) ? file : null);
    if (!p) return;
    const content = fs.readFileSync(p, 'utf8');
    const ok = validateHtmlScripts(content, file);
    console.log('  Syntax audit ' + file + ': ' + (ok ? 'OK' : 'INVALID!'));
});
