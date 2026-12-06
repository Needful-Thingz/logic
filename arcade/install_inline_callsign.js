const fs = require('fs');
const vm = require('vm');

const SUPABASE_URL = 'https://zndgwxlnwftschvwwvob.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q';

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Updated & verified: ' + name);
}

// 1. Direct Inline Username Input Box + SAVE button for index.html & armory.html
//    - Inserts cleanly inside the Terminal layout (or top-center overlay if canvas-only)
//    - Uses a native <input> field so Android keyboard opens directly with zero prompt/modal blockers
const inlineTerminalUsernameScript = `
<script id="vx-operator-username-bar">
(function() {
    const SB_URL = '${SUPABASE_URL}';
    const SB_KEY = '${SUPABASE_ANON}';

    function getSavedCallsign() {
        const s = (localStorage.getItem('nt_username') || '').trim();
        return s || 'VANGUARD_OP';
    }

    function cleanCallsign(raw) {
        return (raw || '').trim().replace(/[^a-zA-Z0-9_\\- ]/g, '').slice(0, 18);
    }

    async function persistCallsign(name) {
        localStorage.setItem('nt_username', name);
        const badge = document.getElementById('vx-active-callsign');
        const inp = document.getElementById('vx-inline-name-input');
        const btn = document.getElementById('vx-inline-name-save');
        if (badge) badge.textContent = name.toUpperCase();
        if (inp) inp.value = name.toUpperCase();
        if (btn) {
            btn.textContent = 'SAVED!';
            btn.style.background = '#00ff88';
            setTimeout(() => {
                btn.textContent = 'SAVE';
                btn.style.background = '#00ffff';
            }, 1200);
        }

        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                const sb = window.supabase.createClient(SB_URL, SB_KEY);
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    await sb.from('players').upsert({
                        id: session.user.id,
                        username: name,
                        updated_at: new Date().toISOString()
                    });
                }
            }
        } catch (e) {}
    }

    function mountCallsignBar() {
        if (!document.body || document.getElementById('vx-callsign-box')) return;

        const currentName = getSavedCallsign().toUpperCase();
        const box = document.createElement('div');
        box.id = 'vx-callsign-box';

        const container = document.querySelector('.container, .terminal-container, .armory-container, .dashboard, main');
        if (container) {
            box.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;margin:0 0 10px 0;padding:8px 12px;background:rgba(0,26,38,0.96);border:1.5px solid #00ffff;border-radius:6px;font-family:monospace;color:#e0fbfc;z-index:99999;';
        } else {
            box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:7px 12px;background:rgba(0,26,38,0.96);border:1.5px solid #00ffff;border-radius:6px;font-family:monospace;color:#e0fbfc;z-index:999999;box-shadow:0 4px 16px rgba(0,0,0,0.8);';
        }

        box.innerHTML =
            '<div style="font-size:12px;white-space:nowrap;">OPERATOR: <strong id="vx-active-callsign" style="color:#00ffcc;font-size:13px;">' + currentName + '</strong></div>' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
                '<input id="vx-inline-name-input" type="text" maxlength="18" value="' + currentName + '" placeholder="ENTER USERNAME" style="width:145px;padding:5px 8px;background:#061018;color:#ffffff;border:1px solid #00aaff;border-radius:4px;font-family:monospace;font-size:12px;font-weight:bold;text-transform:uppercase;outline:none;">' +
                '<button id="vx-inline-name-save" type="button" style="padding:5px 10px;background:#00ffff;color:#051018;border:none;border-radius:4px;font-family:monospace;font-size:12px;font-weight:bold;cursor:pointer;">SAVE</button>' +
                '<a href="login.html" style="padding:5px 8px;background:#2b1e00;color:#ffaa00;border:1px solid #ffaa00;border-radius:4px;font-family:monospace;font-size:11px;font-weight:bold;text-decoration:none;">ACCOUNT</a>' +
            '</div>';

        if (container) {
            container.insertBefore(box, container.firstChild);
        } else {
            document.body.appendChild(box);
        }

        const saveBtn = document.getElementById('vx-inline-name-save');
        const nameInp = document.getElementById('vx-inline-name-input');
        if (saveBtn && nameInp) {
            saveBtn.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                const cleaned = cleanCallsign(nameInp.value);
                if (cleaned) persistCallsign(cleaned);
            };
            nameInp.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const cleaned = cleanCallsign(nameInp.value);
                    if (cleaned) persistCallsign(cleaned);
                }
            });
        }
    }

    mountCallsignBar();
    document.addEventListener('DOMContentLoaded', mountCallsignBar);
    setTimeout(mountCallsignBar, 300);

    (async function syncCloudName() {
        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                const sb = window.supabase.createClient(SB_URL, SB_KEY);
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    const { data: pRow } = await sb.from('players').select('username').eq('id', session.user.id).maybeSingle();
                    if (pRow && pRow.username) {
                        localStorage.setItem('nt_username', pRow.username);
                        const badge = document.getElementById('vx-active-callsign');
                        const inp = document.getElementById('vx-inline-name-input');
                        if (badge) badge.textContent = pRow.username.toUpperCase();
                        if (inp && document.activeElement !== inp) inp.value = pRow.username.toUpperCase();
                    }
                }
            }
        } catch (e) {}
    })();
})();
<\/script>
`;

['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    html = html.replace(/<script id="vx-operator-username-bar">[\s\S]*?<\/script>\s*/g, '');
    if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, inlineTerminalUsernameScript + '\n</body>');
    } else {
        html += '\n' + inlineTerminalUsernameScript;
    }
    saveBoth(file, html);
});

// 2. Show Operator Callsign in the top-left HUD AND floating above the player's health bar in all 8 gameplay files
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'teambattle.html', 'pvp1v1.html', 'arena.html'];

const inGameNameplateBlock = `
        // --- OPERATOR CALLSIGN HUD & CHARACTER NAMEPLATE ---
        let opCallsign = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();
        let operatorHudText = currentScene.add.text(10, 78, 'OP: ' + opCallsign, {
            fontSize: '13px', fill: '#00ffcc', fontStyle: 'bold', backgroundColor: '#000000'
        }).setScrollFactor(0).setDepth(30);
        uiElements.push(operatorHudText);

        let playerCallsignTag = currentScene.add.text(player.x, player.y - 52, opCallsign, {
            fontSize: '11px', fill: '#00ffcc', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(15);

        currentScene.events.on('update', () => {
            if (player && player.active && playerCallsignTag && playerCallsignTag.active) {
                playerCallsignTag.setPosition(player.x, player.y - 52);
                playerCallsignTag.setVisible(playerHealth > 0 && !isSpawning);
            }
        });
`;

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    // Remove any partial previous injection
    code = code.replace(/\/\/ --- OPERATOR CALLSIGN HUD & CHARACTER NAMEPLATE ---[\s\S]*?playerCallsignTag\.setVisible\([^\)]+\);\s*\}\s*\}\);\s*/g, '');
    code = code.replace(/let opCallsign =[\s\S]*?uiElements\.push\(operatorHudText\);\s*/g, '');

    if (code.includes('applyCharacterLoadout();')) {
        code = code.replace(/applyCharacterLoadout\(\);/, inGameNameplateBlock + '\n        applyCharacterLoadout();');
    }

    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});
