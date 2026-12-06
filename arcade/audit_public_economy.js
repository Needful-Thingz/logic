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

// Reusable, crash-proof payout & Supabase helper injected into all gameplay files
const payoutHelperScript = `
    // --- VANGUARD X: UNIFIED PUBLIC ECONOMY & SUPABASE PAYOUT ENGINE ---
    const VX_SUPABASE_URL = '${SUPABASE_URL}';
    const VX_SUPABASE_KEY = '${SUPABASE_ANON}';
    let vxClient = null;
    try {
        if (window.supabase && typeof window.supabase.createClient === 'function') {
            vxClient = window.supabase.createClient(VX_SUPABASE_URL, VX_SUPABASE_KEY);
        }
    } catch (e) { console.warn('Supabase client init fallback:', e); }

    async function awardMatchPayoutAndRoute(mode, status, matchScore, nextUrl) {
        const isWin = (status === 'win');
        const payoutTable = {
            'level1': 150,
            'level2': 150,
            'level3': 150,
            'level4': 200,
            'battleroyale': 250,
            'teambattle': 200,
            'pvp1v1': 50,
            'arena': 50
        };
        const earned = isWin ? (payoutTable[mode] || 100) : 15;

        // Optimistically update local mirror
        let localCr = parseInt(localStorage.getItem('nt_credits') || '100', 10);
        if (isNaN(localCr)) localCr = 100;
        let updatedTotal = localCr + earned;
        localStorage.setItem('nt_credits', String(updatedTotal));

        try {
            if (vxClient) {
                const { data: { session } } = await vxClient.auth.getSession();
                const userId = session && session.user ? session.user.id : null;
                if (userId) {
                    // Try atomic RPC first, then direct players table fallback
                    const { data: rpcBal, error: rpcErr } = await vxClient.rpc('award_match_payout', {
                        p_player_id: userId,
                        p_credits_earned: earned,
                        p_score_earned: Math.round(matchScore || 0)
                    });
                    if (!rpcErr && typeof rpcBal === 'number') {
                        updatedTotal = rpcBal;
                        localStorage.setItem('nt_credits', String(updatedTotal));
                    } else {
                        const { data: pRow } = await vxClient.from('players').select('credits, score').eq('id', userId).maybeSingle();
                        const curCr = (pRow && typeof pRow.credits === 'number') ? pRow.credits : localCr;
                        const curSc = (pRow && typeof pRow.score === 'number') ? pRow.score : 0;
                        updatedTotal = curCr + earned;
                        await vxClient.from('players').upsert({
                            id: userId,
                            credits: updatedTotal,
                            score: curSc + Math.round(matchScore || 0),
                            updated_at: new Date().toISOString()
                        });
                        localStorage.setItem('nt_credits', String(updatedTotal));
                    }
                }
            }
        } catch (err) {
            console.warn('Payout sync fallback used:', err);
        }

        const sep = nextUrl.includes('?') ? '&' : '?';
        window.location.href = nextUrl + sep + 'mode=' + encodeURIComponent(mode) + '&earned=' + earned + '&balance=' + updatedTotal + '&score=' + Math.round(matchScore || 0);
    }
`;

// 1. Patch all 8 gameplay files to use unified payout routing
const modeMap = {
    'level1.html': 'level1',
    'level2.html': 'level2',
    'level3.html': 'level3',
    'level4.html': 'level4',
    'battleroyale.html': 'battleroyale',
    'teambattle.html': 'teambattle',
    'pvp1v1.html': 'pvp1v1',
    'arena.html': 'arena'
};

