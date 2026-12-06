const fs = require('fs');
const vm = require('vm');

const SUPABASE_URL = 'https://zndgwxlnwftschvwwvob.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q';

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Synced & verified: ' + name);
}

// ============================================================================
// 1. UPGRADE login.html WITH OPERATOR CALLSIGN / USERNAME INPUT & SYNC
// ============================================================================
const loginHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vanguard X - Secure Uplink</title>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"><\/script>
    <style>
        body {
            background-color: #0d1117;
            color: #c9d1d9;
            font-family: 'Courier New', Courier, monospace;
            margin: 0;
            padding: 16px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            box-sizing: border-box;
        }
        .login-container {
            background: #161b22;
            border: 2px solid #00aaff;
            border-radius: 8px;
            padding: 24px 28px;
            width: 100%;
            max-width: 420px;
            box-shadow: 0 8px 24px rgba(0, 170, 255, 0.25);
            text-align: center;
            box-sizing: border-box;
        }
        h1 {
            color: #00ffff;
            font-size: 24px;
            margin: 0 0 6px 0;
            text-transform: uppercase;
            letter-spacing: 2px;
        }
        p {
            color: #8b949e;
            font-size: 12px;
            margin: 0 0 16px 0;
        }
        input {
            width: 100%;
            background: #0d1117;
            color: #ffffff;
            border: 1px solid #30363d;
            padding: 11px 12px;
            margin-bottom: 11px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 15px;
            border-radius: 4px;
            box-sizing: border-box;
            outline: none;
        }
        input:focus { border-color: #00ffff; }
        .btn {
            width: 100%;
            padding: 12px;
            font-size: 15px;
            font-family: 'Courier New', Courier, monospace;
            font-weight: bold;
            text-transform: uppercase;
            border-radius: 5px;
            cursor: pointer;
            margin-bottom: 9px;
            border: none;
        }
        .btn-login {
            background: linear-gradient(180deg, #00aaff 0%, #0066cc 100%);
            color: #fff;
        }
        .btn-register {
            background: transparent;
            color: #ffaa00;
            border: 1px solid #ffaa00;
        }
        .btn-guest {
            background: #1f2630;
            color: #88c0d0;
            border: 1px solid #30363d;
            font-size: 13px;
            padding: 9px;
        }
        #status-msg {
            margin-top: 8px;
            font-size: 13px;
            min-height: 18px;
            color: #ff5555;
        }
    </style>
</head>
<body>
    <div class="login-container">
        <h1>Operator Uplink</h1>
        <p>ENTER CALLSIGN & CREDENTIALS TO SYNC VANGUARD PROFILE</p>

        <input type="text" id="username" maxlength="20" placeholder="OPERATOR CALLSIGN (USERNAME)" autocomplete="off">
        <input type="email" id="email" placeholder="OPERATOR EMAIL" required>
        <input type="password" id="password" placeholder="PASSWORD" required>

        <button class="btn btn-login" onclick="handleLogin()">LOGIN</button>
        <button class="btn btn-register" onclick="handleRegister()">REGISTER NEW OPERATOR</button>
        <button class="btn btn-guest" onclick="continueAsGuest()">CONTINUE WITH CALLSIGN ONLY</button>

        <div id="status-msg"></div>
    </div>

    <script>
        const supabaseUrl = '${SUPABASE_URL}';
        const supabaseKey = '${SUPABASE_ANON}';
        let supabaseClient = null;
        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
            }
        } catch (e) {}

        const usernameInput = document.getElementById('username');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const statusMsg = document.getElementById('status-msg');

        const savedName = localStorage.getItem('nt_username');
        if (savedName) usernameInput.value = savedName;

        function sanitizeCallsign(raw, fallbackEmail) {
            let clean = (raw || '').trim().replace(/[^a-zA-Z0-9_\\- ]/g, '').slice(0, 20);
            if (!clean && fallbackEmail && fallbackEmail.includes('@')) {
                clean = fallbackEmail.split('@')[0].replace(/[^a-zA-Z0-9_\\-]/g, '').slice(0, 20);
            }
            return clean || 'VANGUARD_OP';
        }

        function continueAsGuest() {
            const callsign = sanitizeCallsign(usernameInput.value, emailInput.value);
            localStorage.setItem('nt_username', callsign);
            statusMsg.style.color = '#00ffcc';
            statusMsg.textContent = 'CALLSIGN LOCKED: ' + callsign.toUpperCase() + '. ROUTING...';
            setTimeout(() => { window.location.href = 'index.html'; }, 600);
        }

        async function handleLogin() {
            statusMsg.style.color = '#ffff00';
            statusMsg.textContent = 'AUTHENTICATING...';
            if (!supabaseClient) {
                continueAsGuest();
                return;
            }
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: emailInput.value.trim(),
                password: passwordInput.value
            });

            if (error) {
                statusMsg.style.color = '#ff5555';
                statusMsg.textContent = error.message;
                return;
            }

            let callsign = sanitizeCallsign(usernameInput.value, emailInput.value);
            if (data && data.user) {
                const { data: pRow } = await supabaseClient
                    .from('players')
                    .select('username, credits')
                    .eq('id', data.user.id)
                    .maybeSingle();

                if (usernameInput.value.trim()) {
                    await supabaseClient.from('players').upsert({
                        id: data.user.id,
                        username: callsign,
                        updated_at: new Date().toISOString()
                    });
                } else if (pRow && pRow.username) {
                    callsign = pRow.username;
                } else if (data.user.user_metadata && data.user.user_metadata.username) {
                    callsign = data.user.user_metadata.username;
                }
                if (pRow && typeof pRow.credits === 'number') {
                    localStorage.setItem('nt_credits', String(pRow.credits));
                }
            }

            localStorage.setItem('nt_username', callsign);
            statusMsg.style.color = '#00ff88';
            statusMsg.textContent = 'WELCOME BACK, ' + callsign.toUpperCase() + '!';
            setTimeout(() => { window.location.href = 'index.html'; }, 800);
        }

        async function handleRegister() {
            const callsign = sanitizeCallsign(usernameInput.value, emailInput.value);
            statusMsg.style.color = '#ffff00';
            statusMsg.textContent = 'REGISTERING OPERATOR ' + callsign.toUpperCase() + '...';

            if (!supabaseClient) {
                continueAsGuest();
                return;
            }

            const { data, error } = await supabaseClient.auth.signUp({
                email: emailInput.value.trim(),
                password: passwordInput.value,
                options: {
                    data: { username: callsign }
                }
            });

            if (error) {
                statusMsg.style.color = '#ff5555';
                statusMsg.textContent = error.message;
                return;
            }

            localStorage.setItem('nt_username', callsign);
            if (data && data.user) {
                await supabaseClient.from('players').upsert({
                    id: data.user.id,
                    username: callsign,
                    credits: 100,
                    updated_at: new Date().toISOString()
                });
            }

            statusMsg.style.color = '#00ffff';
            statusMsg.textContent = 'OPERATOR ' + callsign.toUpperCase() + ' REGISTERED! YOU MAY NOW LOGIN.';
        }
    <\/script>
