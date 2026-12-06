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

// 1. Fixed HTML Overlay Callsign Bar + Custom HTML Input Modal (works on all Android WebViews)
const terminalCallsignOverlay = `
<script id="vx-operator-username-bar">
(function initOperatorCallsignUI() {
    const SB_URL = '${SUPABASE_URL}';
    const SB_KEY = '${SUPABASE_ANON}';

    function getCallsign() {
        const stored = (localStorage.getItem('nt_username') || '').trim();
        return stored || 'VANGUARD_OP';
    }

    function sanitizeName(val) {
        return (val || '').trim().replace(/[^a-zA-Z0-9_\\- ]/g, '').slice(0, 20);
    }

    async function saveCallsign(newName) {
        localStorage.setItem('nt_username', newName);
        const nameSpan = document.getElementById('vx-callsign-value');
        if (nameSpan) nameSpan.textContent = newName.toUpperCase();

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

    function openCallsignModal() {
        let modal = document.getElementById('vx-callsign-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'vx-callsign-modal';
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:100000;display:flex;align-items:center;justify-content:center;font-family:monospace;';
            modal.innerHTML =
                '<div style="background:#0a1520;border:2px solid #00ffff;border-radius:8px;padding:20px 24px;width:90%;max-width:360px;text-align:center;box-shadow:0 0 24px rgba(0,255,255,0.4);">' +
                    '<div style="color:#00ffff;font-size:16px;font-weight:bold;margin-bottom:8px;letter-spacing:1px;">SET OPERATOR CALLSIGN</div>' +
                    '<div style="color:#88c0d0;font-size:11px;margin-bottom:12px;">DISPLAYED IN TERMINAL, COMBAT HUD & DEBRIEF</div>' +
                    '<input id="vx-callsign-input" type="text" maxlength="20" placeholder="ENTER CALLSIGN" style="width:100%;box-sizing:border-box;padding:10px;background:#050b10;color:#00ffcc;border:1px solid #00ffff;border-radius:4px;font-family:monospace;font-size:16px;font-weight:bold;text-align:center;text-transform:uppercase;margin-bottom:14px;outline:none;">' +
                    '<div style="display:flex;gap:10px;justify-content:center;">' +
                        '<button id="vx-callsign-save" type="button" style="flex:1;padding:10px;background:#00ffff;color:#051018;border:none;border-radius:4px;font-family:monospace;font-size:14px;font-weight:bold;cursor:pointer;">SAVE</button>' +
                        '<button id="vx-callsign-cancel" type="button" style="flex:1;padding:10px;background:#2a1515;color:#ff6666;border:1px solid #ff4444;border-radius:4px;font-family:monospace;font-size:14px;font-weight:bold;cursor:pointer;">CANCEL</button>' +
                    '</div>' +
                '</div>';
            document.body.appendChild(modal);

            document.getElementById('vx-callsign-save').onclick = function() {
                const inp = document.getElementById('vx-callsign-input');
                const clean = sanitizeName(inp ? inp.value : '');
                if (clean) {
                    saveCallsign(clean);
                }
                modal.style.display = 'none';
            };
            document.getElementById('vx-callsign-cancel').onclick = function() {
                modal.style.display = 'none';
            };
        }
        const inp = document.getElementById('vx-callsign-input');
        if (inp) {
            inp.value = getCallsign();
            setTimeout(() => inp.focus(), 50);
        }
        modal.style.display = 'flex';
    }

    function ensureCallsignBar() {
        if (!document.body || document.getElementById('vx-callsign-bar')) return;

        const bar = document.createElement('div');
        bar.id = 'vx-callsign-bar';
        bar.style.cssText = 'position:fixed;top:8px;left:10px;z-index:99999;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;background:rgba(5,18,28,0.94);border:1.5px solid #00ffff;border-radius:5px;font-family:monospace;font-size:12px;color:#e0fbfc;box-shadow:0 2px 10px rgba(0,255,255,0.25);';

        const label = document.createElement('span');
        label.innerHTML = 'OP: <strong id="vx-callsign-value" style="color:#00ffcc;letter-spacing:1px;">' + getCallsign().toUpperCase() + '</strong>';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.textContent = 'EDIT';
        editBtn.style.cssText = 'background:#004455;color:#00ffff;border:1px solid #00ffff;padding:3px 7px;border-radius:3px;font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;';
        editBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            openCallsignModal();
        };

        const loginBtn = document.createElement('a');
        loginBtn.href = 'login.html';
        loginBtn.textContent = 'LOGIN';
        loginBtn.style.cssText = 'background:#2a1f00;color:#ffaa00;border:1px solid #ffaa00;padding:3px 7px;border-radius:3px;font-family:monospace;font-size:11px;font-weight:bold;text-decoration:none;';

        bar.appendChild(label);
        bar.appendChild(editBtn);
        bar.appendChild(loginBtn);
        document.body.appendChild(bar);
    }

    ensureCallsignBar();
    document.addEventListener('DOMContentLoaded', ensureCallsignBar);
    setInterval(ensureCallsignBar, 1000);

    (async function syncFromCloud() {
        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                const sb = window.supabase.createClient(SB_URL, SB_KEY);
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    const { data: pRow } = await sb.from('players').select('username').eq('id', session.user.id).maybeSingle();
                    if (pRow && pRow.username) {
                        localStorage.setItem('nt_username', pRow.username);
                        const nameSpan = document.getElementById('vx-callsign-value');
                        if (nameSpan) nameSpan.textContent = pRow.username.toUpperCase();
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
    html = html.replace(/<\/body>/i, terminalCallsignOverlay + '\n</body>');
    saveBoth(file, html);
});

// 2. Inject OP: <CALLSIGN> into all 8 gameplay HUDs right after joyStickLeft.thumb.setScrollFactor(0);
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'teambattle.html', 'pvp1v1.html', 'arena.html'];

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    if (!code.includes('operatorHudText')) {
        const hudCode = `
        let opCallsign = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();
        let operatorHudText = currentScene.add.text(10, 80, 'OP: ' + opCallsign, { fontSize: '13px', fill: '#00ffcc', fontStyle: 'bold', backgroundColor: '#000000' }).setScrollFactor(0).setDepth(30);
        uiElements.push(operatorHudText);
        `;
        if (code.includes('joyStickLeft.thumb.setScrollFactor(0);')) {
            code = code.replace('joyStickLeft.thumb.setScrollFactor(0);', 'joyStickLeft.thumb.setScrollFactor(0);\n' + hudCode);
        } else {
            code = code.replace(/applyCharacterLoadout\(\);/, hudCode + '\n        applyCharacterLoadout();');
        }
    }

    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});