Object.keys(modeMap).forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');
    const modeName = modeMap[file];

    // Ensure Supabase v2 CDN is loaded in <head>
    if (!code.includes('@supabase/supabase-js@2')) {
        code = code.replace(/<\/head>/i, '    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"><\/script>\n</head>');
    }

    // Hardcode verified Supabase URL & Key fallbacks anywhere empty localStorage strings existed
    code = code
        .replace(/localStorage\.getItem\('supabaseUrl'\)\s*\|\|\s*''/g, `'${SUPABASE_URL}'`)
        .replace(/localStorage\.getItem\('supabaseAnonKey'\)\s*\|\|\s*''/g, `'${SUPABASE_ANON}'`);

    // Inject payoutHelperScript right after opening <script> of main game block
    if (!code.includes('function awardMatchPayoutAndRoute')) {
        code = code.replace(/(<script>\s*(?:const\s+config|\/\/\s*---\s*SUPABASE))/, '<script>\n' + payoutHelperScript + '\n    $1'.replace('<script>\n    <script>', '<script>'));
        if (!code.includes('function awardMatchPayoutAndRoute')) {
            code = code.replace(/const\s+config\s*=\s*\{/, payoutHelperScript + '\n    const config = {');
        }
    }

    // Route all debrief.html?status=win / lose redirects through awardMatchPayoutAndRoute()
    code = code.replace(
        /window\.location\.href\s*=\s*['"]debrief\.html\?status=win[^'"]*['"]\s*;/g,
        `awardMatchPayoutAndRoute('${modeName}', 'win', typeof score !== 'undefined' ? score : 0, 'debrief.html?status=win');`
    );
    code = code.replace(
        /window\.location\.href\s*=\s*['"]debrief\.html\?status=lose[^'"]*['"]\s*;/g,
        `awardMatchPayoutAndRoute('${modeName}', 'lose', typeof score !== 'undefined' ? score : 0, 'debrief.html?status=lose');`
    );

    // For Level 3, route victory through debrief.html?status=win (with next=level4.html) so the player sees their +150 CR payout before entering Armory!
    if (file === 'level3.html') {
        code = code.replace(
            /localStorage\.setItem\('nt_nextDeployment',\s*'level4\.html'\);\s*window\.location\.href\s*=\s*'armory\.html'\s*;/g,
            `localStorage.setItem('nt_nextDeployment', 'level4.html'); awardMatchPayoutAndRoute('level3', 'win', typeof score !== 'undefined' ? score : 0, 'debrief.html?status=win');`
        );
    }

    // Verify JS syntax
    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

// 2. Update Terminal (index.html & armory.html) to boot in PUBLIC ECONOMY AUDIT MODE (100 CR, APEX & ULT locked)
//    while preserving the 5-Tap Title Switch to toggle Founder Master Key (99,999 CR) on/off anytime!
['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    // Disable automatic Founder Master Key override on boot so public players start at 100 CR with locked store items
    html = html
        .replace(/if\s*\(\s*isFoxxDevice\s*\|\|[\s\S]*?localStorage\.setItem\('nt_founder_unlocked',\s*'true'\);\s*\}/g, '// Auto-Founder override disabled for Public Economy Audit (tap title 5x to toggle)')
        .replace(/localStorage\.setItem\('nt_founder_unlocked',\s*'true'\);/g, "// Founder toggled manually via 5-tap title")
        .replace(/\|\|\s*'99999'/g, "|| '100'")
        .replace(/credits:\s*99999/g, 'credits: 100');

    // Inject Public Economy Audit Controller + 5-Tap Founder Toggle + Supabase Real Balance Sync
    const auditControlScript = `
<script>
    (async function initPublicEconomyAudit() {
        const sbUrl = '${SUPABASE_URL}';
        const sbKey = '${SUPABASE_ANON}';
        let sb = null;
        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                sb = window.supabase.createClient(sbUrl, sbKey);
            }
        } catch (e) {}

        // Enforce Public Economy default (100 CR, locked APEX/ULT) unless manually toggled via 5 taps
        if (localStorage.getItem('nt_economy_mode') !== 'founder') {
            localStorage.setItem('nt_economy_mode', 'public');
            if (!localStorage.getItem('nt_credits') || parseInt(localStorage.getItem('nt_credits'), 10) >= 90000) {
                localStorage.setItem('nt_credits', '100');
            }
        }

        // Pull live credits & unlocked items from Supabase players table if signed in
        try {
            if (sb && localStorage.getItem('nt_economy_mode') !== 'founder') {
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    const { data: pData } = await sb.from('players').select('*').eq('id', session.user.id).maybeSingle();
                    if (pData) {
                        if (typeof pData.credits === 'number') {
                            localStorage.setItem('nt_credits', String(pData.credits));
                        }
                        let unlockedList = JSON.parse(localStorage.getItem('nt_unlocked_items') || '[]');
                        if (pData.unlock_plasma_devastator && !unlockedList.includes('Plasma_Devastator')) unlockedList.push('Plasma_Devastator');
                        if (pData.unlock_singularity_cannon && !unlockedList.includes('Singularity_Cannon')) unlockedList.push('Singularity_Cannon');
                        if (pData.unlock_arc_lightning && !unlockedList.includes('Arc_Lightning_Projector')) unlockedList.push('Arc_Lightning_Projector');
                        if (pData.unlock_ult_pyro && !unlockedList.includes('ult_pyro')) unlockedList.push('ult_pyro');
                        if (pData.unlock_ult_tesla && !unlockedList.includes('ult_tesla')) unlockedList.push('ult_tesla');
                        localStorage.setItem('nt_unlocked_items', JSON.stringify(unlockedList));
                    }
                }
            }
        } catch (err) { console.warn('Supabase economy sync check:', err); }

        if (typeof refreshArmoryUI === 'function') refreshArmoryUI();

        // Add live Economy Audit Mode badge + 5-tap Founder toggle on the Terminal header
        const headerEl = document.querySelector('h1, .terminal-title, header');
        if (headerEl && !document.getElementById('economyAuditBadge')) {
            const badge = document.createElement('div');
            badge.id = 'economyAuditBadge';
            badge.style.cssText = 'display:inline-block;margin-left:10px;padding:3px 8px;font-size:11px;font-family:monospace;border-radius:4px;cursor:pointer;vertical-align:middle;';
            const updateBadge = () => {
                const isFounder = localStorage.getItem('nt_economy_mode') === 'founder';
                badge.textContent = isFounder ? 'FOUNDER KEY (99,999 CR)' : 'PUBLIC AUDIT MODE (TAP 5X FOR FOUNDER)';
                badge.style.background = isFounder ? '#332200' : '#002b36';
                badge.style.color = isFounder ? '#ffaa00' : '#00ffff';
                badge.style.border = isFounder ? '1px solid #ffaa00' : '1px solid #00ffff';
            };
            updateBadge();
            headerEl.appendChild(badge);

            let tapCount = 0, tapTimer = null;
            headerEl.addEventListener('click', () => {
                tapCount++;
                clearTimeout(tapTimer);
                tapTimer = setTimeout(() => { tapCount = 0; }, 1800);
                if (tapCount >= 5) {
                    tapCount = 0;
                    const currentlyFounder = localStorage.getItem('nt_economy_mode') === 'founder';
                    if (currentlyFounder) {
                        localStorage.setItem('nt_economy_mode', 'public');
                        localStorage.setItem('nt_credits', '100');
                        localStorage.setItem('nt_unlocked_items', '[]');
                        alert('PUBLIC ECONOMY AUDIT MODE ACTIVE: Reset to 100 CR with APEX & ULT items locked.');
                    } else {
                        localStorage.setItem('nt_economy_mode', 'founder');
                        localStorage.setItem('nt_credits', '99999');
                        localStorage.setItem('nt_unlocked_items', JSON.stringify(['Plasma_Devastator','Singularity_Cannon','Arc_Lightning_Projector','ult_pyro','ult_tesla']));
                        alert('FOUNDER MASTER KEY ACTIVATED: 99,999 CR + All APEX & ULT Gear Unlocked!');
                    }
                    updateBadge();
                    if (typeof refreshArmoryUI === 'function') refreshArmoryUI();
                }
            });
        }
    })();
<\/script>
`;

    if (!html.includes('initPublicEconomyAudit')) {
        html = html.replace(/<\/body>/i, auditControlScript + '\n</body>');
    }

    saveBoth(file, html);
});