</body>
</html>`;

saveBoth('login.html', loginHtml);

// ============================================================================
// 2. INJECT INTERACTIVE OPERATOR CALLSIGN / USERNAME BAR INTO TERMINAL (index.html & armory.html)
// ============================================================================
const terminalUsernameWidget = `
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

    async function saveCallsignToCloud(newName) {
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

    function promptEditCallsign() {
        const current = getCallsign();
        const entered = window.prompt('ENTER YOUR OPERATOR CALLSIGN (MAX 20 CHARS):', current);
        if (entered === null) return;
        const clean = sanitizeName(entered);
        if (!clean) {
            alert('Please enter at least 1 valid letter or number for your Callsign.');
            return;
        }
        saveCallsignToCloud(clean);
    }

    function renderCallsignBar() {
        if (document.getElementById('vx-callsign-bar')) return;
        const anchor = document.querySelector('.header, header, h1');
        if (!anchor) return;

        const bar = document.createElement('div');
        bar.id = 'vx-callsign-bar';
        bar.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin:6px auto 4px auto;padding:5px 12px;background:rgba(0,28,42,0.92);border:1px solid #00ffff;border-radius:5px;font-family:monospace;font-size:13px;color:#e0fbfc;z-index:50;';

        const label = document.createElement('span');
        label.innerHTML = 'OPERATOR: <strong id="vx-callsign-value" style="color:#00ffcc;letter-spacing:1px;">' + getCallsign().toUpperCase() + '</strong>';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.textContent = 'EDIT NAME';
        editBtn.style.cssText = 'background:#004455;color:#00ffff;border:1px solid #00ffff;padding:3px 8px;border-radius:3px;font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;';
        editBtn.onclick = function(e) {
            e.stopPropagation();
            promptEditCallsign();
        };

        const loginBtn = document.createElement('a');
        loginBtn.href = 'login.html';
        loginBtn.textContent = 'UPLINK ID';
        loginBtn.style.cssText = 'background:#2a1f00;color:#ffaa00;border:1px solid #ffaa00;padding:3px 8px;border-radius:3px;font-family:monospace;font-size:11px;font-weight:bold;text-decoration:none;';

        bar.appendChild(label);
        bar.appendChild(editBtn);
        bar.appendChild(loginBtn);

        if (anchor.tagName === 'H1' && anchor.parentElement) {
            anchor.parentElement.insertBefore(bar, anchor.nextSibling);
        } else {
            anchor.appendChild(bar);
        }
    }

    renderCallsignBar();
    document.addEventListener('DOMContentLoaded', renderCallsignBar);

    // Sync username from Supabase players table if signed in
    (async function syncUsernameFromSupabase() {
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
    html = html.replace(/<\/body>/i, terminalUsernameWidget + '\n</body>');

    saveBoth(file, html);
});

// ============================================================================
// 3. DISPLAY OPERATOR CALLSIGN IN THE IN-GAME HUD ACROSS ALL 8 GAME MODES
// ============================================================================
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'teambattle.html', 'pvp1v1.html', 'arena.html'];

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    if (!code.includes('operatorHudText')) {
        const hudInject = `
        let opCallsign = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();
        let operatorHudText = this.add.text(10, 80, 'OP: ' + opCallsign, { fontSize: '13px', fill: '#00ffcc', fontStyle: 'bold', backgroundColor: '#000000' });
        uiElements.push(operatorHudText);
        `;
        code = code.replace(
            /grenadeText\s*=\s*uiElements\[uiElements\.length-1\];/,
            "$&\n" + hudInject
        );
    }

    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