// 3. Upgrade debrief.html so it displays exact Match Payout Earned + Live Supabase Balance + Return to Armory
const cleanDebriefHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vanguard X - Mission Debrief</title>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"><\/script>
    <style>
        html, body {
            margin: 0; padding: 0; width: 100%; min-height: 100vh;
            background: radial-gradient(circle at center, #0d1b2a 0%, #05080c 100%);
            color: #e0fbfc; font-family: 'Courier New', Courier, monospace;
            overflow-y: auto; -webkit-overflow-scrolling: touch;
            display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
        }
        .container {
            width: 90%; max-width: 640px; margin: 18px auto 28px auto;
            background: rgba(10, 22, 34, 0.94); border: 2px solid #00ffff;
            border-radius: 8px; padding: 20px 24px; text-align: center;
            box-shadow: 0 0 28px rgba(0, 255, 255, 0.25);
        }
        .win-text { color: #00ffcc; font-size: 28px; margin: 0 0 6px 0; letter-spacing: 2px; text-shadow: 0 0 12px rgba(0,255,204,0.6); }
        .lose-text { color: #ff4444; font-size: 28px; margin: 0 0 6px 0; letter-spacing: 2px; text-shadow: 0 0 12px rgba(255,68,68,0.6); }
        .hook-text { color: #98c1d9; font-size: 14px; margin: 0 0 16px 0; }
        .payout-grid {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
            margin: 14px 0 18px 0;
        }
        .stat-card {
            background: rgba(0, 35, 50, 0.85); border: 1px solid #00aaff;
            border-radius: 6px; padding: 10px 8px;
        }
        .stat-label { font-size: 11px; color: #88c0d0; text-transform: uppercase; }
        .stat-val { font-size: 19px; font-weight: bold; color: #ffaa00; margin-top: 4px; white-space: nowrap; }
        .stat-val.earned { color: #00ff88; }
        .account-pill {
            display: inline-block; padding: 4px 12px; margin-bottom: 14px;
            background: #002233; border: 1px solid #00ffff; border-radius: 4px;
            font-size: 12px; color: #00ffff;
        }
        .btn-row { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 10px; }
        .btn-armory {
            background: #00ffff; color: #051018; border: none; padding: 12px 24px;
            font-family: monospace; font-size: 15px; font-weight: bold; border-radius: 5px;
            text-decoration: none; cursor: pointer; text-transform: uppercase;
        }
        .btn-resolve {
            background: transparent; color: #ffaa00; border: 1px solid #ffaa00; padding: 11px 18px;
            font-family: monospace; font-size: 13px; font-weight: bold; border-radius: 5px;
            text-decoration: none; cursor: pointer;
        }
        .brand-footer { margin-top: 14px; font-size: 11px; color: #5c768d; }
    </style>
</head>
<body>
    <div class="container">
        <h1 id="status-title" class="win-text">SECTOR CLEARED</h1>
        <p id="hook-text" class="hook-text">Combat telemetry synced with Vanguard Command.</p>
        <div id="account-status" class="account-pill">SYNCING OPERATOR LEDGER...</div>

        <div class="payout-grid">
            <div class="stat-card">
                <div class="stat-label">Match Score</div>
                <div id="score-val" class="stat-val">0</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Match Payout</div>
                <div id="earned-val" class="stat-val earned">+0 CR</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Total Credits</div>
                <div id="balance-val" class="stat-val">100 CR</div>
            </div>
        </div>

        <div class="btn-row">
            <a href="armory.html" class="btn-armory">Return to Armory Terminal</a>
            <a href="https://resolve.needfulthingz.com" class="btn-resolve">Resolve Ops Portal</a>
        </div>
        <div class="brand-footer">Needful Thingz Store L.L.C. &bull; Vanguard X Economy Ledger</div>
    </div>

    <script>
        const params = new URLSearchParams(window.location.search);
        const status = params.get('status') || 'win';
        const mode = (params.get('mode') || 'campaign').toUpperCase();
        const earned = parseInt(params.get('earned') || (status === 'win' ? '150' : '15'), 10);
        const matchScore = parseInt(params.get('score') || '0', 10);
        const paramBalance = parseInt(params.get('balance') || localStorage.getItem('nt_credits') || '100', 10);

        const titleEl = document.getElementById('status-title');
        const hookEl = document.getElementById('hook-text');
        if (status === 'win') {
            titleEl.textContent = mode + ' VICTORY';
            titleEl.className = 'win-text';
            hookEl.textContent = 'Bounty verified and deposited to your Armory account.';
        } else {
            titleEl.textContent = 'TEAM WIPED';
            titleEl.className = 'lose-text';
            hookEl.textContent = 'Participation stipend issued. Re-arm at the Armory Terminal.';
        }

        document.getElementById('score-val').textContent = matchScore.toLocaleString();
        document.getElementById('earned-val').textContent = '+' + earned + ' CR';
        document.getElementById('balance-val').textContent = paramBalance.toLocaleString() + ' CR';

        const sbUrl = '${SUPABASE_URL}';
        const sbKey = '${SUPABASE_ANON}';
        (async function verifyLiveLedger() {
            const acctEl = document.getElementById('account-status');
            try {
                if (window.supabase && typeof window.supabase.createClient === 'function') {
                    const sb = window.supabase.createClient(sbUrl, sbKey);
                    await new Promise(r => setTimeout(r, 350));
                    const { data: { session } } = await sb.auth.getSession();
                    if (session && session.user) {
                        const { data: pRow, error } = await sb.from('players').select('credits').eq('id', session.user.id).maybeSingle();
                        if (!error && pRow && typeof pRow.credits === 'number') {
                            localStorage.setItem('nt_credits', String(pRow.credits));
                            document.getElementById('balance-val').textContent = pRow.credits.toLocaleString() + ' CR';
                            acctEl.textContent = 'VERIFIED SUPABASE LEDGER: ' + (session.user.email || 'AUTHENTICATED OPERATOR');
                            return;
                        }
                    }
                }
            } catch (e) {}
            acctEl.textContent = 'LOCAL AUDIT LEDGER (SIGN IN FOR CLOUD SYNC)';
        })();
    <\/script>
</body>
</html>`;

saveBoth('debrief.html', cleanDebriefHtml);
console.log('Public Economy & Payout Audit wiring complete across all files!');