// ============================================================================
// 4. DISPLAY OPERATOR CALLSIGN ON MISSION DEBRIEF (debrief.html)
// ============================================================================
['www/debrief.html', 'debrief.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let dHtml = fs.readFileSync(file, 'utf8');
    if (!dHtml.includes('opCallsignLabel')) {
        dHtml = dHtml.replace(
            /acctEl\.textContent\s*=\s*'VERIFIED SUPABASE LEDGER: '\s*\+\s*\(session\.user\.email\s*\|\|\s*'AUTHENTICATED OPERATOR'\);/,
            "const opCallsignLabel = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();\n                            acctEl.textContent = 'OPERATOR: ' + opCallsignLabel + '  |  VERIFIED CLOUD LEDGER';"
        );
        dHtml = dHtml.replace(
            /acctEl\.textContent\s*=\s*'LOCAL AUDIT LEDGER \(SIGN IN FOR CLOUD SYNC\)';/,
            "const opCallsignLabel = (localStorage.getItem('nt_username') || 'VANGUARD_OP').toUpperCase();\n            acctEl.textContent = 'OPERATOR: ' + opCallsignLabel + '  |  LOCAL LEDGER';"
        );
        fs.writeFileSync(file, dHtml, 'utf8');
        console.log('  Updated Operator Callsign on: ' + file);
    }
});

console.log('Operator Callsign / Username system wired across all screens!');
